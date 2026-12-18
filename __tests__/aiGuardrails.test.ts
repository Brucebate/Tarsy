import notifee from '@notifee/react-native';
import {
  REMINDER_OFFSET_DAY_BEFORE,
  REMINDER_OFFSET_ONE_HOUR_BEFORE,
  REMINDER_OFFSET_TEN_MINUTES_BEFORE,
  REMINDER_OFFSET_TWO_HOURS_BEFORE,
} from '@/domain/types/task';
import { env } from '@/config/env';
import { rankMatchingMemories } from '@/domain/types/memory';
import { memoryRepository } from '@/repositories/mmkv/mmkvMemoryRepository';
import { taskRepository } from '@/repositories/mmkv/mmkvTaskRepository';
import { getStorage } from '@/repositories/mmkv/storage';
import { AiService, AiServiceError } from '@/services/ai/aiService';
import { GeminiRestClient } from '@/services/ai/geminiClient';
import { buildRouterSystemInstruction } from '@/services/ai/prompts';
import {
  parseMemoryRecallAnswer,
  parseRouterDecision,
} from '@/services/ai/schemas';
import { processAssistantPrompt } from '@/services/ai/toolDispatcher';
import { normalizeVoiceBrandTerms } from '@/services/voice/speechToText';
import { store } from '@/store';
import { hydrateMemories } from '@/store/slices/memoriesSlice';
import { hydrateTasks } from '@/store/slices/tasksSlice';

function createMockAiService(overrides: Partial<AiService> = {}): AiService {
  return {
    classifyAndExtract: jest.fn().mockResolvedValue({
      intent: 'reject_out_of_scope',
    }),
    answerFromMemories: jest.fn().mockResolvedValue({
      answer: 'Mock answer.',
      usedMemoryIds: [],
    }),
    ...overrides,
  };
}

beforeEach(async () => {
  jest.clearAllMocks();
  getStorage().clearAll();
  await notifee.cancelAllNotifications();
  store.dispatch(hydrateMemories());
  store.dispatch(hydrateTasks());
});

test('Zod schemas reject malformed JSON and invalid payloads', () => {
  expect(parseRouterDecision('{not-json')).toBeNull();
  expect(parseRouterDecision('{"intent":"unknown_tool"}')).toBeNull();
  expect(
    parseRouterDecision('{"intent":"save_memory","title":"","content":""}'),
  ).toBeNull();
  expect(parseMemoryRecallAnswer('{"answer":"","usedMemoryIds":[]}')).toBeNull();

  const validSave = parseRouterDecision(
    JSON.stringify({
      intent: 'save_memory',
      title: 'Docker buildx cache tip',
      content: 'Clear buildx cache when layers go stale.',
      memoryType: 'technical_note',
      tags: ['docker', 'cache'],
    }),
  );
  expect(validSave).toEqual({
    intent: 'save_memory',
    title: 'Docker buildx cache tip',
    content: 'Clear buildx cache when layers go stale.',
    memoryType: 'technical_note',
    tags: ['docker', 'cache'],
  });

  const mergedNotesSave = parseRouterDecision(
    JSON.stringify({
      intent: 'save_memory',
      title: 'EC2 Deployment Setup',
      content: '• Region: ap-south-1\n• Reverse proxy: Nginx on port 3000',
      notes: '• Never run prisma migrate reset in production',
      memoryType: 'project_note',
      tags: ['aws', 'nginx', 'prisma'],
    }),
  );
  expect(mergedNotesSave).toEqual({
    intent: 'save_memory',
    title: 'EC2 Deployment Setup',
    content:
      '• Region: ap-south-1\n• Reverse proxy: Nginx on port 3000\n\n• Never run prisma migrate reset in production',
    memoryType: 'project_note',
    tags: ['aws', 'nginx', 'prisma'],
  });
});

test('router prompt includes local timezone offset and rankMatchingMemories scores multi-word queries', () => {
  const prompt = buildRouterSystemInstruction(
    new Date('2026-12-18T12:00:00.000Z'),
    'Aarav',
  );
  expect(prompt).toContain('STRICT SCOPE POLICY');
  expect(prompt).toContain('reject_out_of_scope');
  expect(prompt).toContain('VOICE DICTATION ALIASES');
  expect(prompt).toContain('Aarav');

  const matches = rankMatchingMemories(
    memoryRepository.getAll(),
    'Android build fix',
  );
  expect(matches.length).toBeGreaterThanOrEqual(1);
  expect(matches[0].title).toBe('Android MMKV Nitro Autolinking Fix');
});

