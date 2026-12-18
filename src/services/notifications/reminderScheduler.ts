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
  TaskRecord,
  computeReminderTriggers,
} from '@/domain/types/task';

export const REMINDER_CHANNEL_ID = 'tarsy-reminders';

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
  await notifee.createChannel({
    id: REMINDER_CHANNEL_ID,
    name: 'TARSY Reminders',
    description: 'Scheduled task and due-time reminders from TARSY.',
    importance: AndroidImportance.HIGH,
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
      const isDayBefore = item.offsetMinutes >= REMINDER_OFFSET_DAY_BEFORE;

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
          title: isDayBefore ? `Tomorrow: ${task.title}` : task.title,
          body:
            task.notes ??
            (isDayBefore
              ? 'Reminder 24 hours before your scheduled due time.'
              : 'Scheduled TARSY reminder is due now.'),
          data: {
            taskId: task.id,
            offsetMinutes: String(item.offsetMinutes),
          },
          android: {
            channelId: REMINDER_CHANNEL_ID,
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
