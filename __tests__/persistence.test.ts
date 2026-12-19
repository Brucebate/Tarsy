import { Platform } from 'react-native';
import notifee, { AuthorizationStatus } from '@notifee/react-native';
import {
  REMINDER_OFFSET_DAY_BEFORE,
  REMINDER_OFFSET_DUE_TIME,
  REMINDER_OFFSET_ONE_HOUR_BEFORE,
  REMINDER_OFFSET_TEN_MINUTES_BEFORE,
  REMINDER_OFFSET_TWO_HOURS_BEFORE,
  applyRelativeMinutesToTaskTime,
  buildDefaultTaskTimeValue,
  buildTaskDueDate,
  computeReminderTriggers,
  formatDayOffsetLabel,
  formatTaskDueLabel,
  getTaskReminderSummary,
  groupPendingTasks,
  resolveAdaptiveReminderOffsets,
  resolveDuePresetIso,
} from '@/domain/types/task';
import { memoryRepository } from '@/repositories/mmkv/mmkvMemoryRepository';
import { taskRepository } from '@/repositories/mmkv/mmkvTaskRepository';
import { getStorage } from '@/repositories/mmkv/storage';
import { store } from '@/store';
import {
  addMemory,
  createMemoryWithNotification,
  hydrateMemories,
  removeMemory,
} from '@/store/slices/memoriesSlice';
import {
  createTaskWithReminders,
  deleteTaskWithReminders,
  hydrateTasks,
  reconcileTaskSchedules,
  retryTaskReminder,
  toggleTaskStatusWithReminders,
} from '@/store/slices/tasksSlice';

beforeEach(async () => {
  jest.clearAllMocks();
  getStorage().clearAll();
  await notifee.cancelAllNotifications();
  store.dispatch(hydrateMemories());
  store.dispatch(hydrateTasks());
});

test('memoryRepository persists CRUD and search across reloads', () => {
  const initialCount = store.getState().memories.items.length;
  expect(initialCount).toBe(3);

  store.dispatch(
    addMemory({
      title: 'MMKV Storage Key Versioning',
      content: 'Always validate stored JSON with Zod safeParse.',
      type: 'decision',
      tags: ['mmkv', 'zod'],
    }),
  );

  const created = store.getState().memories.items[0];
  expect(created.title).toBe('MMKV Storage Key Versioning');
  expect(memoryRepository.getAll()).toHaveLength(initialCount + 1);
  expect(memoryRepository.search('zod')).toHaveLength(1);

  store.dispatch(removeMemory(created.id));
  expect(memoryRepository.getAll()).toHaveLength(initialCount);
});

test('taskRepository and repositories safely recover from corrupted JSON', () => {
  getStorage().set('tarsy.memories.v1', '{bad-json');
  getStorage().set('tarsy.tasks.v1', '{"broken":true}');

  expect(memoryRepository.getAll()).toEqual([]);
  expect(taskRepository.getAll()).toEqual([]);
});

