import { z } from 'zod';

export const TASK_STATUSES = ['pending', 'completed', 'cancelled'] as const;
export const taskStatusSchema = z.enum(TASK_STATUSES);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const REMINDER_OFFSET_DAY_BEFORE = 1440;
export const REMINDER_OFFSET_TWO_HOURS_BEFORE = 120;
export const REMINDER_OFFSET_ONE_HOUR_BEFORE = 60;
export const REMINDER_OFFSET_TEN_MINUTES_BEFORE = 10;
export const REMINDER_OFFSET_DUE_TIME = 0;

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  notes: z.string().nullable(),
  dueAt: z.string().nullable(),
  reminderOffsets: z.array(z.number()),
  status: taskStatusSchema,
  notificationIds: z.array(z.string()),
  lastScheduleError: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  schemaVersion: z.number(),
});

export type TaskRecord = z.infer<typeof taskSchema>;

export interface CreateTaskInput {
  title: string;
  notes?: string | null;
  dueAt?: string | null;
  reminderOffsets?: number[];
}

export interface UpdateTaskPatch {
  title?: string;
  notes?: string | null;
  dueAt?: string | null;
  reminderOffsets?: number[];
  status?: TaskStatus;
  notificationIds?: string[];
  lastScheduleError?: string | null;
}

export const TASK_DUE_PRESETS = [
  'In 1 hour',
  'Today, 7:00 PM',
  'Tomorrow, 9:00 AM',
  'Tomorrow, 7:00 PM',
  'No due date',
] as const;

export type TaskDuePreset = (typeof TASK_DUE_PRESETS)[number];

export interface ComputedReminderTrigger {
  offsetMinutes: number;
  timestampMs: number;
}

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
 * Resolves a quick due-time preset into a future ISO timestamp relative to `now`.
 */
export function resolveDuePresetIso(
  preset: TaskDuePreset,
  now: Date = new Date(),
): string | null {
  if (preset === 'No due date') {
    return null;
  }

  if (preset === 'In 1 hour') {
    return new Date(now.getTime() + 60 * 60 * 1000).toISOString();
  }

  const target = new Date(now.getTime());
  target.setSeconds(0, 0);

  if (preset === 'Today, 7:00 PM') {
    target.setHours(19, 0, 0, 0);
    // Roll to tomorrow if 7:00 PM today has already passed so reminders remain schedulable.
    if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1);
    }
    return target.toISOString();
  }

  target.setDate(target.getDate() + 1);
  if (preset === 'Tomorrow, 9:00 AM') {
    target.setHours(9, 0, 0, 0);
  } else {
    target.setHours(19, 0, 0, 0);
  }
  return target.toISOString();
}

/**
 * Computes reminder offsets based on how far ahead the deadline is:
 * - >= 24 hours away: 24 hr and 1 hr before deadline.
 * - < 24 hours away: 2 hr and 10 min before deadline (falling back to due time if <= 10 min away).
 */
export function resolveAdaptiveReminderOffsets(
  dueAtIso: string | null,
  now: Date = new Date(),
  includeDueTime: boolean = false,
): number[] {
  if (!dueAtIso) {
    return [];
  }
  const dueMs = new Date(dueAtIso).getTime();
  const diffMs = dueMs - now.getTime();
  if (Number.isNaN(dueMs) || diffMs <= 0) {
    return [];
  }

  let offsets: number[];
  if (diffMs >= TWENTY_FOUR_HOURS_MS) {
    offsets = [REMINDER_OFFSET_DAY_BEFORE, REMINDER_OFFSET_ONE_HOUR_BEFORE];
  } else if (diffMs > REMINDER_OFFSET_TEN_MINUTES_BEFORE * 60_000) {
    offsets = [
      REMINDER_OFFSET_TWO_HOURS_BEFORE,
      REMINDER_OFFSET_TEN_MINUTES_BEFORE,
    ];
  } else {
    offsets = [REMINDER_OFFSET_DUE_TIME];
  }

  if (includeDueTime && !offsets.includes(REMINDER_OFFSET_DUE_TIME)) {
    offsets = [...offsets, REMINDER_OFFSET_DUE_TIME];
  }

  return offsets;
}

/**
 * Computes valid future notification timestamps for a task's reminder offsets.
 */
export function computeReminderTriggers(
  dueAtIso: string | null,
  reminderOffsets: number[],
  now: Date = new Date(),
): ComputedReminderTrigger[] {
  if (!dueAtIso || reminderOffsets.length === 0) {
    return [];
  }
  const dueMs = new Date(dueAtIso).getTime();
  if (Number.isNaN(dueMs)) {
    return [];
  }

  const nowMs = now.getTime();
  const seenOffsets = new Set<number>();
  const triggers: ComputedReminderTrigger[] = [];

  for (const offset of reminderOffsets) {
    if (!Number.isFinite(offset) || offset < 0 || seenOffsets.has(offset)) {
      continue;
    }
    seenOffsets.add(offset);
    const triggerMs = dueMs - offset * 60_000;
    if (triggerMs > nowMs) {
      triggers.push({
        offsetMinutes: offset,
        timestampMs: triggerMs,
      });
    }
  }

  return triggers.sort((a, b) => a.timestampMs - b.timestampMs);
}

