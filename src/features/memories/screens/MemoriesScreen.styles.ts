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
    paddingBottom: normalizeVertical(spacing.gutterSm + 4),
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
  searchSection: {
    marginBottom: normalizeVertical(spacing.gutterSm + 4),
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(spacing.gutterSm),
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.md),
    paddingHorizontal: normalize(spacing.gutterMd),
    height: normalizeVertical(44),
  },
  searchInput: {
    ...responsiveText(typography.bodyMd),
    flex: 1,
    color: colors.onBackground,
    paddingVertical: 0,
  },
  filterRowWrap: {
    marginBottom: normalizeVertical(spacing.gutterSm + 4),
  },
  filterScroll: {
    gap: normalize(spacing.gutterSm),
  },
  filterChip: {
    paddingHorizontal: normalize(spacing.gutterSm + 6),
    paddingVertical: normalizeVertical(7),
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
  },
  filterChipTextActive: {
    color: colors.onPrimary,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: normalizeVertical(spacing.gutterSm),
  },
  countText: {
    ...responsiveText(typography.monoSm),
    color: colors.onSurfaceVariant,
  },
  listContent: {
    gap: normalizeVertical(spacing.gutterSm + 4),
    paddingTop: normalizeVertical(spacing.gutterXs),
  },
  memoryCard: {
    backgroundColor: colors.background,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.md),
    padding: normalize(spacing.gutterMd),
  },
  cardPressed: {
    backgroundColor: colors.surfaceContainer,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: normalizeVertical(spacing.gutterSm),
  },
  cardHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(spacing.gutterSm + 4),
  },
  typeBadge: {
    backgroundColor: colors.secondaryContainer,
    borderRadius: normalize(radius.sm),
    paddingHorizontal: normalize(8),
    paddingVertical: normalizeVertical(3),
  },
  typeBadgeText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSecondaryContainer,
  },
  dateText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
  },
  cardTitle: {
    ...responsiveText(typography.titleMd),
    color: colors.onBackground,
    marginBottom: normalizeVertical(4),
  },
  cardContent: {
    ...responsiveText(typography.bodyMd),
    color: colors.onSurfaceVariant,
    marginBottom: normalizeVertical(spacing.gutterSm + 4),
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: normalize(6),
  },
  tagPill: {
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: normalize(radius.sm),
    paddingHorizontal: normalize(8),
    paddingVertical: normalizeVertical(3),
  },
  tagText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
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
    maxHeight: '82%',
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
  modalMeta: {
    ...responsiveText(typography.monoSm),
    color: colors.onSurfaceVariant,
    marginTop: normalizeVertical(4),
    marginBottom: normalizeVertical(spacing.gutterMd),
  },
  modalBodyScroll: {
    maxHeight: normalizeVertical(300),
    marginBottom: normalizeVertical(spacing.gutterMd),
  },
  modalBody: {
    ...responsiveText(typography.bodyLg),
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
  multilineInput: {
    minHeight: normalizeVertical(88),
    textAlignVertical: 'top',
  },
  typePickerRow: {
    gap: normalize(spacing.gutterSm),
    paddingVertical: normalizeVertical(2),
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