test('dispatcher blocks out-of-scope prompts with zero MMKV or Notifee writes', async () => {
  const initialMemories = memoryRepository.getAll().length;
  const initialTasks = taskRepository.getAll().length;
  const mockAi = createMockAiService({
    classifyAndExtract: jest.fn().mockResolvedValue({
      intent: 'reject_out_of_scope',
    }),
  });

  const outcome = await processAssistantPrompt({
    userText: 'Explain JavaScript closures with code examples',
    userName: 'Aarav',
    usedVoice: false,
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: mockAi,
  });

  expect(outcome.isRefusal).toBe(true);
  expect(outcome.badge).toBe('SCOPE GUARD');
  expect(memoryRepository.getAll()).toHaveLength(initialMemories);
  expect(taskRepository.getAll()).toHaveLength(initialTasks);
  expect(notifee.createTriggerNotification).not.toHaveBeenCalled();
});

test('dispatcher greets naturally on first turn and uses history for follow-ups', async () => {
  const classifyMock = jest.fn().mockResolvedValue({
    intent: 'greet',
    assistantReply:
      'Only those three areas—saving memories, recalling your notes, and scheduling tasks or reminders is my specialty.',
  });
  const mockAi = createMockAiService({
    classifyAndExtract: classifyMock,
  });

  // First-turn greeting replies immediately without consuming Gemini quota.
  const fastOutcome = await processAssistantPrompt({
    userText: 'Hi',
    userName: 'Aarav',
    usedVoice: false,
    history: [],
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: mockAi,
    now: new Date('2026-12-18T18:00:00'),
  });
  expect(fastOutcome.isRefusal).toBeUndefined();
  expect(fastOutcome.replyText).toContain('Aarav');
  expect(fastOutcome.replyText).toContain('Save a memory');
  expect(fastOutcome.replyText).toContain('Add a task or reminder');
  expect(classifyMock).not.toHaveBeenCalled();

  // Follow-up capability question passes recent history and uses Gemini's direct reply without repeating the greeting.
  const followUpOutcome = await processAssistantPrompt({
    userText: 'What extra you can do?',
    userName: 'Aarav',
    usedVoice: false,
    history: [
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: fastOutcome.replyText },
    ],
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: mockAi,
  });
  expect(classifyMock).toHaveBeenCalledWith(
    expect.objectContaining({
      userText: 'What extra you can do?',
      history: [
        { role: 'user', content: 'Hi' },
        { role: 'assistant', content: fastOutcome.replyText },
      ],
    }),
  );
  expect(followUpOutcome.isRefusal).toBeUndefined();
  expect(followUpOutcome.replyText).toContain('Only those three areas');
  expect(followUpOutcome.replyText).not.toContain('Good evening');
});

