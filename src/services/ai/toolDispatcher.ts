import {
  MEMORY_TYPE_LABELS,
  MemoryRecord,
  rankMatchingMemories,
} from '@/domain/types/memory';
import {
  REMINDER_OFFSET_DAY_BEFORE,
  REMINDER_OFFSET_DUE_TIME,
  REMINDER_OFFSET_ONE_HOUR_BEFORE,
  REMINDER_OFFSET_TEN_MINUTES_BEFORE,
  REMINDER_OFFSET_TWO_HOURS_BEFORE,
  TaskRecord,
  computeReminderTriggers,
  formatTaskDueLabel,
  resolveAdaptiveReminderOffsets,
} from '@/domain/types/task';
import { getTimeOfDayGreeting } from '@/domain/types/user';
import { AppDispatch, RootState } from '@/store';
import { createMemoryWithNotification } from '@/store/slices/memoriesSlice';
import {
  createTaskWithReminders,
  toggleTaskStatusWithReminders,
} from '@/store/slices/tasksSlice';
import { AiService, AiServiceError } from '@/services/ai/aiService';
import { geminiAiService } from '@/services/ai/geminiClient';
import { ConversationHistoryTurn } from '@/services/ai/schemas';

export interface AssistantTurnOutcome {
  replyText: string;
  badge: string;
  referencedTitles?: string[];
  isRefusal?: boolean;
  isError?: boolean;
}

export interface ProcessPromptParams {
  userText: string;
  userName: string;
  usedVoice: boolean;
  history?: ConversationHistoryTurn[];
  dispatch: AppDispatch;
  getState: () => RootState;
  aiService?: AiService;
  now?: Date;
}

function findMatchingPendingTasks(
  tasks: TaskRecord[],
  taskQuery: string,
): TaskRecord[] {
  const pending = tasks.filter(task => task.status === 'pending');
  const normalized = taskQuery.trim().toLowerCase();
  if (!normalized) {
    return [];
  }

  const exactMatches = pending.filter(
    task => task.title.toLowerCase() === normalized,
  );
  if (exactMatches.length > 0) {
    return exactMatches;
  }

  const tokens = normalized.split(/[^a-z0-9]+/).filter(t => t.length >= 2);
  if (tokens.length === 0) {
    return pending.filter(t => t.title.toLowerCase().includes(normalized));
  }

  return pending.filter(task => {
    const haystack = `${task.title} ${task.notes ?? ''}`.toLowerCase();
    return tokens.every(token => haystack.includes(token));
  });
}

const ASSISTANT_NAME_ALIASES =
  '(?:tarsy|tarsi|tarcy|tarzi|tarsee|tarsie|itarsi|parsi|darcy)';

const SIMPLE_GREETING_PATTERN = new RegExp(
  `^(?:(?:hi+|hello+|hey+|hlo+|namaste|good\\s+(?:morning|afternoon|evening))(?:[,\\s]+${ASSISTANT_NAME_ALIASES})?|${ASSISTANT_NAME_ALIASES})[.!?]*$`,
  'i',
);

const DEFAULT_REFUSAL_TEXT =
  "I'm focused only on saving your memories, tasks, and reminders. Tell me something you'd like me to memorize, recall, or schedule.";

function isInitialGreeting(
  userText: string,
  history: ConversationHistoryTurn[],
): boolean {
  return (
    history.length === 0 && SIMPLE_GREETING_PATTERN.test(userText.trim())
  );
}

function buildGreetingOutcome(
  userName: string,
  now: Date,
  customReply?: string | null,
): AssistantTurnOutcome {
  if (customReply && customReply.trim().length > 0) {
    return {
      replyText: customReply.trim(),
      badge: '',
    };
  }

  const greeting = getTimeOfDayGreeting(now);
  const displayName = userName.trim() || 'Engineer';
  return {
    replyText: [
      `${greeting}, ${displayName}! How can I help you today?`,
      '',
      'Here is what I can do for you:',
      '• Save a memory: "Remember how I fixed MMKV autolinking"',
      '• Recall saved notes: "What did I save about MMKV?"',
      '• Add a task or reminder: "Remind me tomorrow at 7 PM to revise closures"',
    ].join('\n'),
    badge: '',
  };
}

function sanitizeRefusalReply(customReply?: string | null): string {
  const cleaned = customReply?.trim();
  if (!cleaned || cleaned.includes('```')) {
    return DEFAULT_REFUSAL_TEXT;
  }
  return cleaned;
}

function formatScheduledOffsetPhrase(offsetMinutes: number): string {
  if (offsetMinutes === REMINDER_OFFSET_DAY_BEFORE) {
    return '24 hr before';
  }
  if (offsetMinutes === REMINDER_OFFSET_TWO_HOURS_BEFORE) {
    return '2 hr before';
  }
  if (offsetMinutes === REMINDER_OFFSET_ONE_HOUR_BEFORE) {
    return '1 hr before';
  }
  if (offsetMinutes === REMINDER_OFFSET_TEN_MINUTES_BEFORE) {
    return '10 min before';
  }
  if (offsetMinutes === REMINDER_OFFSET_DUE_TIME) {
    return 'at due time';
  }
  return `${offsetMinutes} min before`;
}

