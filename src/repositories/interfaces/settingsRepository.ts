import { UserProfile } from '@/domain/types/user';

export interface SettingsRepository {
  getUserProfile(): UserProfile;
  completeOnboarding(userName: string): UserProfile;
  updateUserName(userName: string): UserProfile;
  resetOnboarding(): UserProfile;
}
