import {
  CreateTaskInput,
  TaskRecord,
  UpdateTaskPatch,
} from '@/domain/types/task';

export interface TaskRepository {
  getAll(): TaskRecord[];
  create(input: CreateTaskInput): TaskRecord;
  update(id: string, patch: UpdateTaskPatch): TaskRecord | null;
  delete(id: string): boolean;
  clearAll(): void;
}
