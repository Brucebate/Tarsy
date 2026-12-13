import {
  DEFAULT_USER_PROFILE,
  UserProfile,
  sanitizeUserName,
  userProfileSchema,
} from '@/domain/types/user';
import { SettingsRepository } from '@/repositories/interfaces/settingsRepository';
import { getStorage } from '@/repositories/mmkv/storage';

const USER_PROFILE_KEY = 'tarsy.user.profile.v1';

/**
 * MMKV-backed settings repository for user identity and onboarding state.
 */
export class MmkvSettingsRepository implements SettingsRepository {
  getUserProfile(): UserProfile {
    const raw = getStorage().getString(USER_PROFILE_KEY);
    if (!raw) {
      return DEFAULT_USER_PROFILE;
    }

    try {
      const parsed = userProfileSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : DEFAULT_USER_PROFILE;
    } catch {
      return DEFAULT_USER_PROFILE;
    }
  }

  completeOnboarding(userName: string): UserProfile {
    const cleanedName = sanitizeUserName(userName);
    const nextProfile: UserProfile = {
      userName: cleanedName,
      hasCompletedOnboarding: true,
      onboardingCompletedAt: new Date().toISOString(),
    };
    getStorage().set(USER_PROFILE_KEY, JSON.stringify(nextProfile));
    return nextProfile;
  }

  updateUserName(userName: string): UserProfile {
    const current = this.getUserProfile();
    const cleanedName = sanitizeUserName(userName);
    const nextProfile: UserProfile = {
      ...current,
      userName: cleanedName,
    };
    getStorage().set(USER_PROFILE_KEY, JSON.stringify(nextProfile));
    return nextProfile;
  }

  resetOnboarding(): UserProfile {
    getStorage().remove(USER_PROFILE_KEY);
    return DEFAULT_USER_PROFILE;
  }
}

export const settingsRepository: SettingsRepository =
  new MmkvSettingsRepository();
