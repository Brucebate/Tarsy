import { Easing } from 'react-native';

/**
 * Motion durations and easing curves from src/tarsy_design_system.md.
 */
export const motion = {
  stateChange: {
    duration: 120,
    delay: 0,
    easing: Easing.out(Easing.ease),
    bezier: [0, 0, 0.58, 1] as const,
  },
  surfaceEnter: {
    duration: 240,
    delay: 0,
    easing: Easing.bezier(0.2, 0, 0, 1),
    bezier: [0.2, 0, 0, 1] as const,
  },
  surfaceExit: {
    duration: 160,
    delay: 0,
    easing: Easing.bezier(0.3, 0, 1, 1),
    bezier: [0.3, 0, 1, 1] as const,
  },
} as const;

export const aiCoreStates = [
  'IDLE',
  'LISTENING',
  'THINKING',
  'SPEAKING',
  'ERROR',
] as const;

export type AiCoreState = (typeof aiCoreStates)[number];
