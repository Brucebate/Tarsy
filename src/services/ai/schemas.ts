import { z } from 'zod';
import {
  MEMORY_TYPES,
  MemoryType,
  memoryTypeSchema,
} from '@/domain/types/memory';

export const AI_INTENTS = [
  'save_memory',
  'search_memories',
  'create_task_or_reminder',
  'list_tasks',
  'complete_task',
  'greet',
  'clarify',
  'reject_out_of_scope',
] as const;

export const aiIntentSchema = z.enum(AI_INTENTS);
export type AiIntent = z.infer<typeof aiIntentSchema>;

const saveMemoryPayloadSchema = z.object({
  intent: z.literal('save_memory'),
  title: z.string().trim().min(1).max(120),
  content: z.string().trim().min(1).max(4000),
  memoryType: memoryTypeSchema.catch('personal_fact'),
  tags: z
    .array(z.string())
    .nullable()
    .optional()
    .transform(val =>
      (val ?? [])
        .map(tag => tag.trim().replace(/^#/, '').toLowerCase())
        .filter(Boolean)
        .slice(0, 6),
    ),
});

const searchMemoriesPayloadSchema = z.object({
  intent: z.literal('search_memories'),
  query: z.string().trim().min(1).max(200),
  typeFilter: z
    .union([z.literal('all'), memoryTypeSchema])
    .nullable()
    .optional()
    .transform(val => val ?? 'all'),
});

const createTaskPayloadSchema = z.object({
  intent: z.literal('create_task_or_reminder'),
  title: z.string().trim().min(1).max(160),
  notes: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .transform(val => (val && val.length > 0 ? val : null)),
  dueAtIso: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform(val => (val && val.length > 0 ? val : null)),
  dayBeforeReminder: z
    .boolean()
    .nullable()
    .optional()
    .transform(val => Boolean(val)),
  dueTimeReminder: z
    .boolean()
    .nullable()
    .optional()
    .transform(val => (val === null || val === undefined ? true : val)),
  missingTimeQuestion: z
    .string()
    .trim()
    .max(240)
    .nullable()
    .optional()
    .transform(val => (val && val.length > 0 ? val : null)),
});

const listTasksPayloadSchema = z.object({
  intent: z.literal('list_tasks'),
  taskFilter: z
    .enum(['pending', 'completed', 'all'])
    .nullable()
    .optional()
    .transform(val => val ?? 'pending'),
});

const completeTaskPayloadSchema = z.object({
  intent: z.literal('complete_task'),
  taskQuery: z.string().trim().min(1).max(160),
});

const greetPayloadSchema = z.object({
  intent: z.literal('greet'),
  assistantReply: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .transform(val => (val && val.length > 0 ? val : null)),
});

const clarifyPayloadSchema = z.object({
  intent: z.literal('clarify'),
  clarifyQuestion: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .catch('Could you share a bit more detail on what to save or schedule?'),
});

const rejectOutOfScopePayloadSchema = z.object({
  intent: z.literal('reject_out_of_scope'),
  assistantReply: z
    .string()
    .trim()
    .max(450)
    .nullable()
    .optional()
    .transform(val => (val && val.length > 0 ? val : null)),
});

export const aiRouterDecisionSchema = z.discriminatedUnion('intent', [
  saveMemoryPayloadSchema,
  searchMemoriesPayloadSchema,
  createTaskPayloadSchema,
  listTasksPayloadSchema,
  completeTaskPayloadSchema,
  greetPayloadSchema,
  clarifyPayloadSchema,
  rejectOutOfScopePayloadSchema,
]);

export type AiRouterDecision = z.infer<typeof aiRouterDecisionSchema>;

export const memoryRecallAnswerSchema = z.object({
  answer: z.string().trim().min(1).max(2000),
  usedMemoryIds: z.array(z.string()).max(5),
});

export type MemoryRecallAnswer = z.infer<typeof memoryRecallAnswerSchema>;

export interface ConversationHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface MemorySnippetContext {
  id: string;
  title: string;
  type: MemoryType;
  content: string;
  tags: string[];
  createdAt: string;
}

/**
 * Gemini OpenAPI 3.0 responseSchema for structured single-turn intent routing.
 */
export const GEMINI_ROUTER_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    intent: {
      type: 'STRING',
      enum: [...AI_INTENTS],
    },
    title: {
      type: 'STRING',
      description:
        'Short 3-8 word title for save_memory or concise action title (e.g. "Go to market") for create_task_or_reminder.',
      nullable: true,
    },
    content: {
      type: 'STRING',
      description:
        'For save_memory: complete, detailed notes capturing every important fact, number, step, rule, name, or decision from the prompt (use short bullet points when multiple details exist).',
      nullable: true,
    },
    memoryType: {
      type: 'STRING',
      enum: [...MEMORY_TYPES],
      nullable: true,
    },
    tags: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      nullable: true,
    },
    query: { type: 'STRING', nullable: true },
    typeFilter: {
      type: 'STRING',
      enum: ['all', ...MEMORY_TYPES],
      nullable: true,
    },
    notes: {
      type: 'STRING',
      description:
        'Extra task details, shopping items, checklist, or supporting context mentioned by the user for create_task_or_reminder. Null only if no extra details exist.',
      nullable: true,
    },
    dueAtIso: { type: 'STRING', nullable: true },
    dayBeforeReminder: { type: 'BOOLEAN', nullable: true },
    dueTimeReminder: { type: 'BOOLEAN', nullable: true },
    missingTimeQuestion: { type: 'STRING', nullable: true },
    taskFilter: {
      type: 'STRING',
      enum: ['pending', 'completed', 'all'],
      nullable: true,
    },
    taskQuery: { type: 'STRING', nullable: true },
    clarifyQuestion: { type: 'STRING', nullable: true },
    assistantReply: {
      type: 'STRING',
      description:
        'Natural conversational response for greet or polite boundary refusal for reject_out_of_scope. Never include answers or solutions to off-topic questions.',
      nullable: true,
    },
  },
  required: ['intent'],
} as const;