test('date helpers compute future reminder triggers and labels accurately', () => {
  const now = new Date('2026-12-18T10:00:00.000Z');
  const dueTomorrow = resolveDuePresetIso('Tomorrow, 7:00 PM', now);
  expect(dueTomorrow).not.toBeNull();

  const triggers = computeReminderTriggers(
    dueTomorrow,
    [REMINDER_OFFSET_DAY_BEFORE, REMINDER_OFFSET_DUE_TIME],
    now,
  );
  expect(triggers).toHaveLength(2);
  expect(triggers[0].offsetMinutes).toBe(REMINDER_OFFSET_DAY_BEFORE);
  expect(triggers[1].offsetMinutes).toBe(REMINDER_OFFSET_DUE_TIME);

  // Only future offsets are scheduled (day-before is skipped if due is 1 hour away).
  const inOneHour = resolveDuePresetIso('In 1 hour', now);
  const shortTriggers = computeReminderTriggers(
    inOneHour,
    [REMINDER_OFFSET_DAY_BEFORE, REMINDER_OFFSET_DUE_TIME],
    now,
  );
  expect(shortTriggers).toHaveLength(1);
  expect(shortTriggers[0].offsetMinutes).toBe(REMINDER_OFFSET_DUE_TIME);
  expect(formatTaskDueLabel(dueTomorrow, now)).toContain('Tomorrow,');

  // Adaptive reminder tiers: >= 24h -> 24h + 1h before; < 24h -> 2h + 10m before; <= 10m -> due time.
  const in30Hours = new Date(now.getTime() + 30 * 60 * 60 * 1000).toISOString();
  const in6Hours = new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString();
  const in5Minutes = new Date(now.getTime() + 5 * 60 * 1000).toISOString();

  expect(resolveAdaptiveReminderOffsets(in30Hours, now)).toEqual([
    REMINDER_OFFSET_DAY_BEFORE,
    REMINDER_OFFSET_ONE_HOUR_BEFORE,
  ]);
  expect(resolveAdaptiveReminderOffsets(in6Hours, now)).toEqual([
    REMINDER_OFFSET_TWO_HOURS_BEFORE,
    REMINDER_OFFSET_TEN_MINUTES_BEFORE,
  ]);
  expect(resolveAdaptiveReminderOffsets(in5Minutes, now)).toEqual([
    REMINDER_OFFSET_DUE_TIME,
  ]);
  expect(resolveAdaptiveReminderOffsets(null, now)).toEqual([]);

  const baseTask = {
    id: 'task-summary',
    title: 'Sample',
    notes: null,
    status: 'pending' as const,
    notificationIds: [],
    lastScheduleError: null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    schemaVersion: 1,
  };
  expect(
    getTaskReminderSummary(
      {
        ...baseTask,
        dueAt: in30Hours,
        reminderOffsets: [
          REMINDER_OFFSET_DAY_BEFORE,
          REMINDER_OFFSET_ONE_HOUR_BEFORE,
        ],
      },
      now,
    ),
  ).toBe('24H · 1H BEFORE');
  expect(
    getTaskReminderSummary(
      {
        ...baseTask,
        dueAt: inOneHour,
        reminderOffsets: [
          REMINDER_OFFSET_TWO_HOURS_BEFORE,
          REMINDER_OFFSET_TEN_MINUTES_BEFORE,
        ],
      },
      now,
    ),
  ).toBe('10M BEFORE');

  // TimePicker helpers produce exact minute-accurate local timestamps.
  const picked = buildTaskDueDate(
    { dayOffset: 1, hour12: 7, minute: 37, meridiem: 'PM' },
    now,
  );
  expect(picked.getHours()).toBe(19);
  expect(picked.getMinutes()).toBe(37);
  expect(picked.getSeconds()).toBe(0);
  expect(formatDayOffsetLabel(0, now)).toContain('Today');
  expect(formatDayOffsetLabel(1, now)).toContain('Tomorrow');

  const defaultVal = buildDefaultTaskTimeValue(now);
  expect(buildTaskDueDate(defaultVal, now).getTime()).toBeGreaterThan(
    now.getTime(),
  );

  const rel30 = applyRelativeMinutesToTaskTime(30, now);
  expect(
    Math.round(
      (buildTaskDueDate(rel30, now).getTime() - now.getTime()) / 60_000,
    ),
  ).toBe(30);

  // groupPendingTasks organizes pending items chronologically into Overdue, Today, Upcoming, No due date.
  const sections = groupPendingTasks(
    [
      { ...baseTask, id: 't-nodue', dueAt: null, reminderOffsets: [] },
      { ...baseTask, id: 't-upcoming', dueAt: in30Hours, reminderOffsets: [] },
      {
        ...baseTask,
        id: 't-overdue',
        dueAt: new Date(now.getTime() - 60 * 60 * 1000).toISOString(),
        reminderOffsets: [],
      },
      { ...baseTask, id: 't-today', dueAt: inOneHour, reminderOffsets: [] },
      {
        ...baseTask,
        id: 't-done',
        status: 'completed',
        dueAt: inOneHour,
        reminderOffsets: [],
      },
    ],
    now,
  );
  expect(sections.map(s => s.key)).toEqual([
    'overdue',
    'today',
    'upcoming',
    'no_due',
  ]);
  expect(sections.every(s => s.data.every(t => t.status === 'pending'))).toBe(
    true,
  );
});

