import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import {
  CreateMemoryInput,
  MemoryRecord,
  UpdateMemoryPatch,
} from '@/domain/types/memory';
import { memoryRepository } from '@/repositories/mmkv/mmkvMemoryRepository';

export interface MemoriesState {
  items: MemoryRecord[];
  hydrated: boolean;
}

const initialState: MemoriesState = {
  items: [],
  hydrated: false,
};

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
});

export const {
  hydrateMemories,
  addMemory,
  updateMemory,
  removeMemory,
  clearAllMemories,
} = memoriesSlice.actions;

export default memoriesSlice.reducer;
