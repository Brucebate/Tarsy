/**
 * Border radius and hairline border tokens from src/tarsy_design_system.md.
 */
export const radius = {
  sm: 6,
  default: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 30,
  full: 9999,
} as const;

export const borders = {
  hairlineWidth: 1,
} as const;

export type RadiusName = keyof typeof radius;