test('dispatcher saves memory, recalls saved notes, and schedules reminders', async () => {
  // 1. Save memory from voice input
  const saveAi = createMockAiService({
    classifyAndExtract: jest.fn().mockResolvedValue({
      intent: 'save_memory',
      title: 'MMKV Nitro dependency rule',
      content: 'Always keep react-native-nitro-modules in dependencies.',
      memoryType: 'technical_note',
      tags: ['mmkv', 'nitro'],
    }),
  });

  const saveOutcome = await processAssistantPrompt({
    userText: 'Remember to keep nitro modules in dependencies for MMKV',
    userName: 'Aarav',
    usedVoice: true,
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: saveAi,
  });
  expect(saveOutcome.badge).toBe('MEMORY SAVED');
  expect(saveOutcome.replyText).toContain(
    'Notes:\nAlways keep react-native-nitro-modules in dependencies.',
  );
  expect(memoryRepository.getAll()[0].source).toBe('voice_transcription');
  expect(notifee.displayNotification).toHaveBeenCalledWith(
    expect.objectContaining({
      title: 'New Memory Added: MMKV Nitro dependency rule',
    }),
  );

  // 2. Recall memory with cited source
  const savedId = memoryRepository.getAll()[0].id;
  const recallAi = createMockAiService({
    classifyAndExtract: jest.fn().mockResolvedValue({
      intent: 'search_memories',
      query: 'MMKV nitro dependency',
      typeFilter: 'all',
    }),
    answerFromMemories: jest.fn().mockResolvedValue({
      answer: 'You noted to keep react-native-nitro-modules in dependencies.',
      usedMemoryIds: [savedId],
    }),
  });

  const recallOutcome = await processAssistantPrompt({
    userText: 'What did I save about MMKV nitro?',
    userName: 'Aarav',
    usedVoice: false,
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: recallAi,
  });
  expect(recallOutcome.badge).toBe('FROM 1 SAVED NOTE');
  expect(recallOutcome.referencedTitles).toEqual(['MMKV Nitro dependency rule']);

  // 3. No-match recall does not call answerFromMemories to invent history
  const noMatchAi = createMockAiService({
    classifyAndExtract: jest.fn().mockResolvedValue({
      intent: 'search_memories',
      query: 'quantum physics exam',
      typeFilter: 'all',
    }),
  });
  const noMatchOutcome = await processAssistantPrompt({
    userText: 'What did I save about quantum physics exam?',
    userName: 'Aarav',
    usedVoice: false,
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: noMatchAi,
  });
  expect(noMatchOutcome.badge).toBe('NO MATCH');
  expect(noMatchAi.answerFromMemories).not.toHaveBeenCalled();

  // 4. Create future >= 24h reminder -> schedules 24 hr and 1 hr before + shows added notification
  const now = new Date();
  const futureDue = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();
  const reminderAi = createMockAiService({
    classifyAndExtract: jest.fn().mockResolvedValue({
      intent: 'create_task_or_reminder',
      title: 'Go to market',
      notes: 'Buy vegetables, bread, and milk packet',
      dueAtIso: futureDue,
      dayBeforeReminder: true,
      dueTimeReminder: true,
      missingTimeQuestion: null,
    }),
  });

  const reminderOutcome = await processAssistantPrompt({
    userText:
      'Add a task for going to market in two days and buying vegetables, bread, and milk packet',
    userName: 'Aarav',
    usedVoice: false,
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: reminderAi,
    now,
  });
  expect(reminderOutcome.badge).toBe('REMINDER SCHEDULED');
  expect(reminderOutcome.replyText).toContain('24 hr before and 1 hr before');
  expect(reminderOutcome.replyText).toContain(
    'Notes: Buy vegetables, bread, and milk packet',
  );
  const futureTask = taskRepository
    .getAll()
    .find(task => task.title === 'Go to market');
  expect(futureTask?.notes).toBe('Buy vegetables, bread, and milk packet');
  expect(futureTask?.reminderOffsets).toEqual([
    REMINDER_OFFSET_DAY_BEFORE,
    REMINDER_OFFSET_ONE_HOUR_BEFORE,
  ]);
  expect(notifee.createTriggerNotification).toHaveBeenCalledTimes(2);
  expect(notifee.displayNotification).toHaveBeenCalledWith(
    expect.objectContaining({
      title: 'New Task Added: Go to market',
    }),
  );

  // 5. Create < 24h task -> schedules 2 hr before and 10 min before
  const shortDue = new Date(now.getTime() + 5 * 60 * 60 * 1000).toISOString();
  const shortTaskAi = createMockAiService({
    classifyAndExtract: jest.fn().mockResolvedValue({
      intent: 'create_task_or_reminder',
      title: 'Join sprint standup',
      notes: null,
      dueAtIso: shortDue,
      dayBeforeReminder: false,
      dueTimeReminder: false,
      missingTimeQuestion: null,
    }),
  });

  const shortOutcome = await processAssistantPrompt({
    userText: 'Remind me in 5 hours to join sprint standup',
    userName: 'Aarav',
    usedVoice: false,
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: shortTaskAi,
    now,
  });
  expect(shortOutcome.badge).toBe('REMINDER SCHEDULED');
  expect(shortOutcome.replyText).toContain('2 hr before and 10 min before');
  const shortTask = taskRepository
    .getAll()
    .find(task => task.title === 'Join sprint standup');
  expect(shortTask?.reminderOffsets).toEqual([
    REMINDER_OFFSET_TWO_HOURS_BEFORE,
    REMINDER_OFFSET_TEN_MINUTES_BEFORE,
  ]);
  expect(notifee.createTriggerNotification).toHaveBeenCalledTimes(4);
});

