import { PayloadAction, createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  CreateMemoryInput,
  MEMORY_TYPE_LABELS,
  MemoryRecord,
  UpdateMemoryPatch,
} from '@/domain/types/memory';
import { memoryRepository } from '@/repositories/mmkv/mmkvMemoryRepository';
import { displayAddedNotification } from '@/services/notifications/reminderScheduler';

export interface MemoriesState {
  items: MemoryRecord[];
  hydrated: boolean;
}

const initialState: MemoriesState = {
  items: [],
  hydrated: false,
};

function buildAddedMemoryBody(memory: MemoryRecord): string {
  const typeLabel = MEMORY_TYPE_LABELS[memory.type];
  const singleLine = memory.content.replace(/\s+/g, ' ').trim();
  const preview =
    singleLine.length > 100 ? `${singleLine.slice(0, 97)}...` : singleLine;
  return preview ? `${typeLabel} · ${preview}` : `Saved to ${typeLabel} memories.`;
}

export const createMemoryWithNotification = createAsyncThunk(
  'memories/createWithNotification',
  async (input: CreateMemoryInput): Promise<MemoryRecord> => {
    const created = memoryRepository.create(input);
    await displayAddedNotification({
      kind: 'memory',
      title: created.title,
      body: buildAddedMemoryBody(created),
      itemId: created.id,
    });
    return created;
  },
);

const memoriesSlice = createSlice({
  name: 'memories',
  initialState,
  reducers: {
    hydrateMemories(state) {
      state.items = memoryRepository.getAll();
      state.hydrated = true;
    },
    addMemory(state, action: PayloadAction<CreateMemoryInput>) {
      const created = memoryRepository.create(action.payload);
      state.items.unshift(created);
    },
    updateMemory(
      state,
      action: PayloadAction<{ id: string; patch: UpdateMemoryPatch }>,
    ) {
      const updated = memoryRepository.update(
        action.payload.id,
        action.payload.patch,
      );
      if (!updated) {
        return;
      }
      const idx = state.items.findIndex(item => item.id === updated.id);
      if (idx !== -1) {
        state.items[idx] = updated;
      }
    },
    removeMemory(state, action: PayloadAction<string>) {
      const deleted = memoryRepository.delete(action.payload);
      if (deleted) {
        state.items = state.items.filter(item => item.id !== action.payload);
      }
    },
    clearAllMemories(state) {
      memoryRepository.clearAll();
      state.items = [];
    },
  },
  extraReducers: builder => {
    builder.addCase(createMemoryWithNotification.fulfilled, (state, action) => {
      const exists = state.items.some(item => item.id === action.payload.id);
      if (!exists) {
        state.items.unshift(action.payload);
      }
    });
  },
});

export const {
  hydrateMemories,
  addMemory,
  updateMemory,
  removeMemory,
  clearAllMemories,
} = memoriesSlice.actions;

export default memoriesSlice.reducer;
