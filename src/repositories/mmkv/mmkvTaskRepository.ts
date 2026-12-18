import { z } from 'zod';
import {
  CreateTaskInput,
  TaskRecord,
  UpdateTaskPatch,
  createInitialSeedTasks,
  taskSchema,
} from '@/domain/types/task';
import { TaskRepository } from '@/repositories/interfaces/taskRepository';
import { getStorage } from '@/repositories/mmkv/storage';

const TASKS_STORAGE_KEY = 'tarsy.tasks.v1';

const tasksCollectionSchema = z.object({
  schemaVersion: z.literal(1),
  seeded: z.boolean(),
  items: z.array(taskSchema),
});

type TasksCollection = z.infer<typeof tasksCollectionSchema>;

/**
 * MMKV-backed repository for persisted tasks and reminder schedules.
 */
export class MmkvTaskRepository implements TaskRepository {
  private idCounter = 0;

  private loadCollection(): TasksCollection {
    const raw = getStorage().getString(TASKS_STORAGE_KEY);
    if (!raw) {
      const seeded: TasksCollection = {
        schemaVersion: 1,
        seeded: true,
        items: createInitialSeedTasks(),
      };
      getStorage().set(TASKS_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }

    try {
      const parsed = tasksCollectionSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        return parsed.data;
      }
    } catch {
      // Fall back to empty collection on corrupt JSON without throwing.
    }

    return {
      schemaVersion: 1,
      seeded: true,
      items: [],
    };
  }

  private saveCollection(items: TaskRecord[]): void {
    const payload: TasksCollection = {
      schemaVersion: 1,
      seeded: true,
      items,
    };
    getStorage().set(TASKS_STORAGE_KEY, JSON.stringify(payload));
  }

  getAll(): TaskRecord[] {
    return this.loadCollection().items;
  }

  create(input: CreateTaskInput): TaskRecord {
    const nowIso = new Date().toISOString();
    const record: TaskRecord = {
      id: `task-${Date.now()}-${this.idCounter++}`,
      title: input.title.trim(),
      notes: input.notes?.trim() ? input.notes.trim() : null,
      dueAt: input.dueAt ?? null,
      reminderOffsets: input.dueAt ? input.reminderOffsets ?? [] : [],
      status: 'pending',
      notificationIds: [],
      lastScheduleError: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      schemaVersion: 1,
    };

    const existing = this.getAll();
    this.saveCollection([record, ...existing]);
    return record;
  }

  update(id: string, patch: UpdateTaskPatch): TaskRecord | null {
    const existing = this.getAll();
    const index = existing.findIndex(item => item.id === id);
    if (index === -1) {
      return null;
    }

    const current = existing[index];
    const updated: TaskRecord = {
      ...current,
      ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
      ...(patch.notes !== undefined
        ? { notes: patch.notes?.trim() ? patch.notes.trim() : null }
        : {}),
      ...(patch.dueAt !== undefined ? { dueAt: patch.dueAt } : {}),
      ...(patch.reminderOffsets !== undefined
        ? { reminderOffsets: patch.reminderOffsets }
        : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.notificationIds !== undefined
        ? { notificationIds: patch.notificationIds }
        : {}),
      ...(patch.lastScheduleError !== undefined
        ? { lastScheduleError: patch.lastScheduleError }
        : {}),
      updatedAt: new Date().toISOString(),
    };

    const nextItems = [...existing];
    nextItems[index] = updated;
    this.saveCollection(nextItems);
    return updated;
  }

  delete(id: string): boolean {
    const existing = this.getAll();
    const filtered = existing.filter(item => item.id !== id);
    if (filtered.length === existing.length) {
      return false;
    }
    this.saveCollection(filtered);
    return true;
  }

  clearAll(): void {
    this.saveCollection([]);
  }
}

export const taskRepository: TaskRepository = new MmkvTaskRepository();