/**
 * Formats an ISO timestamp for compact due badges (e.g. "Today, 7:00 PM" or "Dec 16, 10:00 AM").
 */
export function formatTaskDueLabel(
  dueAtIso: string | null,
  now: Date = new Date(),
): string | null {
  if (!dueAtIso) {
    return null;
  }
  const date = new Date(dueAtIso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startOfTarget = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
  const dayDiff = Math.round((startOfTarget - startOfToday) / 86_400_000);

  const hours24 = date.getHours();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const timeText = `${hours12}:${minutes} ${period}`;

  if (dayDiff === 0) {
    return `Today, ${timeText}`;
  }
  if (dayDiff === 1) {
    return `Tomorrow, ${timeText}`;
  }
  return `${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}, ${timeText}`;
}

function formatOffsetChip(offsetMinutes: number): string {
  if (offsetMinutes === REMINDER_OFFSET_DAY_BEFORE) {
    return '24H';
  }
  if (offsetMinutes === REMINDER_OFFSET_TWO_HOURS_BEFORE) {
    return '2H';
  }
  if (offsetMinutes === REMINDER_OFFSET_ONE_HOUR_BEFORE) {
    return '1H';
  }
  if (offsetMinutes === REMINDER_OFFSET_TEN_MINUTES_BEFORE) {
    return '10M';
  }
  if (offsetMinutes === REMINDER_OFFSET_DUE_TIME) {
    return 'DUE TIME';
  }
  if (offsetMinutes >= 60 && offsetMinutes % 60 === 0) {
    return `${offsetMinutes / 60}H`;
  }
  return `${offsetMinutes}M`;
}

/**
 * Builds the uppercase telemetry summary label for a task's reminder configuration.
 */
export function getTaskReminderSummary(
  task: TaskRecord,
  now: Date = new Date(),
): string {
  if (task.status === 'completed') {
    return 'TRIGGERS CANCELLED';
  }
  if (task.lastScheduleError) {
    return 'SCHEDULE FAILED · TAP RETRY';
  }
  if (task.reminderOffsets.length === 0) {
    return 'NO REMINDER';
  }

  let effectiveOffsets = task.reminderOffsets;
  if (task.dueAt) {
    const dueMs = new Date(task.dueAt).getTime();
    if (!Number.isNaN(dueMs)) {
      if (dueMs <= now.getTime()) {
        return 'PAST DUE';
      }
      const activeTriggers = computeReminderTriggers(
        task.dueAt,
        task.reminderOffsets,
        now,
      );
      if (activeTriggers.length > 0) {
        effectiveOffsets = activeTriggers.map(trigger => trigger.offsetMinutes);
      }
    }
  }

  const ordered = [...effectiveOffsets].sort((a, b) => b - a);
  const preDeadline = ordered.filter(o => o > 0).map(formatOffsetChip);
  const hasDueTime = ordered.includes(REMINDER_OFFSET_DUE_TIME);

  if (preDeadline.length > 0 && hasDueTime) {
    return `${preDeadline.join(' · ')} BEFORE · DUE`;
  }
  if (preDeadline.length > 0) {
    return `${preDeadline.join(' · ')} BEFORE`;
  }
  return 'DUE TIME';
}

export function createInitialSeedTasks(now: Date = new Date()): TaskRecord[] {
  const tomorrow7Pm = resolveDuePresetIso('Tomorrow, 7:00 PM', now);
  const inTwoDays10Am = new Date(now.getTime() + 2 * 86_400_000);
  inTwoDays10Am.setHours(10, 0, 0, 0);

  return [
    {
      id: 'task-1',
      title: 'Revise JavaScript closures',
      notes: 'Review lexical scope, memory retention, and practical patterns.',
      dueAt: tomorrow7Pm,
      reminderOffsets: [REMINDER_OFFSET_DAY_BEFORE, REMINDER_OFFSET_DUE_TIME],
      status: 'pending',
      notificationIds: [],
      lastScheduleError: null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      schemaVersion: 1,
    },
    {
      id: 'task-2',
      title: 'Test Notifee exact-alarm permission on Android',
      notes: 'Verify day-before and due-time triggers survive app restart.',
      dueAt: inTwoDays10Am.toISOString(),
      reminderOffsets: [REMINDER_OFFSET_DUE_TIME],
      status: 'pending',
      notificationIds: [],
      lastScheduleError: null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      schemaVersion: 1,
    },
    {
      id: 'task-3',
      title: 'Link Instrument Serif & Plus Jakarta Sans fonts',
      notes: 'Bundled static weights across Android and iOS.',
      dueAt: null,
      reminderOffsets: [],
      status: 'completed',
      notificationIds: [],
      lastScheduleError: null,
      createdAt: '2026-12-12T18:15:00.000Z',
      updatedAt: '2026-12-12T23:15:00.000Z',
      schemaVersion: 1,
    },
  ];
}