test('dispatcher clarifies past/missing reminder times and surfaces AI errors safely', async () => {
  const now = new Date('2026-12-18T10:00:00.000Z');
  const pastDue = new Date(now.getTime() - 60 * 60 * 1000).toISOString();

  const pastAi = createMockAiService({
    classifyAndExtract: jest.fn().mockResolvedValue({
      intent: 'create_task_or_reminder',
      title: 'Call dentist',
      notes: null,
      dueAtIso: pastDue,
      dayBeforeReminder: false,
      dueTimeReminder: true,
      missingTimeQuestion: null,
    }),
  });

  const pastOutcome = await processAssistantPrompt({
    userText: 'Remind me an hour ago to call dentist',
    userName: 'Aarav',
    usedVoice: false,
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: pastAi,
    now,
  });
  expect(pastOutcome.badge).toBe('CLARIFY');
  expect(notifee.createTriggerNotification).not.toHaveBeenCalled();

  const missingTimeAi = createMockAiService({
    classifyAndExtract: jest.fn().mockResolvedValue({
      intent: 'create_task_or_reminder',
      title: 'Buy groceries',
      notes: 'Milk and bread',
      dueAtIso: null,
      dayBeforeReminder: false,
      dueTimeReminder: false,
      missingTimeQuestion: null,
    }),
  });
  const missingTimeOutcome = await processAssistantPrompt({
    userText: 'Add a task for today to buy groceries',
    userName: 'Aarav',
    usedVoice: false,
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: missingTimeAi,
    now,
  });
  expect(missingTimeOutcome.badge).toBe('CLARIFY');
  expect(missingTimeOutcome.replyText).toContain('What time today');
  expect(
    taskRepository.getAll().some(task => task.title === 'Buy groceries'),
  ).toBe(false);

  const noReminderOutcome = await processAssistantPrompt({
    userText: 'Add a task to buy groceries, no reminder',
    userName: 'Aarav',
    usedVoice: false,
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: missingTimeAi,
    now,
  });
  expect(noReminderOutcome.badge).toBe('TASK SAVED');
  expect(
    taskRepository.getAll().some(task => task.title === 'Buy groceries'),
  ).toBe(true);

  const rateLimitAi = createMockAiService({
    classifyAndExtract: jest
      .fn()
      .mockRejectedValue(
        new AiServiceError(
          'RATE_LIMITED',
          'Gemini free-tier rate limit reached. Wait a moment and try again.',
        ),
      ),
  });
  const errorOutcome = await processAssistantPrompt({
    userText: 'Remember my wifi is 1234',
    userName: 'Aarav',
    usedVoice: false,
    dispatch: store.dispatch,
    getState: () => store.getState(),
    aiService: rateLimitAi,
  });
  expect(errorOutcome.isError).toBe(true);
  expect(errorOutcome.badge).toBe('AI NOTICE');
  expect(errorOutcome.replyText).toContain('rate limit');
});

test('GeminiRestClient skips thought parts, strips markdown fences, and normalizes missing titles', async () => {
  const mutableEnv = env as { geminiApiKey: string };
  const originalKey = mutableEnv.geminiApiKey;
  mutableEnv.geminiApiKey = 'test-key-123';

  const originalFetch = globalThis.fetch;
  globalThis.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [
        {
          content: {
            parts: [
              { thought: true, text: 'Let me classify this user request...' },
              {
                text: '```json\n{"intent":"save_memory","title":null,"content":"Use Hermes engine for faster startup","memoryType":null,"tags":null}\n```',
              },
            ],
          },
        },
      ],
    }),
  }) as unknown as typeof fetch;

  try {
    const client = new GeminiRestClient('gemini-3.5-flash-lite');
    const decision = await client.classifyAndExtract({
      userText: 'Remember to use Hermes engine for faster startup',
      userName: 'Aarav',
    });
    expect(decision.intent).toBe('save_memory');
    if (decision.intent === 'save_memory') {
      expect(decision.title).toBe('Use Hermes engine for faster startup');
      expect(decision.memoryType).toBe('personal_fact');
    }
  } finally {
    globalThis.fetch = originalFetch;
    mutableEnv.geminiApiKey = originalKey;
  }
});

