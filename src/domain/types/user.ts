import { z } from 'zod';

export const userProfileSchema = z.object({
  userName: z.string(),
  hasCompletedOnboarding: z.boolean(),
  onboardingCompletedAt: z.string().nullable(),
});

export type UserProfile = z.infer<typeof userProfileSchema>;

export const DEFAULT_USER_PROFILE: UserProfile = {
  userName: '',
  hasCompletedOnboarding: false,
  onboardingCompletedAt: null,
};

/**
 * Normalizes and validates a user's display name for TARSY greetings.
 */
export function sanitizeUserName(rawName: string): string {
  return rawName.trim().replace(/\s+/g, ' ');
}

/**
 * Returns a calm time-of-day greeting for the device's local clock.
 */
export function getTimeOfDayGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
}

/**
 * Formats TARSY's signature personalized greeting line.
 */
export function formatPersonalizedGreeting(
  name: string,
  date: Date = new Date(),
): string {
  const cleaned = sanitizeUserName(name);
  const displayName = cleaned.length > 0 ? cleaned : 'Engineer';
  return `${getTimeOfDayGreeting(date)}, ${displayName}. Your personal intelligence system is ready.`;
}
