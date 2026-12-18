import { z } from 'zod';

export const MEMORY_TYPES = [
  'technical_note',
  'decision',
  'learning',
  'idea',
  'personal_fact',
  'project_note',
] as const;

export const memoryTypeSchema = z.enum(MEMORY_TYPES);
export type MemoryType = z.infer<typeof memoryTypeSchema>;

export const MEMORY_SOURCES = [
  'user_entered',
  'voice_transcription',
  'ai_extracted',
  'imported',
] as const;

export const memorySourceSchema = z.enum(MEMORY_SOURCES);
export type MemorySource = z.infer<typeof memorySourceSchema>;

export const memorySchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  type: memoryTypeSchema,
  tags: z.array(z.string()),
  projectId: z.string().nullable(),
  source: memorySourceSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  schemaVersion: z.number(),
});

export type MemoryRecord = z.infer<typeof memorySchema>;

export interface CreateMemoryInput {
  title: string;
  content: string;
  type: MemoryType;
  tags?: string[];
  projectId?: string | null;
  source?: MemorySource;
}

export interface UpdateMemoryPatch {
  title?: string;
  content?: string;
  type?: MemoryType;
  tags?: string[];
  projectId?: string | null;
}

export const MEMORY_TYPE_LABELS: Record<MemoryType, string> = {
  technical_note: 'Technical',
  decision: 'Decision',
  learning: 'Learning',
  idea: 'Idea',
  personal_fact: 'Personal',
  project_note: 'Project',
};

export const INITIAL_SEED_MEMORIES: MemoryRecord[] = [
  {
    id: 'mem-1',
    title: 'Android MMKV Nitro Autolinking Fix',
    content:
      'Add react-native-nitro-modules as a direct dependency in package.json so Gradle autolinking includes :react-native-nitro-modules for react-native-mmkv.',
    type: 'technical_note',
    tags: ['android', 'mmkv', 'gradle'],
    projectId: 'tarsy',
    source: 'user_entered',
    createdAt: '2026-12-13T10:30:00.000Z',
    updatedAt: '2026-12-13T10:30:00.000Z',
    schemaVersion: 1,
  },
  {
    id: 'mem-2',
    title: 'Redux Toolkit + Repository Pattern',
    content:
      'Use Redux Toolkit for reactive UI/session state while keeping MMKV persistence behind repository interfaces for clean backend migration.',
    type: 'decision',
    tags: ['architecture', 'redux', 'mmkv'],
    projectId: 'tarsy',
    source: 'user_entered',
    createdAt: '2026-12-12T15:00:00.000Z',
    updatedAt: '2026-12-12T15:00:00.000Z',
    schemaVersion: 1,
  },
  {
    id: 'mem-3',
    title: 'JavaScript Closures & Lexical Scope',
    content:
      'A closure captures variables from its lexical environment by reference, preserving state across function invocations even after the outer scope returns.',
    type: 'learning',
    tags: ['javascript', 'fundamentals'],
    projectId: null,
    source: 'user_entered',
    createdAt: '2026-12-11T09:15:00.000Z',
    updatedAt: '2026-12-11T09:15:00.000Z',
    schemaVersion: 1,
  },
];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * Normalizes comma-separated or raw tag strings into lowercase unique tags.
 */
export function normalizeMemoryTags(rawTags: string[]): string[] {
  const unique = new Set<string>();
  for (const tag of rawTags) {
    const cleaned = tag.trim().replace(/^#/, '').toLowerCase();
    if (cleaned) {
      unique.add(cleaned);
    }
  }
  return Array.from(unique);
}

/**
 * Formats an ISO timestamp into a crisp editorial date label (e.g. "Dec 13, 2026").
 */
export function formatMemoryDateLabel(
  isoString: string,
  now: Date = new Date(),
): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown date';
  }
  const diffMs = now.getTime() - date.getTime();
  if (diffMs >= 0 && diffMs < 60_000) {
    return 'Just now';
  }
  return `${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/**
 * Filters and ranks saved memories by query relevance and optional category type.
 */
export function searchMemoryRecords(
  memories: MemoryRecord[],
  query: string,
  typeFilter: 'all' | MemoryType = 'all',
): MemoryRecord[] {
  const normalizedQuery = query.trim().toLowerCase();
  return memories.filter(item => {
    if (typeFilter !== 'all' && item.type !== typeFilter) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.content.toLowerCase().includes(normalizedQuery) ||
      item.tags.some(tag => tag.toLowerCase().includes(normalizedQuery))
    );
  });
}
