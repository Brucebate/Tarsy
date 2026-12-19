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

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export type Meridiem = 'AM' | 'PM';

export interface TaskTimeValue {
  dayOffset: number;
  hour12: number;
  minute: number;
  meridiem: Meridiem;
}

/**
 * Converts a local Date into a TaskTimeValue relative to `now`.
 */
export function dateToTaskTimeValue(
  target: Date,
  now: Date = new Date(),
): TaskTimeValue {
  const startOfNow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate(),
  ).getTime();
  const dayOffset = Math.max(
    0,
    Math.round((startOfTarget - startOfNow) / 86_400_000),
  );
  const hours24 = target.getHours();
  const meridiem: Meridiem = hours24 >= 12 ? 'PM' : 'AM';
  const hour12 = hours24 % 12 || 12;
  return {
    dayOffset,
    hour12,
    minute: target.getMinutes(),
    meridiem,
  };
}

/**
 * Defaults the task time picker to 1 hour ahead, rounded cleanly to 5 minutes.
 */
export function buildDefaultTaskTimeValue(
  now: Date = new Date(),
): TaskTimeValue {
  const rounded = new Date(now.getTime() + 60 * 60 * 1000);
  const mins = rounded.getMinutes();
  const ceilMins = Math.ceil(mins / 5) * 5;
  rounded.setMinutes(ceilMins, 0, 0);
  return dateToTaskTimeValue(rounded, now);
}

/**
 * Builds a TaskTimeValue for N minutes from `now` (handy for "In 30m" / "In 1h" presets).
 */
export function applyRelativeMinutesToTaskTime(
  minutesFromNow: number,
  now: Date = new Date(),
): TaskTimeValue {
  const target = new Date(now.getTime() + minutesFromNow * 60_000);
  target.setSeconds(0, 0);
  return dateToTaskTimeValue(target, now);
}

/**
 * Converts a TaskTimeValue back into a concrete local Date relative to `now`.
 */
export function buildTaskDueDate(
  value: TaskTimeValue,
  now: Date = new Date(),
): Date {
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + Math.max(0, value.dayOffset),
  );
  const normalizedHour12 = Math.min(12, Math.max(1, value.hour12));
  const hour24 =
    value.meridiem === 'AM'
      ? normalizedHour12 === 12
        ? 0
        : normalizedHour12
      : normalizedHour12 === 12
        ? 12
        : normalizedHour12 + 12;
  const minute = Math.min(59, Math.max(0, value.minute));
  target.setHours(hour24, minute, 0, 0);
  return target;
}

/**
 * Formats a day offset (0 = Today, 1 = Tomorrow, etc.) with weekday and calendar date.
 */
export function formatDayOffsetLabel(
  dayOffset: number,
  now: Date = new Date(),
): string {
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + Math.max(0, dayOffset),
  );
  const datePart = `${MONTHS_SHORT[target.getMonth()]} ${target.getDate()}`;
  if (dayOffset === 0) {
    return `Today · ${datePart}`;
  }
  if (dayOffset === 1) {
    return `Tomorrow · ${datePart}`;
  }
  return `${WEEKDAYS_SHORT[target.getDay()]}, ${datePart}`;
}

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

export type TaskSectionKey = 'overdue' | 'today' | 'upcoming' | 'no_due';

export interface TaskSection {
  key: TaskSectionKey;
  title: string;
  data: TaskRecord[];
}

/**
 * Groups pending tasks into chronological sections: Overdue, Today, Upcoming, and No due date.
 */
export function groupPendingTasks(
  tasks: TaskRecord[],
  now: Date = new Date(),
): TaskSection[] {
  const pending = tasks.filter(task => task.status === 'pending');
  const nowMs = now.getTime();
  const startOfTomorrowMs = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  ).getTime();

  const overdue: TaskRecord[] = [];
  const today: TaskRecord[] = [];
  const upcoming: TaskRecord[] = [];
  const noDue: TaskRecord[] = [];

  for (const task of pending) {
    if (!task.dueAt) {
      noDue.push(task);
      continue;
    }
    const dueMs = new Date(task.dueAt).getTime();
    if (Number.isNaN(dueMs)) {
      noDue.push(task);
      continue;
    }
    if (dueMs <= nowMs) {
      overdue.push(task);
    } else if (dueMs < startOfTomorrowMs) {
      today.push(task);
    } else {
      upcoming.push(task);
    }
  }

  const byDueAsc = (a: TaskRecord, b: TaskRecord) =>
    new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime();

  overdue.sort(byDueAsc);
  today.sort(byDueAsc);
  upcoming.sort(byDueAsc);

  const sections: TaskSection[] = [];
  if (overdue.length > 0) {
    sections.push({ key: 'overdue', title: 'OVERDUE', data: overdue });
  }
  if (today.length > 0) {
    sections.push({ key: 'today', title: 'TODAY', data: today });
  }
  if (upcoming.length > 0) {
    sections.push({ key: 'upcoming', title: 'UPCOMING', data: upcoming });
  }
  if (noDue.length > 0) {
    sections.push({ key: 'no_due', title: 'NO DUE DATE', data: noDue });
  }

  return sections;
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
