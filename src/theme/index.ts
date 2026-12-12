import { colors, darkElevationColors } from './color';
import { fontFamilies, tabularNumsStyle, typography } from './font';
import { aiCoreStates, motion } from './motion';
import { borders, radius } from './shape';
import { layout, spacing } from './spacing';

export {
  aiCoreStates,
  borders,
  colors,
  darkElevationColors,
  fontFamilies,
  layout,
  motion,
  radius,
  spacing,
  tabularNumsStyle,
  typography,
};

export type { ColorName } from './color';
export type { TypographyVariant } from './font';
export type { AiCoreState } from './motion';
export type { RadiusName } from './shape';
export type { SpacingName } from './spacing';

export const theme = {
  colors,
  darkElevationColors,
  fontFamilies,
  typography,
  tabularNumsStyle,
  spacing,
  layout,
  radius,
  borders,
  motion,
} as const;
