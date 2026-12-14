import { StyleSheet } from 'react-native';
import { normalize, normalizeVertical, responsiveText } from '@/shared';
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
  content: {
    paddingTop: normalizeVertical(spacing.gutterLg),
  },
  centeredContainer: {
    width: '100%',
    alignSelf: 'center',
  },
  greetingHeadline: {
    fontFamily: fontFamilies.serifRegular,
    color: colors.onBackground,
    letterSpacing: -0.4,
    marginBottom: normalizeVertical(spacing.gutterXs + 2),
  },
  greetingName: {
    fontFamily: fontFamilies.serifItalic,
    color: colors.secondary,
  },
  subtitle: {
    ...responsiveText(typography.bodyLg),
    color: colors.onSurfaceVariant,
    marginBottom: normalizeVertical(spacing.gutterLg),
  },
  quickAskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.xxl),
    paddingLeft: normalize(spacing.gutterMd),
    paddingRight: normalize(spacing.gutterSm),
    paddingVertical: normalizeVertical(spacing.gutterSm),
    gap: normalize(spacing.gutterSm),
    marginBottom: normalizeVertical(spacing.gutterLg),
  },
  quickAskPromptButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(spacing.gutterSm + 2),
    paddingVertical: normalizeVertical(spacing.gutterXs),
  },
  quickAskPlaceholder: {
    ...responsiveText(typography.bodyMd),
    color: colors.onSurfaceVariant,
    flex: 1,
  },
  quickMicButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedOpacity: {
    opacity: 0.8,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: normalize(spacing.gutterSm + 2),
    marginBottom: normalizeVertical(spacing.gutterXl),
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.md),
    paddingVertical: normalizeVertical(spacing.gutterMd),
    paddingHorizontal: normalize(spacing.gutterSm + 4),
  },
  metricValue: {
    ...responsiveText({ ...typography.titleLg, fontSize: 20 }),
    color: colors.onBackground,
    marginBottom: normalizeVertical(2),
  },
  metricLabel: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: normalizeVertical(spacing.gutterSm + 4),
  },
  sectionTitle: {
    ...responsiveText(typography.titleMd),
    color: colors.onBackground,
  },
  sectionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(4),
  },
  sectionLinkText: {
    ...responsiveText(typography.labelLg),
    color: colors.secondary,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.background,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.md),
    padding: normalize(spacing.gutterMd),
    gap: normalize(spacing.gutterMd),
    marginBottom: normalizeVertical(spacing.gutterLg),
  },
  featureIconWrap: {
    width: normalize(38),
    height: normalize(38),
    borderRadius: normalize(radius.default),
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureCopy: {
    flex: 1,
  },
  featureTitle: {
    ...responsiveText(typography.titleMd),
    color: colors.onBackground,
    marginBottom: normalizeVertical(2),
  },
  featureBody: {
    ...responsiveText(typography.bodyMd),
    color: colors.onSurfaceVariant,
  },
});
