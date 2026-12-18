import notifee, {
  AlarmType,
  AndroidImportance,
  AndroidNotificationSetting,
  AuthorizationStatus,
  TimestampTrigger,
  TriggerType,
} from '@notifee/react-native';
import { Platform } from 'react-native';
import {
  REMINDER_OFFSET_DAY_BEFORE,
  REMINDER_OFFSET_ONE_HOUR_BEFORE,
  REMINDER_OFFSET_TEN_MINUTES_BEFORE,
  REMINDER_OFFSET_TWO_HOURS_BEFORE,
  TaskRecord,
  computeReminderTriggers,
} from '@/domain/types/task';

const LEGACY_CHANNEL_IDS = [
  'tarsy-reminders',
  'tarsy-reminders-custom-v1',
] as const;
export const REMINDER_CHANNEL_ID = 'tarsy-reminders-custom-v2';
export const REMINDER_SOUND_NAME = 'tarsy_notification';

export interface ScheduleRemindersResult {
  notificationIds: string[];
  error: string | null;
}

export interface ReminderPermissionStatus {
  authorized: boolean;
  exactAlarmEnabled: boolean;
  pendingTriggerCount: number;
}

function buildTriggerNotificationId(
  taskId: string,
  offsetMinutes: number,
): string {
  return `${taskId}-offset-${offsetMinutes}`;
}

async function ensureChannelCreated(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  // Remove legacy channels so Android registers a fresh channel with our bundled custom sound.
  await Promise.all(
    LEGACY_CHANNEL_IDS.map(id => notifee.deleteChannel(id).catch(() => {})),
  );
  await notifee.createChannel({
    id: REMINDER_CHANNEL_ID,
    name: 'TARSY Reminders',
    description: 'Scheduled task and due-time reminders from TARSY.',
    importance: AndroidImportance.HIGH,
    sound: REMINDER_SOUND_NAME,
  });
}

function isAuthorizedStatus(status: AuthorizationStatus): boolean {
  return (
    status === AuthorizationStatus.AUTHORIZED ||
    status === AuthorizationStatus.PROVISIONAL
  );
}

/**
 * Requests notification permission and prepares the Android notification channel.
 */
export async function ensureNotificationPermission(): Promise<{
  granted: boolean;
  exactAlarmEnabled: boolean;
}> {
  const settings = await notifee.requestPermission();
  const granted = isAuthorizedStatus(settings.authorizationStatus);
  if (!granted) {
    return { granted: false, exactAlarmEnabled: false };
  }

  await ensureChannelCreated();
  const refreshed = await notifee.getNotificationSettings();
  const exactAlarmEnabled =
    Platform.OS === 'android'
      ? refreshed.android?.alarm === AndroidNotificationSetting.ENABLED
      : true;

  return { granted: true, exactAlarmEnabled };
}

/**
 * Cancels scheduled trigger notifications by ID without throwing on stale IDs.
 */
export async function cancelTaskReminders(
  notificationIds: string[],
): Promise<void> {
  if (notificationIds.length === 0) {
    return;
  }
  await Promise.all(
    notificationIds.map(id =>
      notifee.cancelTriggerNotification(id).catch(() => {}),
    ),
  );
}

function formatReminderNotificationCopy(
  task: TaskRecord,
  offsetMinutes: number,
): { title: string; body: string } {
  if (offsetMinutes >= REMINDER_OFFSET_DAY_BEFORE) {
    return {
      title: `24h Reminder: ${task.title}`,
      body: task.notes ?? 'Due in 24 hours.',
    };
  }
  if (offsetMinutes === REMINDER_OFFSET_TWO_HOURS_BEFORE) {
    return {
      title: `2h Reminder: ${task.title}`,
      body: task.notes ?? 'Due in 2 hours.',
    };
  }
  if (offsetMinutes === REMINDER_OFFSET_ONE_HOUR_BEFORE) {
    return {
      title: `1h Reminder: ${task.title}`,
      body: task.notes ?? 'Due in 1 hour.',
    };
  }
  if (offsetMinutes === REMINDER_OFFSET_TEN_MINUTES_BEFORE) {
    return {
      title: `10m Reminder: ${task.title}`,
      body: task.notes ?? 'Due in 10 minutes.',
    };
  }
  if (offsetMinutes > 0) {
    return {
      title: `Upcoming: ${task.title}`,
      body: task.notes ?? `Due in ${offsetMinutes} minutes.`,
    };
  }
  return {
    title: task.title,
    body: task.notes ?? 'Scheduled TARSY reminder is due now.',
  };
}

async function scheduleWithChannel(
  task: TaskRecord,
  exactAlarmEnabled: boolean,
): Promise<ScheduleRemindersResult> {
  const triggers = computeReminderTriggers(task.dueAt, task.reminderOffsets);
  if (task.status !== 'pending' || triggers.length === 0) {
    return { notificationIds: [], error: null };
  }

  await ensureChannelCreated();
  const createdIds: string[] = [];

  try {
    for (const item of triggers) {
      const notificationId = buildTriggerNotificationId(
        task.id,
        item.offsetMinutes,
      );
      const copy = formatReminderNotificationCopy(task, item.offsetMinutes);

      const trigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: item.timestampMs,
        ...(Platform.OS === 'android' && exactAlarmEnabled
          ? {
              alarmManager: {
                type: AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE,
              },
            }
          : {}),
      };

      const scheduledId = await notifee.createTriggerNotification(
        {
          id: notificationId,
          title: copy.title,
          body: copy.body,
          data: {
            taskId: task.id,
            offsetMinutes: String(item.offsetMinutes),
          },
          android: {
            channelId: REMINDER_CHANNEL_ID,
            sound: REMINDER_SOUND_NAME,
            pressAction: {
              id: 'default',
            },
          },
        },
        trigger,
      );

      createdIds.push(scheduledId || notificationId);
    }

    return { notificationIds: createdIds, error: null };
  } catch (error) {
    await cancelTaskReminders(createdIds);
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Unable to schedule local reminder notification.';
    return { notificationIds: [], error: message };
  }
}

