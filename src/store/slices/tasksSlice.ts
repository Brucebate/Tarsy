import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  CreateTaskInput,
  TaskRecord,
  TaskStatus,
  UpdateTaskPatch,
  formatTaskDueLabel,
} from '@/domain/types/task';
import { taskRepository } from '@/repositories/mmkv/mmkvTaskRepository';
import {
  cancelTaskReminders,
  displayAddedNotification,
  reconcilePendingTaskReminders,
  scheduleTaskReminders,
} from '@/services/notifications/reminderScheduler';

export interface TasksState {
  items: TaskRecord[];
  hydrated: boolean;
}

const initialState: TasksState = {
  items: [],
  hydrated: false,
};

const inFlightTaskIds = new Set<string>();

function deduplicateTasks(tasks: TaskRecord[]): TaskRecord[] {
  const seen = new Set<string>();
  return tasks.filter(task => {
    if (seen.has(task.id)) {
      return false;
    }
    seen.add(task.id);
    return true;
  });
}

function buildAddedTaskBody(task: TaskRecord): string {
  const dueLabel = formatTaskDueLabel(task.dueAt);
  if (dueLabel && task.notes) {
    return `Due ${dueLabel} · ${task.notes}`;
  }
  if (dueLabel) {
    return `Due ${dueLabel}`;
  }
  return task.notes ?? 'Saved to your TARSY tasks.';
}

export const createTaskWithReminders = createAsyncThunk(
  'tasks/createWithReminders',
  async (input: CreateTaskInput): Promise<TaskRecord> => {
    const created = taskRepository.create(input);
    if (!created.dueAt || created.reminderOffsets.length === 0) {
      await displayAddedNotification({
        kind: 'task',
        title: created.title,
        body: buildAddedTaskBody(created),
        itemId: created.id,
      });
      return created;
    }

    inFlightTaskIds.add(created.id);
    try {
      const scheduleResult = await scheduleTaskReminders(created);
      const updated =
        taskRepository.update(created.id, {
          notificationIds: scheduleResult.notificationIds,
          lastScheduleError: scheduleResult.error,
        }) ?? created;

      if (!scheduleResult.error) {
        await displayAddedNotification({
          kind: 'task',
          title: updated.title,
          body: buildAddedTaskBody(updated),
          itemId: updated.id,
          skipPermissionCheck: true,
        });
      }

      return updated;
    } finally {
      inFlightTaskIds.delete(created.id);
    }
  },
);

export const toggleTaskStatusWithReminders = createAsyncThunk(
  'tasks/toggleStatusWithReminders',
  async (taskId: string): Promise<TaskRecord | null> => {
    const current = taskRepository.getAll().find(t => t.id === taskId);
    if (!current) {
      return null;
    }

    const nextStatus: TaskStatus =
      current.status === 'pending' ? 'completed' : 'pending';

    if (nextStatus === 'completed') {
      await cancelTaskReminders(current.notificationIds);
      return taskRepository.update(taskId, {
        status: 'completed',
        notificationIds: [],
        lastScheduleError: null,
      });
    }

    const reopened = taskRepository.update(taskId, {
      status: 'pending',
      lastScheduleError: null,
    });
    if (!reopened) {
      return null;
    }

    const scheduleResult = await scheduleTaskReminders(reopened);
    return taskRepository.update(taskId, {
      notificationIds: scheduleResult.notificationIds,
      lastScheduleError: scheduleResult.error,
    });
  },
);

export const updateTaskWithReminders = createAsyncThunk(
  'tasks/updateWithReminders',
  async (payload: {
    id: string;
    patch: UpdateTaskPatch;
  }): Promise<TaskRecord | null> => {
    const current = taskRepository.getAll().find(t => t.id === payload.id);
    if (!current) {
      return null;
    }

    await cancelTaskReminders(current.notificationIds);
    const updated = taskRepository.update(payload.id, {
      ...payload.patch,
      notificationIds: [],
      lastScheduleError: null,
    });
    if (!updated) {
      return null;
    }

    if (updated.status !== 'pending') {
      return updated;
    }

    const scheduleResult = await scheduleTaskReminders(updated);
    return taskRepository.update(updated.id, {
      notificationIds: scheduleResult.notificationIds,
      lastScheduleError: scheduleResult.error,
    });
  },
);

export const retryTaskReminder = createAsyncThunk(
  'tasks/retryReminder',
  async (taskId: string): Promise<TaskRecord | null> => {
    const current = taskRepository.getAll().find(t => t.id === taskId);
    if (!current || current.status !== 'pending') {
      return null;
    }

    const scheduleResult = await scheduleTaskReminders(current);
    return taskRepository.update(taskId, {
      notificationIds: scheduleResult.notificationIds,
      lastScheduleError: scheduleResult.error,
    });
  },
);

export const deleteTaskWithReminders = createAsyncThunk(
  'tasks/deleteWithReminders',
  async (taskId: string): Promise<string> => {
    const current = taskRepository.getAll().find(t => t.id === taskId);
    if (current && current.notificationIds.length > 0) {
      await cancelTaskReminders(current.notificationIds);
    }
    taskRepository.delete(taskId);
    return taskId;
  },
);

export const reconcileTaskSchedules = createAsyncThunk(
  'tasks/reconcileSchedules',
  async (): Promise<TaskRecord[]> => {
    const tasks = taskRepository
      .getAll()
      .filter(task => !inFlightTaskIds.has(task.id));
    const updates = await reconcilePendingTaskReminders(tasks);
    if (updates.length === 0) {
      return taskRepository.getAll();
    }

    for (const patch of updates) {
      if (!inFlightTaskIds.has(patch.taskId)) {
        taskRepository.update(patch.taskId, {
          notificationIds: patch.notificationIds,
          lastScheduleError: patch.lastScheduleError,
        });
      }
    }
    return taskRepository.getAll();
  },
);

const tasksSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    hydrateTasks(state) {
      state.items = deduplicateTasks(taskRepository.getAll());
      state.hydrated = true;
    },
    clearAllTasks(state) {
      taskRepository.clearAll();
      state.items = [];
    },
  },
  extraReducers: builder => {
    const replaceTask = (state: TasksState, updated: TaskRecord | null) => {
      if (!updated) {
        return;
      }
      const index = state.items.findIndex(item => item.id === updated.id);
      if (index !== -1) {
        state.items[index] = updated;
      }
    };

    const upsertTask = (state: TasksState, task: TaskRecord | null) => {
      if (!task) {
        return;
      }
      const index = state.items.findIndex(item => item.id === task.id);
      if (index !== -1) {
        state.items[index] = task;
      } else {
        state.items.unshift(task);
      }
    };

    builder.addCase(createTaskWithReminders.fulfilled, (state, action) => {
      upsertTask(state, action.payload);
    });
    builder.addCase(toggleTaskStatusWithReminders.fulfilled, (state, action) => {
      replaceTask(state, action.payload);
    });
    builder.addCase(updateTaskWithReminders.fulfilled, (state, action) => {
      replaceTask(state, action.payload);
    });
    builder.addCase(retryTaskReminder.fulfilled, (state, action) => {
      replaceTask(state, action.payload);
    });
    builder.addCase(deleteTaskWithReminders.fulfilled, (state, action) => {
      state.items = state.items.filter(item => item.id !== action.payload);
    });
    builder.addCase(reconcileTaskSchedules.fulfilled, (state, action) => {
      state.items = deduplicateTasks(action.payload);
      state.hydrated = true;
    });
  },
});

export const { hydrateTasks, clearAllTasks } = tasksSlice.actions;

export default tasksSlice.reducer;
