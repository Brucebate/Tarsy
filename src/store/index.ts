import { configureStore } from '@reduxjs/toolkit';
import memoriesReducer from '@/store/slices/memoriesSlice';
import tasksReducer from '@/store/slices/tasksSlice';
import userReducer from '@/store/slices/userSlice';

export const store = configureStore({
  reducer: {
    user: userReducer,
    memories: memoriesReducer,
    tasks: tasksReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