export const GEMINI_RECALL_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    answer: { type: 'STRING' },
    usedMemoryIds: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
  },
  required: ['answer', 'usedMemoryIds'],
} as const;

/**
 * Derives a short fallback title when the model returns content without a title.
 */
function buildFallbackTitle(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).slice(0, 6);
  const joined = words.join(' ');
  return joined.length > 80 ? `${joined.slice(0, 77)}...` : joined;
}

/**
 * Validates raw JSON text from Gemini against the strict router discriminated union.
 */
export function parseRouterDecision(
  rawText: string,
  fallbackUserText?: string,
): AiRouterDecision | null {
  try {
    const parsedJson: unknown = JSON.parse(rawText);
    if (
      parsedJson &&
      typeof parsedJson === 'object' &&
      !Array.isArray(parsedJson)
    ) {
      const record = { ...(parsedJson as Record<string, unknown>) };
      const fallback = fallbackUserText?.trim() ?? '';

      if (record.intent === 'save_memory') {
        const title =
          typeof record.title === 'string' ? record.title.trim() : '';
        const content =
          typeof record.content === 'string' ? record.content.trim() : '';
        const notes =
          typeof record.notes === 'string' ? record.notes.trim() : '';

        if (notes) {
          if (!content) {
            record.content = notes;
          } else if (!content.toLowerCase().includes(notes.toLowerCase())) {
            record.content = `${content}\n\n${notes}`;
          }
        } else if (!content && title) {
          record.content = title;
        }

        const resolvedContent =
          typeof record.content === 'string' ? record.content.trim() : '';
        if (!title && (resolvedContent || fallback)) {
          record.title = buildFallbackTitle(resolvedContent || fallback);
        }
      } else if (record.intent === 'search_memories') {
        const query =
          typeof record.query === 'string' ? record.query.trim() : '';
        if (!query && fallback) {
          record.query = fallback;
        }
      } else if (record.intent === 'complete_task') {
        const taskQuery =
          typeof record.taskQuery === 'string' ? record.taskQuery.trim() : '';
        if (!taskQuery && fallback) {
          record.taskQuery = fallback;
        }
      } else if (record.intent === 'create_task_or_reminder') {
        const title =
          typeof record.title === 'string' ? record.title.trim() : '';
        const notes =
          typeof record.notes === 'string' ? record.notes.trim() : '';
        if (!title && (notes || fallback)) {
          record.title = buildFallbackTitle(notes || fallback);
        }
      }

      const result = aiRouterDecisionSchema.safeParse(record);
      return result.success ? result.data : null;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validates raw JSON text from Gemini's memory-recall synthesis step.
 */
export function parseMemoryRecallAnswer(
  rawText: string,
): MemoryRecallAnswer | null {
  try {
    const parsedJson: unknown = JSON.parse(rawText);
    const result = memoryRecallAnswerSchema.safeParse(parsedJson);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
