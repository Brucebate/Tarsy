/**
 * TARSY color palette tokens from src/tarsy_design_system.md.
 */
export const colors = {
  background: '#FFFFFF',
  onBackground: '#0F172A',
  surfaceDim: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceContainer: '#F8FAFC',
  surfaceContainerHigh: '#F1F5F9',
  onSurface: '#0F172A',
  onSurfaceVariant: '#475569',
  primary: '#0F172A',
  onPrimary: '#FFFFFF',
  primaryContainer: '#F1F5F9',
  onPrimaryContainer: '#0F172A',
  secondary: '#1B727E',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E6F4F6',
  onSecondaryContainer: '#0F4C54',
  outline: '#E2E8F0',
  outlineVariant: '#CBD5E1',
  success: '#0B5D56',
  onSuccess: '#FFFFFF',
  warning: '#92400E',
  onWarning: '#FFFFFF',
  error: '#B91C1C',
  onError: '#FFFFFF',
  /** Active intelligence teal accent noted in design overview. */
  accentTeal: '#20808D',
} as const;

export const darkElevationColors = {
  step0: '#070B12',
  step1: '#0C1220',
  step2: '#101827',
  step3: '#162033',
  border: '#1E293B',
  splashBackground: '#00040F',
} as const;

export type ColorName = keyof typeof colors;