function buildScheduledReminderSummary(
  dueAt: string,
  reminderOffsets: number[],
  now: Date,
): string {
  const activeOffsets = computeReminderTriggers(dueAt, reminderOffsets, now).map(
    trigger => formatScheduledOffsetPhrase(trigger.offsetMinutes),
  );
  if (activeOffsets.length === 0) {
    return 'with no active reminders';
  }
  if (activeOffsets.length === 1) {
    return `with a reminder ${activeOffsets[0]}`;
  }
  const last = activeOffsets[activeOffsets.length - 1];
  const leading = activeOffsets.slice(0, -1).join(', ');
  return `with reminders ${leading} and ${last}`;
}

const NO_REMINDER_OPT_OUT_PATTERN =
  /\b(?:no\s+reminder|without\s+(?:a\s+)?reminder|no\s+due\s+date|no\s+deadline|don'?t\s+remind|skip\s+reminder)\b/i;

function buildMissingTimeFallbackQuestion(
  title: string,
  userText: string,
): string {
  if (/\btoday\b/i.test(userText)) {
    return `What time today should I set the reminder for "${title}"?`;
  }
  if (/\btomorrow\b/i.test(userText)) {
    return `What time tomorrow should I set the reminder for "${title}"?`;
  }
  return `What date and time should I set the reminder for "${title}"? (Or say "no reminder" to save without one.)`;
}

/**
 * Validates Gemini's intent decision and dispatches only allowlisted TARSY actions.
 */
export async function processAssistantPrompt({
  userText,
  userName,
  usedVoice,
  history = [],
  dispatch,
  getState,
  aiService = geminiAiService,
  now = new Date(),
}: ProcessPromptParams): Promise<AssistantTurnOutcome> {
  if (isInitialGreeting(userText, history)) {
    return buildGreetingOutcome(userName, now);
  }

  try {
    const decision = await aiService.classifyAndExtract({
      userText,
      userName,
      history,
      now,
    });

    switch (decision.intent) {
      case 'greet': {
        return buildGreetingOutcome(userName, now, decision.assistantReply);
      }

      case 'reject_out_of_scope': {
        return {
          replyText: sanitizeRefusalReply(decision.assistantReply),
          badge: 'SCOPE GUARD',
          isRefusal: true,
        };
      }

      case 'clarify': {
        return {
          replyText: decision.clarifyQuestion,
          badge: 'CLARIFY',
        };
      }

      case 'save_memory': {
        await dispatch(
          createMemoryWithNotification({
            title: decision.title,
            content: decision.content,
            type: decision.memoryType,
            tags: decision.tags,
            source: usedVoice ? 'voice_transcription' : 'ai_extracted',
          }),
        );

        const typeLabel = MEMORY_TYPE_LABELS[decision.memoryType];
        const notesPreview =
          decision.content.trim().toLowerCase() !==
          decision.title.trim().toLowerCase()
            ? `\nNotes:\n${decision.content}`
            : '';
        return {
          replyText: `Saved to Memories (${typeLabel}): "${decision.title}".${notesPreview}`,
          badge: 'MEMORY SAVED',
        };
      }

      case 'search_memories': {
        const allMemories: MemoryRecord[] = getState().memories.items;
        const matches = rankMatchingMemories(
          allMemories,
          decision.query,
          decision.typeFilter,
          5,
        );

        if (matches.length === 0) {
          return {
            replyText: `I couldn't find any saved memory matching "${decision.query}" on this device.`,
            badge: 'NO MATCH',
          };
        }

        const synthesis = await aiService.answerFromMemories({
          userQuestion: userText,
          userName,
          snippets: matches.map(item => ({
            id: item.id,
            title: item.title,
            type: item.type,
            content: item.content,
            tags: item.tags,
            createdAt: item.createdAt,
          })),
        });

        const validIds = new Set(synthesis.usedMemoryIds);
        const citedMemories = matches.filter(item => validIds.has(item.id));
        const usedList = citedMemories.length > 0 ? citedMemories : [matches[0]];
        const referencedTitles = usedList.map(item => item.title);

        return {
          replyText: synthesis.answer,
          badge:
            referencedTitles.length === 1
              ? 'FROM 1 SAVED NOTE'
              : `FROM ${referencedTitles.length} SAVED NOTES`,
          referencedTitles,
        };
      }

      case 'create_task_or_reminder': {
        if (decision.missingTimeQuestion) {
          return {
            replyText: decision.missingTimeQuestion,
            badge: 'CLARIFY',
          };
        }

        if (!decision.dueAtIso && !NO_REMINDER_OPT_OUT_PATTERN.test(userText)) {
          return {
            replyText: buildMissingTimeFallbackQuestion(
              decision.title,
              userText,
            ),
            badge: 'CLARIFY',
          };
        }

        let dueAt: string | null = null;
        if (decision.dueAtIso) {
          const parsedDue = new Date(decision.dueAtIso);
          if (Number.isNaN(parsedDue.getTime())) {
            return {
              replyText: `I couldn't parse that date/time for "${decision.title}". What date and time should I schedule it for?`,
              badge: 'CLARIFY',
            };
          }
          if (parsedDue.getTime() <= now.getTime()) {
            return {
              replyText: `That time has already passed. When in the future should I remind you to "${decision.title}"?`,
              badge: 'CLARIFY',
            };
          }
          dueAt = parsedDue.toISOString();
        }

        const reminderOffsets = dueAt
          ? resolveAdaptiveReminderOffsets(dueAt, now, false)
          : [];

        const resultAction = await dispatch(
          createTaskWithReminders({
            title: decision.title,
            notes: decision.notes,
            dueAt,
            reminderOffsets,
          }),
        );

        if (!createTaskWithReminders.fulfilled.match(resultAction)) {
          return {
            replyText: 'Failed to save the task locally. Please try again.',
            badge: 'TASK ERROR',
            isError: true,
          };
        }

        const savedTask = resultAction.payload;
        const dueLabel = formatTaskDueLabel(savedTask.dueAt, now);
        const notesSuffix = savedTask.notes
          ? `\nNotes: ${savedTask.notes}`
          : '';

        if (savedTask.lastScheduleError) {
          return {
            replyText: `Saved task "${savedTask.title}"${dueLabel ? ` for ${dueLabel}` : ''}, but notification scheduling failed: ${savedTask.lastScheduleError}${notesSuffix}`,
            badge: 'SCHEDULE WARNING',
            isError: true,
          };
        }

        if (dueLabel && savedTask.notificationIds.length > 0 && dueAt) {
          const scheduleSummary = buildScheduledReminderSummary(
            dueAt,
            savedTask.reminderOffsets,
            now,
          );
          return {
            replyText: `Scheduled "${savedTask.title}" for ${dueLabel} ${scheduleSummary}.${notesSuffix}`,
            badge: 'REMINDER SCHEDULED',
          };
        }

        return {
          replyText: `Added task "${savedTask.title}"${dueLabel ? ` (due ${dueLabel})` : ''}.${notesSuffix}`,
          badge: 'TASK SAVED',
        };
      }

      case 'list_tasks': {
        const allTasks = getState().tasks.items;
        const filtered =
          decision.taskFilter === 'all'
            ? allTasks
            : allTasks.filter(t => t.status === decision.taskFilter);

        if (filtered.length === 0) {
          return {
            replyText:
              decision.taskFilter === 'completed'
                ? 'You have no completed tasks yet.'
                : 'You have no pending tasks right now.',
            badge: 'TASKS · 0',
          };
        }

        const preview = filtered
          .slice(0, 6)
          .map((task, idx) => {
            const due = formatTaskDueLabel(task.dueAt, now);
            return `${idx + 1}. ${task.title}${due ? ` (${due})` : ''}`;
          })
          .join('\n');

        const suffix =
          filtered.length > 6
            ? `\n\nShowing 6 of ${filtered.length} tasks. Open the Tasks tab to see all.`
            : '';

        return {
          replyText: `${preview}${suffix}`,
          badge: `${filtered.length} ${filtered.length === 1 ? 'TASK' : 'TASKS'}`,
        };
      }

      case 'complete_task': {
        const matches = findMatchingPendingTasks(
          getState().tasks.items,
          decision.taskQuery,
        );

        if (matches.length === 0) {
          return {
            replyText: `I couldn't find a pending task matching "${decision.taskQuery}".`,
            badge: 'NO MATCH',
          };
        }

        if (matches.length > 1) {
          const choices = matches
            .slice(0, 4)
            .map(task => `"${task.title}"`)
            .join(', ');
          return {
            replyText: `Multiple pending tasks match that: ${choices}. Which one should I mark completed?`,
            badge: 'CLARIFY',
          };
        }

        const target = matches[0];
        const toggleAction = await dispatch(
          toggleTaskStatusWithReminders(target.id),
        );
        if (!toggleTaskStatusWithReminders.fulfilled.match(toggleAction)) {
          return {
            replyText: `Unable to update "${target.title}". Please try in the Tasks tab.`,
            badge: 'TASK ERROR',
            isError: true,
          };
        }

        return {
          replyText: `Marked "${target.title}" as completed and cancelled any scheduled reminders.`,
          badge: 'TASK COMPLETED',
        };
      }
    }
  } catch (error) {
    if (error instanceof AiServiceError) {
      return {
        replyText: error.message,
        badge: error.code === 'MISSING_API_KEY' ? 'SETUP NEEDED' : 'AI NOTICE',
        isError: true,
      };
    }

    return {
      replyText:
        'Something went wrong while processing your request. You can still save memories and tasks manually.',
      badge: 'AI NOTICE',
      isError: true,
    };
  }
}
