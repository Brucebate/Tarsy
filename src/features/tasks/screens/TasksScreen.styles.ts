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
  centeredContainer: {
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: normalizeVertical(spacing.gutterMd),
    paddingBottom: normalizeVertical(spacing.gutterMd),
  },
  title: {
    fontFamily: fontFamilies.serifRegular,
    color: colors.onBackground,
    letterSpacing: -0.35,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingHorizontal: normalize(spacing.gutterMd),
    paddingVertical: normalizeVertical(spacing.gutterSm + 1),
  },
  addButtonText: {
    ...responsiveText(typography.labelLg),
    color: colors.onPrimary,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: normalize(spacing.gutterSm),
    marginBottom: normalizeVertical(spacing.gutterMd),
  },
  filterTab: {
    paddingHorizontal: normalize(spacing.gutterSm + 6),
    paddingVertical: normalizeVertical(7),
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
  },
  filterTabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterTabText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
  },
  filterTabTextActive: {
    color: colors.onPrimary,
  },
  listContent: {
    gap: normalizeVertical(spacing.gutterSm + 4),
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.background,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.md),
    padding: normalize(spacing.gutterMd),
    gap: normalize(spacing.gutterSm + 4),
  },
  taskCardCompleted: {
    backgroundColor: colors.surfaceContainer,
  },
  checkbox: {
    width: normalize(22),
    height: normalize(22),
    borderRadius: normalize(radius.sm),
    borderWidth: 1.5,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: normalizeVertical(2),
  },
  checkboxCompleted: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  taskBody: {
    flex: 1,
  },
  taskTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: normalize(spacing.gutterSm),
  },
  taskTitle: {
    ...responsiveText(typography.titleMd),
    color: colors.onBackground,
    flex: 1,
  },
  taskTitleCompleted: {
    textDecorationLine: 'line-through',
    color: colors.onSurfaceVariant,
  },
  taskNotes: {
    ...responsiveText(typography.bodyMd),
    color: colors.onSurfaceVariant,
    marginTop: normalizeVertical(4),
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: normalize(spacing.gutterSm),
    marginTop: normalizeVertical(spacing.gutterSm + 2),
  },
  dueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(5),
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: normalize(radius.sm),
    paddingHorizontal: normalize(8),
    paddingVertical: normalizeVertical(4),
  },
  dueText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
  },
  reminderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(5),
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: normalize(radius.sm),
    paddingHorizontal: normalize(8),
    paddingVertical: normalizeVertical(4),
  },
  reminderBadgeActive: {
    backgroundColor: colors.secondaryContainer,
  },
  reminderText: {
    ...responsiveText({ ...typography.monoSm, fontSize: 10 }),
    color: colors.onSurfaceVariant,
  },
  reminderTextActive: {
    color: colors.onSecondaryContainer,
  },
  reminderBadgeError: {
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.error,
  },
  reminderTextError: {
    color: colors.error,
  },
  scheduleErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: normalize(spacing.gutterSm),
    marginTop: normalizeVertical(spacing.gutterSm),
    paddingTop: normalizeVertical(spacing.gutterSm),
    borderTopWidth: borders.hairlineWidth,
    borderTopColor: colors.outline,
  },
  scheduleErrorText: {
    ...responsiveText(typography.labelSm),
    color: colors.error,
    flex: 1,
  },
  retryButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingHorizontal: normalize(spacing.gutterSm + 4),
    paddingVertical: normalizeVertical(4),
  },
  retryButtonText: {
    ...responsiveText(typography.labelSm),
    color: colors.onPrimary,
  },
  emptyCard: {
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.md),
    padding: normalize(spacing.gutterLg),
    alignItems: 'center',
    marginTop: normalizeVertical(spacing.gutterMd),
  },
  emptyTitle: {
    ...responsiveText(typography.titleMd),
    color: colors.onBackground,
    marginBottom: normalizeVertical(4),
  },
  emptyBody: {
    ...responsiveText(typography.bodyMd),
    color: colors.onSurfaceVariant,
    textAlign: 'center',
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
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: normalizeVertical(spacing.gutterMd),
  },
  modalTitle: {
    ...responsiveText(typography.titleLg),
    color: colors.onBackground,
  },
  fieldLabel: {
    ...responsiveText(typography.labelLg),
    fontFamily: fontFamilies.sansSemiBold,
    color: colors.onBackground,
    marginBottom: normalizeVertical(6),
    marginTop: normalizeVertical(spacing.gutterSm),
  },
  input: {
    ...responsiveText(typography.bodyMd),
    color: colors.onBackground,
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.default),
    paddingHorizontal: normalize(spacing.gutterMd),
    paddingVertical: normalizeVertical(10),
  },
  notesInput: {
    minHeight: normalizeVertical(68),
    textAlignVertical: 'top',
  },
  presetsRow: {
    gap: normalize(spacing.gutterSm),
    paddingVertical: normalizeVertical(2),
  },
  presetChip: {
    paddingHorizontal: normalize(spacing.gutterSm + 6),
    paddingVertical: normalizeVertical(7),
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
  },
  presetChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  presetChipText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
  },
  presetChipTextActive: {
    color: colors.onPrimary,
  },
  togglesCard: {
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.md),
    marginTop: normalizeVertical(spacing.gutterMd),
    paddingHorizontal: normalize(spacing.gutterMd),
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: normalizeVertical(spacing.gutterSm + 4),
    gap: normalize(spacing.gutterMd),
  },
  toggleCopy: {
    flex: 1,
  },
  toggleTitle: {
    ...responsiveText(typography.labelLg),
    color: colors.onBackground,
  },
  toggleSub: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
  },
  divider: {
    height: borders.hairlineWidth,
    backgroundColor: colors.outline,
  },
  errorText: {
    ...responsiveText(typography.labelSm),
    color: colors.error,
    marginTop: normalizeVertical(spacing.gutterSm),
  },
  savePrimaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: normalize(radius.md),
    paddingVertical: normalizeVertical(13),
    alignItems: 'center',
    marginTop: normalizeVertical(spacing.gutterLg),
  },
  savePrimaryBtnText: {
    ...responsiveText(typography.titleMd),
    color: colors.onPrimary,
  },
  pressedOpacity: {
    opacity: 0.84,
  },
});
