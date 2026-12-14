import { StyleSheet } from 'react-native';
import {
  normalize,
  normalizeVertical,
  responsiveText,
} from '@/shared';
import {
  borders,
  colors,
  fontFamilies,
  radius,
  spacing,
  typography,
} from '@/theme';

export const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: normalize(36),
    height: normalize(36),
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  centeredIndicator: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  headerSpacer: {
    width: normalize(36),
  },
  skipText: {
    ...responsiveText(typography.labelLg),
    color: colors.onSurfaceVariant,
  },
  slidePage: {
    flex: 1,
    alignItems: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  centeredContainer: {
    width: '100%',
    alignSelf: 'center',
  },
  introContentWrapper: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: normalizeVertical(spacing.gutterLg),
  },
  introCenterBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: normalize(spacing.gutterSm),
  },
  bottomActionGroup: {
    width: '100%',
    alignItems: 'center',
  },
  bottomLottieWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomWaveformWrapper: {
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  tagText: {
    ...responsiveText(typography.monoSm),
    color: colors.secondary,
    letterSpacing: 1,
    marginBottom: normalizeVertical(spacing.gutterSm + 2),
  },
  centeredText: {
    textAlign: 'center',
  },
  introHeadline: {
    fontFamily: fontFamilies.serifRegular,
    color: colors.onBackground,
    textAlign: 'center',
    letterSpacing: -0.4,
    marginBottom: normalizeVertical(spacing.gutterMd),
  },
  introSubtitle: {
    ...responsiveText(typography.bodyLg),
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    maxWidth: normalize(320),
  },
  personalizeScrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingBottom: normalizeVertical(spacing.gutterLg),
  },
  personalizeMain: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: normalizeVertical(spacing.gutterLg),
    paddingBottom: normalizeVertical(spacing.gutterXl),
  },
  personalizeHeadline: {
    fontFamily: fontFamilies.serifRegular,
    color: colors.onBackground,
    letterSpacing: -0.35,
    marginBottom: normalizeVertical(spacing.gutterSm + 4),
  },
  personalizeSubtitle: {
    ...responsiveText(typography.bodyLg),
    color: colors.onSurfaceVariant,
    marginBottom: normalizeVertical(spacing.gutterLg),
  },
  inputGroup: {
    marginBottom: normalizeVertical(spacing.gutterLg),
  },
  inputLabel: {
    ...responsiveText(typography.labelLg),
    fontFamily: fontFamilies.sansSemiBold,
    color: colors.onBackground,
    marginBottom: normalizeVertical(spacing.gutterSm),
  },
  nameInput: {
    ...responsiveText(typography.bodyLg),
    color: colors.onBackground,
    backgroundColor: colors.background,
    borderWidth: borders.hairlineWidth,
    borderRadius: normalize(radius.md),
    paddingHorizontal: normalize(spacing.gutterMd),
  },
  errorText: {
    ...responsiveText(typography.labelSm),
    color: colors.error,
    marginTop: normalizeVertical(spacing.gutterXs + 2),
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: normalize(radius.md),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalize(spacing.gutterSm),
    width: '100%',
  },
  primaryButtonPressed: {
    opacity: 0.88,
  },
  primaryButtonText: {
    ...responsiveText(typography.titleMd),
    color: colors.onPrimary,
  },
  footerTelemetry: {
    ...responsiveText(typography.monoSm),
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    letterSpacing: 0.8,
  },
});