/**
 * Displays an immediate local notification confirming a newly added task or memory.
 */
export async function displayAddedNotification(params: {
  kind: 'task' | 'memory';
  title: string;
  body?: string | null;
  itemId?: string;
  skipPermissionCheck?: boolean;
}): Promise<void> {
  try {
    if (!params.skipPermissionCheck) {
      const permission = await ensureNotificationPermission();
      if (!permission.granted) {
        return;
      }
    }

    await ensureChannelCreated();
    const label =
      params.kind === 'task'
        ? `New Task Added: ${params.title}`
        : `New Memory Added: ${params.title}`;
    const fallbackBody =
      params.kind === 'task'
        ? 'Saved to your TARSY tasks.'
        : 'Saved to your TARSY memories.';

    await notifee.displayNotification({
      id: `${params.kind}-added-${params.itemId ?? Date.now()}`,
      title: label,
      body: params.body?.trim() || fallbackBody,
      data: {
        kind: params.kind,
        ...(params.itemId ? { itemId: params.itemId } : {}),
      },
      android: {
        channelId: REMINDER_CHANNEL_ID,
        sound: REMINDER_SOUND_NAME,
        pressAction: {
          id: 'default',
        },
      },
    });
  } catch {
    // Notification confirmation must never block saving local tasks or memories.
  }
}

/**
 * Cancels stale triggers for a task and schedules all valid future reminder offsets.
 */
export async function scheduleTaskReminders(
  task: TaskRecord,
): Promise<ScheduleRemindersResult> {
  await cancelTaskReminders(task.notificationIds);

  const triggers = computeReminderTriggers(task.dueAt, task.reminderOffsets);
  if (task.status !== 'pending' || triggers.length === 0) {
    return { notificationIds: [], error: null };
  }

  try {
    const permission = await ensureNotificationPermission();
    if (!permission.granted) {
      return {
        notificationIds: [],
        error:
          'Notification permission denied. Enable alerts in settings and retry.',
      };
    }

    return await scheduleWithChannel(task, permission.exactAlarmEnabled);
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Unable to request notification permissions.';
    return { notificationIds: [], error: message };
  }
}

/**
 * Silently ensures upcoming pending task triggers exist in Notifee on app startup.
 */
export async function reconcilePendingTaskReminders(
  tasks: TaskRecord[],
): Promise<
  Array<{
    taskId: string;
    notificationIds: string[];
    lastScheduleError: string | null;
  }>
> {
  try {
    const settings = await notifee.getNotificationSettings();
    if (!isAuthorizedStatus(settings.authorizationStatus)) {
      return [];
    }

    const exactAlarmEnabled =
      Platform.OS === 'android'
        ? settings.android?.alarm === AndroidNotificationSetting.ENABLED
        : true;
    const activeIds = new Set(await notifee.getTriggerNotificationIds());
    const updates: Array<{
      taskId: string;
      notificationIds: string[];
      lastScheduleError: string | null;
    }> = [];

    for (const task of tasks) {
      if (task.status !== 'pending') {
        if (task.notificationIds.length > 0) {
          await cancelTaskReminders(task.notificationIds);
          updates.push({
            taskId: task.id,
            notificationIds: [],
            lastScheduleError: null,
          });
        }
        continue;
      }

      const futureTriggers = computeReminderTriggers(
        task.dueAt,
        task.reminderOffsets,
      );
      if (futureTriggers.length === 0) {
        continue;
      }

      const expectedIds = futureTriggers.map(trigger =>
        buildTriggerNotificationId(task.id, trigger.offsetMinutes),
      );
      const needsReschedule = expectedIds.some(id => !activeIds.has(id));
      if (!needsReschedule) {
        continue;
      }

      await cancelTaskReminders(task.notificationIds);
      const result = await scheduleWithChannel(task, exactAlarmEnabled);
      updates.push({
        taskId: task.id,
        notificationIds: result.notificationIds,
        lastScheduleError: result.error,
      });
    }

    return updates;
  } catch {
    return [];
  }
}

/**
 * Reads current notification permission and pending trigger count without prompting.
 */
export async function getReminderPermissionStatus(): Promise<ReminderPermissionStatus> {
  try {
    const [settings, pendingIds] = await Promise.all([
      notifee.getNotificationSettings(),
      notifee.getTriggerNotificationIds(),
    ]);
    return {
      authorized: isAuthorizedStatus(settings.authorizationStatus),
      exactAlarmEnabled:
        Platform.OS === 'android'
          ? settings.android?.alarm === AndroidNotificationSetting.ENABLED
          : true,
      pendingTriggerCount: pendingIds.length,
    };
  } catch {
    return {
      authorized: false,
      exactAlarmEnabled: false,
      pendingTriggerCount: 0,
    };
  }
}

/**
 * Requests permission if needed, otherwise opens OS notification settings for TARSY.
 */
export async function requestOrOpenNotificationSettings(): Promise<ReminderPermissionStatus> {
  const permission = await ensureNotificationPermission();
  if (!permission.granted) {
    await notifee.openNotificationSettings().catch(() => {});
  }
  return getReminderPermissionStatus();
}