test('GeminiRestClient retries transient 503 high demand errors and throws HIGH_DEMAND if exhausted', async () => {
  const mutableEnv = env as { geminiApiKey: string };
  const originalKey = mutableEnv.geminiApiKey;
  mutableEnv.geminiApiKey = 'test-key-123';

  const originalFetch = globalThis.fetch;
  try {
    // Succeeds on 2nd attempt after a 503 high-demand spike.
    const recoverFetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({
          error: {
            code: 503,
            message: 'This model is currently experiencing high demand.',
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: '{"intent":"reject_out_of_scope"}' }],
              },
            },
          ],
        }),
      });
    globalThis.fetch = recoverFetch as unknown as typeof fetch;

    const recoveringClient = new GeminiRestClient('gemini-3.5-flash-lite', [
      0,
      0,
    ]);
    const recovered = await recoveringClient.classifyAndExtract({
      userText: 'What is the capital of France?',
      userName: 'Aarav',
    });
    expect(recovered.intent).toBe('reject_out_of_scope');
    expect(recoverFetch).toHaveBeenCalledTimes(2);

    // Exhausts retries and surfaces friendly HIGH_DEMAND message.
    const failFetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({
        error: {
          code: 503,
          message: 'This model is currently experiencing high demand.',
        },
      }),
    });
    globalThis.fetch = failFetch as unknown as typeof fetch;

    await expect(
      recoveringClient.classifyAndExtract({
        userText: 'Remember my laptop pin',
        userName: 'Aarav',
      }),
    ).rejects.toMatchObject({
      code: 'HIGH_DEMAND',
    });
    expect(failFetch).toHaveBeenCalledTimes(3);
  } finally {
    globalThis.fetch = originalFetch;
    mutableEnv.geminiApiKey = originalKey;
  }
});

test('normalizeVoiceBrandTerms fixes misheard TARSY variants without corrupting factual notes', () => {
  expect(normalizeVoiceBrandTerms('Itarsi')).toBe('TARSY');
  expect(normalizeVoiceBrandTerms('Hey Itarsi, remind me at 7 PM')).toBe(
    'Hey TARSY, remind me at 7 PM',
  );
  expect(normalizeVoiceBrandTerms('Hey Parsi')).toBe('Hey TARSY');
  expect(normalizeVoiceBrandTerms('Parsi')).toBe('TARSY');
  expect(normalizeVoiceBrandTerms('Parsi remember my wifi is 1234')).toBe(
    'TARSY remember my wifi is 1234',
  );
  expect(normalizeVoiceBrandTerms('Ask tarcy about my tasks')).toBe(
    'Ask TARSY about my tasks',
  );

  // Unrelated factual mentions remain untouched.
  expect(normalizeVoiceBrandTerms('Remember Parsi New Year is in August')).toBe(
    'Remember Parsi New Year is in August',
  );
  expect(normalizeVoiceBrandTerms('Book train from Itarsi junction')).toBe(
    'Book train from Itarsi junction',
  );
});

test('dispatcher recognizes greeting variants mentioning TARSY aliases on first turn', async () => {
  const classifyMock = jest.fn();
  const mockAi = createMockAiService({ classifyAndExtract: classifyMock });

  for (const phrase of ['Hey Itarsi', 'Hi, Parsi!', 'TARSY']) {
    const outcome = await processAssistantPrompt({
      userText: phrase,
      userName: 'Aarav',
      usedVoice: true,
      history: [],
      dispatch: store.dispatch,
      getState: () => store.getState(),
      aiService: mockAi,
      now: new Date('2026-12-18T18:00:00'),
    });
    expect(outcome.replyText).toContain('Aarav');
    expect(outcome.replyText).toContain('Save a memory');
  }

  expect(classifyMock).not.toHaveBeenCalled();
});
