import { z } from 'zod';
import {
  CreateMemoryInput,
  INITIAL_SEED_MEMORIES,
  MemoryRecord,
  MemoryType,
  UpdateMemoryPatch,
  memorySchema,
  normalizeMemoryTags,
  searchMemoryRecords,
} from '@/domain/types/memory';
import { MemoryRepository } from '@/repositories/interfaces/memoryRepository';
import { getStorage } from '@/repositories/mmkv/storage';

const MEMORIES_STORAGE_KEY = 'tarsy.memories.v1';

const memoriesCollectionSchema = z.object({
  schemaVersion: z.literal(1),
  seeded: z.boolean(),
  items: z.array(memorySchema),
});

type MemoriesCollection = z.infer<typeof memoriesCollectionSchema>;

/**
 * MMKV-backed repository for persisted local-first knowledge memories.
 */
export class MmkvMemoryRepository implements MemoryRepository {
  private idCounter = 0;

  private loadCollection(): MemoriesCollection {
    const raw = getStorage().getString(MEMORIES_STORAGE_KEY);
    if (!raw) {
      const seeded: MemoriesCollection = {
        schemaVersion: 1,
        seeded: true,
        items: INITIAL_SEED_MEMORIES,
      };
      getStorage().set(MEMORIES_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }

    try {
      const parsed = memoriesCollectionSchema.safeParse(JSON.parse(raw));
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

  private saveCollection(items: MemoryRecord[]): void {
    const payload: MemoriesCollection = {
      schemaVersion: 1,
      seeded: true,
      items,
    };
    getStorage().set(MEMORIES_STORAGE_KEY, JSON.stringify(payload));
  }

  getAll(): MemoryRecord[] {
    return this.loadCollection().items;
  }

  create(input: CreateMemoryInput): MemoryRecord {
    const nowIso = new Date().toISOString();
    const cleanedTags = normalizeMemoryTags(input.tags ?? []);
    const record: MemoryRecord = {
      id: `mem-${Date.now()}-${this.idCounter++}`,
      title: input.title.trim(),
      content: input.content.trim(),
      type: input.type,
      tags: cleanedTags.length > 0 ? cleanedTags : ['note'],
      projectId: input.projectId ?? null,
      source: input.source ?? 'user_entered',
      createdAt: nowIso,
      updatedAt: nowIso,
      schemaVersion: 1,
    };

    const existing = this.getAll();
    this.saveCollection([record, ...existing]);
    return record;
  }

  update(id: string, patch: UpdateMemoryPatch): MemoryRecord | null {
    const existing = this.getAll();
    const index = existing.findIndex(item => item.id === id);
    if (index === -1) {
      return null;
    }

    const current = existing[index];
    const updated: MemoryRecord = {
      ...current,
      ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
      ...(patch.content !== undefined
        ? { content: patch.content.trim() }
        : {}),
      ...(patch.type !== undefined ? { type: patch.type } : {}),
      ...(patch.tags !== undefined
        ? {
            tags:
              normalizeMemoryTags(patch.tags).length > 0
                ? normalizeMemoryTags(patch.tags)
                : current.tags,
          }
        : {}),
      ...(patch.projectId !== undefined ? { projectId: patch.projectId } : {}),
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

  search(query: string, typeFilter: 'all' | MemoryType = 'all'): MemoryRecord[] {
    return searchMemoryRecords(this.getAll(), query, typeFilter);
  }

  clearAll(): void {
    this.saveCollection([]);
  }
}

export const memoryRepository: MemoryRepository = new MmkvMemoryRepository();
