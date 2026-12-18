import {
  CreateMemoryInput,
  MemoryRecord,
  MemoryType,
  UpdateMemoryPatch,
} from '@/domain/types/memory';

export interface MemoryRepository {
  getAll(): MemoryRecord[];
  create(input: CreateMemoryInput): MemoryRecord;
  update(id: string, patch: UpdateMemoryPatch): MemoryRecord | null;
  delete(id: string): boolean;
  search(query: string, typeFilter?: 'all' | MemoryType): MemoryRecord[];
  clearAll(): void;
}
