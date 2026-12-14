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
    paddingTop: normalizeVertical(spacing.gutterMd),
  },
  centeredContainer: {
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontFamily: fontFamilies.serifRegular,
    color: colors.onBackground,
    letterSpacing: -0.35,
    marginBottom: normalizeVertical(spacing.gutterLg),
  },
  sectionLabel: {
    ...responsiveText(typography.monoSm),
    color: colors.onSurfaceVariant,
    letterSpacing: 0.8,
    marginBottom: normalizeVertical(spacing.gutterSm),
  },
  groupCard: {
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.md),
    marginBottom: normalizeVertical(spacing.gutterLg),
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: normalize(spacing.gutterMd),
    paddingVertical: normalizeVertical(spacing.gutterSm + 6),
    gap: normalize(spacing.gutterSm + 4),
  },
  rowPressed: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  rowIconBox: {
    width: normalize(34),
    height: normalize(34),
    borderRadius: normalize(radius.default),
    backgroundColor: colors.background,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerIconBox: {
    borderColor: colors.outline,
  },
  rowBody: {
    flex: 1,
  },
  rowTitle: {
    ...responsiveText(typography.titleMd),
    color: colors.onBackground,
  },
  rowSub: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
    marginTop: normalizeVertical(1),
  },
  pillAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(5),
    backgroundColor: colors.background,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outlineVariant,
    borderRadius: radius.full,
    paddingHorizontal: normalize(10),
    paddingVertical: normalizeVertical(5),
  },
  pillActionText: {
    ...responsiveText(typography.labelSm),
    color: colors.onBackground,
  },
  statusChip: {
    backgroundColor: colors.secondaryContainer,
    borderRadius: normalize(radius.sm),
    paddingHorizontal: normalize(8),
    paddingVertical: normalizeVertical(4),
  },
  statusChipText: {
    ...responsiveText({ ...typography.monoSm, fontSize: 10 }),
    color: colors.onSecondaryContainer,
  },
  divider: {
    height: borders.hairlineWidth,
    backgroundColor: colors.outline,
    marginLeft: normalize(spacing.gutterMd + 34 + spacing.gutterSm + 4),
  },
  inlineEditor: {
    paddingHorizontal: normalize(spacing.gutterMd),
    paddingBottom: normalizeVertical(spacing.gutterMd),
    gap: normalizeVertical(spacing.gutterSm),
  },
  editInput: {
    ...responsiveText(typography.bodyMd),
    color: colors.onBackground,
    backgroundColor: colors.background,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.default),
    paddingHorizontal: normalize(spacing.gutterMd),
    paddingVertical: normalizeVertical(10),
  },
  errorText: {
    ...responsiveText(typography.labelSm),
    color: colors.error,
  },
  editActions: {
    flexDirection: 'row',
    gap: normalize(spacing.gutterSm + 4),
  },
  secondaryButton: {
    flex: 1,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.background,
    borderRadius: normalize(radius.default),
    paddingVertical: normalizeVertical(10),
    alignItems: 'center',
  },
  secondaryButtonText: {
    ...responsiveText(typography.labelLg),
    color: colors.onBackground,
  },
  saveButton: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: normalize(radius.default),
    paddingVertical: normalizeVertical(10),
    alignItems: 'center',
  },
  saveButtonText: {
    ...responsiveText(typography.labelLg),
    color: colors.onPrimary,
  },
  dangerText: {
    color: colors.error,
  },
  footerTelemetry: {
    ...responsiveText(typography.monoSm),
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    letterSpacing: 0.7,
    marginTop: normalizeVertical(spacing.gutterXs),
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    justifyContent: 'center',
    paddingHorizontal: normalize(spacing.pageMargin),
  },
  modalCard: {
    backgroundColor: colors.background,
    borderRadius: normalize(radius.lg),
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    padding: normalize(spacing.gutterLg),
    gap: normalizeVertical(spacing.gutterMd),
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    ...responsiveText(typography.titleLg),
    color: colors.onBackground,
  },
  confirmBody: {
    ...responsiveText(typography.bodyMd),
    color: colors.onSurfaceVariant,
  },
  codeBlock: {
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.default),
    padding: normalize(spacing.gutterMd),
  },
  codeText: {
    ...responsiveText(typography.monoSm),
    color: colors.onBackground,
  },
  dangerButton: {
    flex: 1,
    backgroundColor: colors.error,
    borderRadius: normalize(radius.default),
    paddingVertical: normalizeVertical(10),
    alignItems: 'center',
  },
  dangerButtonText: {
    ...responsiveText(typography.labelLg),
    color: colors.onError,
  },
});