test('creating memory or task displays confirmation notification with title', async () => {
  const originalOs = Platform.OS;
  Platform.OS = 'android';
  try {
    await store.dispatch(
      createMemoryWithNotification({
        title: 'Docker Compose Port Rule',
        content: 'Expose internal API on 3000 behind Nginx.',
        type: 'technical_note',
        tags: ['docker', 'nginx'],
      }),
    );

    expect(notifee.createChannel).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'tarsy-reminders-custom-v2',
        sound: 'tarsy_notification',
      }),
    );
    expect(notifee.displayNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'New Memory Added: Docker Compose Port Rule',
        android: expect.objectContaining({
          channelId: 'tarsy-reminders-custom-v2',
          sound: 'tarsy_notification',
        }),
      }),
    );

    await store.dispatch(
      createTaskWithReminders({
        title: 'Review API logs',
        notes: 'Check error budget',
        dueAt: null,
        reminderOffsets: [],
      }),
    );

    expect(notifee.displayNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'New Task Added: Review API logs',
      }),
    );
  } finally {
    Platform.OS = originalOs;
  }
});

test('task lifecycle schedules, cancels on completion, retries on error, and deletes Notifee triggers', async () => {
  const futureDue = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

  // First simulate permission denial -> task persists with visible error.
  (notifee.requestPermission as jest.Mock).mockResolvedValueOnce({
    authorizationStatus: AuthorizationStatus.DENIED,
  });

  const action1 = await store.dispatch(
    createTaskWithReminders({
      title: 'Submit portfolio demo',
      notes: 'Include architecture walkthrough',
      dueAt: futureDue,
      reminderOffsets: [REMINDER_OFFSET_DAY_BEFORE, REMINDER_OFFSET_DUE_TIME],
    }),
  );

  const created = action1.payload as ReturnType<
    typeof taskRepository.getAll
  >[number];
  expect(created.lastScheduleError).toContain('permission denied');
  expect(created.notificationIds).toEqual([]);

  // Retry after permission granted -> schedules both triggers.
  (notifee.requestPermission as jest.Mock).mockResolvedValueOnce({
    authorizationStatus: AuthorizationStatus.AUTHORIZED,
  });
  const retryAction = await store.dispatch(retryTaskReminder(created.id));
  const retried = retryAction.payload as typeof created;
  expect(retried.lastScheduleError).toBeNull();
  expect(retried.notificationIds).toHaveLength(2);
  expect(notifee.createTriggerNotification).toHaveBeenCalledTimes(2);

  // Completing the task cancels associated triggers.
  const completeAction = await store.dispatch(
    toggleTaskStatusWithReminders(created.id),
  );
  const completed = completeAction.payload as typeof created;
  expect(completed.status).toBe('completed');
  expect(completed.notificationIds).toEqual([]);
  expect(notifee.cancelTriggerNotification).toHaveBeenCalledTimes(2);

  // Deleting removes task cleanly from MMKV.
  await store.dispatch(deleteTaskWithReminders(created.id));
  expect(taskRepository.getAll().some(t => t.id === created.id)).toBe(false);
});

test('concurrent createTaskWithReminders and reconcileTaskSchedules never duplicates task IDs', async () => {
  const futureDue = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  let resolvePermission!: (val: { authorizationStatus: number }) => void;
  (notifee.requestPermission as jest.Mock).mockImplementationOnce(
    () =>
      new Promise(resolve => {
        resolvePermission = resolve;
      }),
  );

  const createPromise = store.dispatch(
    createTaskWithReminders({
      title: 'Avoid duplicate key during AppState resume',
      dueAt: futureDue,
      reminderOffsets: [REMINDER_OFFSET_DUE_TIME],
    }),
  );

  // Simulate AppState returning to active while permission dialog is open.
  await store.dispatch(reconcileTaskSchedules());
  resolvePermission({ authorizationStatus: AuthorizationStatus.AUTHORIZED });
  await createPromise;

  const matching = store
    .getState()
    .tasks.items.filter(
      t => t.title === 'Avoid duplicate key during AppState resume',
    );
  expect(matching).toHaveLength(1);
});
