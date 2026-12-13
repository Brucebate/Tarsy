import rememberAnimation from '@/assets/animations/remember.json';

export type OnboardingBottomVisual = 'memory-lottie' | 'voice-waveform';

export interface OnboardingSlideData {
  id: 'memory' | 'voice' | 'personalize';
  tag: string;
  headline: string;
  subtitle: string;
  bottomVisual?: OnboardingBottomVisual;
  bottomLottieSource?: typeof rememberAnimation;
  ctaLabel: string;
}

export const ONBOARDING_SLIDES: readonly OnboardingSlideData[] = [
  {
    id: 'memory',
    tag: '01 · MEMORY VAULT',
    headline: 'Remember everything\nthat matters.',
    subtitle:
      'Capture learning notes, technical decisions, and ideas in a private, local-first second brain.',
    bottomVisual: 'memory-lottie',
    bottomLottieSource: rememberAnimation,
    ctaLabel: 'Continue',
  },
  {
    id: 'voice',
    tag: '02 · VOICE & ACTION',
    headline: 'Think out loud. Stay in flow.',
    subtitle:
      'Speak or type naturally to schedule reminders, prioritize tasks, and recall past work in seconds.',
    bottomVisual: 'voice-waveform',
    ctaLabel: 'Continue',
  },
  {
    id: 'personalize',
    tag: '03 · PERSONALIZE',
    headline: 'What should TARSY call you?',
    subtitle:
      'Your name is stored locally on this device so TARSY can greet you and tailor your daily briefings.',
    ctaLabel: 'Launch TARSY',
  },
] as const;
