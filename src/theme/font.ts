import { Platform, TextStyle } from 'react-native';

/**
 * Exact linked static font family names in src/assets/fonts/.
 * Avoid pairing these with numeric fontWeight on Android so static weights resolve cleanly.
 */
export const fontFamilies = {
  serifRegular: 'InstrumentSerif-Regular',
  serifItalic: 'InstrumentSerif-Italic',
  sansExtraLight: 'PlusJakartaSans-ExtraLight',
  sansLight: 'PlusJakartaSans-Light',
  sansRegular: 'PlusJakartaSans-Regular',
  sansMedium: 'PlusJakartaSans-Medium',
  sansSemiBold: 'PlusJakartaSans-SemiBold',
  sansBold: 'PlusJakartaSans-Bold',
  sansExtraBold: 'PlusJakartaSans-ExtraBold',
  // Spline Sans Mono is not yet linked in src/assets/fonts/; fall back to system monospace.
  monoRegular: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
  monoMedium: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
} as const;

/**
 * Typography scale from src/tarsy_design_system.md.
 */
export const typography = {
  displayLg: {
    fontFamily: fontFamilies.serifRegular,
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -0.5,
  },
  displayLgMobile: {
    fontFamily: fontFamilies.serifRegular,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.25,
  },
  headlineLg: {
    fontFamily: fontFamilies.serifRegular,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.25,
  },
  headlineMd: {
    fontFamily: fontFamilies.serifRegular,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.15,
  },
  titleLg: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.15,
  },
  titleMd: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0,
  },
  bodyLg: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 15,
    lineHeight: 24,
    letterSpacing: 0,
  },
  bodyMd: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: 0,
  },
  labelLg: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
  labelSm: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.25,
  },
  monoMd: {
    fontFamily: fontFamilies.monoRegular,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.2,
  },
  monoSm: {
    fontFamily: fontFamilies.monoMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.5,
  },
} as const satisfies Record<string, TextStyle>;

export const tabularNumsStyle: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export type TypographyVariant = keyof typeof typography;
