import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { DEFAULT_USER_PROFILE, UserProfile } from '@/domain/types/user';
import { settingsRepository } from '@/repositories/mmkv/mmkvSettingsRepository';

export interface UserState extends UserProfile {
  hydrated: boolean;
}

const initialState: UserState = {
  ...DEFAULT_USER_PROFILE,
  hydrated: false,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    hydrateUser(state) {
      const profile = settingsRepository.getUserProfile();
      state.userName = profile.userName;
      state.hasCompletedOnboarding = profile.hasCompletedOnboarding;
      state.onboardingCompletedAt = profile.onboardingCompletedAt;
      state.hydrated = true;
    },
    completeOnboarding(state, action: PayloadAction<string>) {
      const profile = settingsRepository.completeOnboarding(action.payload);
      state.userName = profile.userName;
      state.hasCompletedOnboarding = profile.hasCompletedOnboarding;
      state.onboardingCompletedAt = profile.onboardingCompletedAt;
      state.hydrated = true;
    },
    updateUserName(state, action: PayloadAction<string>) {
      const profile = settingsRepository.updateUserName(action.payload);
      state.userName = profile.userName;
    },
    resetOnboarding(state) {
      const profile = settingsRepository.resetOnboarding();
      state.userName = profile.userName;
      state.hasCompletedOnboarding = profile.hasCompletedOnboarding;
      state.onboardingCompletedAt = profile.onboardingCompletedAt;
    },
  },
});

export const {
  hydrateUser,
  completeOnboarding,
  updateUserName,
  resetOnboarding,
} = userSlice.actions;

export default userSlice.reducer;
