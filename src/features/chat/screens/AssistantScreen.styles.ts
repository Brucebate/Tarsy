import { StyleSheet } from 'react-native';
import {
  normalize,
  normalizeVertical,
  responsiveFont,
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
    borderBottomWidth: borders.hairlineWidth,
    borderBottomColor: colors.outline,
  },
  headerTitle: {
    fontFamily: fontFamilies.serifRegular,
    color: colors.onBackground,
    letterSpacing: -0.3,
  },
  keyboardContainer: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingTop: normalizeVertical(spacing.gutterLg),
    gap: normalizeVertical(spacing.gutterLg),
  },
  turnContainer: {
    gap: normalizeVertical(spacing.gutterMd),
  },
  emptyBlock: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: normalizeVertical(spacing.gutterXl),
  },
  emptyHeadline: {
    fontFamily: fontFamilies.serifRegular,
    fontSize: responsiveFont(26),
    lineHeight: responsiveFont(32),
    color: colors.onBackground,
    marginBottom: normalizeVertical(spacing.gutterSm),
  },
  emptySubtitle: {
    ...responsiveText(typography.bodyMd),
    color: colors.onSurfaceVariant,
    marginBottom: normalizeVertical(spacing.gutterLg),
  },
  chipsWrap: {
    gap: normalizeVertical(spacing.gutterSm),
  },
  starterChip: {
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.md),
    paddingHorizontal: normalize(spacing.gutterMd),
    paddingVertical: normalizeVertical(spacing.gutterSm + 4),
  },
  starterChipText: {
    ...responsiveText(typography.labelLg),
    color: colors.onBackground,
  },
  messageRow: {
    flexDirection: 'row',
  },
  messageRowUser: {
    justifyContent: 'flex-end',
  },
  messageRowAssistant: {
    justifyContent: 'flex-start',
  },
  userBubble: {
    maxWidth: '82%',
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: normalize(radius.xl),
    paddingHorizontal: normalize(spacing.gutterMd + 2),
    paddingVertical: normalizeVertical(spacing.gutterSm + 4),
  },
  assistantPlainBlock: {
    width: '100%',
    paddingVertical: normalizeVertical(2),
    gap: normalizeVertical(6),
  },
  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(spacing.gutterSm),
    paddingVertical: normalizeVertical(2),
  },
  thinkingText: {
    ...responsiveText(typography.bodyMd),
    color: colors.onSurfaceVariant,
  },
  assistantBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.secondaryContainer,
    borderRadius: normalize(radius.sm),
    paddingHorizontal: normalize(8),
    paddingVertical: normalizeVertical(3),
  },
  assistantBadgeGuard: {
    backgroundColor: colors.surfaceContainerHigh,
  },
  assistantBadgeError: {
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.error,
  },
  assistantBadgeText: {
    ...responsiveText({ ...typography.monoSm, fontSize: 10 }),
    color: colors.onSecondaryContainer,
    letterSpacing: 0.6,
  },
  assistantBadgeTextGuard: {
    color: colors.onSurfaceVariant,
  },
  assistantBadgeTextError: {
    color: colors.error,
  },
  sourcesText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
    marginTop: normalizeVertical(2),
  },
  retryTurnButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(6),
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outlineVariant,
    borderRadius: radius.full,
    paddingHorizontal: normalize(spacing.gutterSm + 4),
    paddingVertical: normalizeVertical(5),
    marginTop: normalizeVertical(4),
  },
  retryTurnButtonText: {
    ...responsiveText(typography.labelSm),
    color: colors.onBackground,
  },
  userMessageText: {
    ...responsiveText({ ...typography.bodyLg, lineHeight: 22 }),
    color: colors.onBackground,
  },
  assistantMessageText: {
    ...responsiveText(typography.bodyLg),
    color: colors.onBackground,
  },
  floatingOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: normalizeVertical(spacing.gutterXl),
  },
  fadeBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  composerOuter: {
    paddingTop: normalizeVertical(spacing.gutterXs),
  },
  voiceNoticePill: {
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.md),
    paddingHorizontal: normalize(spacing.gutterMd),
    paddingVertical: normalizeVertical(spacing.gutterSm),
    marginBottom: normalizeVertical(spacing.gutterSm),
  },
  voiceNoticeText: {
    ...responsiveText(typography.labelSm),
    color: colors.onSurfaceVariant,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: normalize(spacing.gutterSm),
    marginBottom: normalizeVertical(spacing.gutterSm),
  },
  quickActionPill: {
    backgroundColor: colors.surfaceContainer,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: radius.full,
    paddingHorizontal: normalize(spacing.gutterSm + 6),
    paddingVertical: normalizeVertical(6),
  },
  quickActionText: {
    ...responsiveText(typography.labelSm),
    color: colors.onBackground,
  },
  composerShell: {
    backgroundColor: colors.background,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    borderRadius: normalize(radius.xxl),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 0.3,
  },
  composerShellCompact: {
    paddingLeft: normalize(spacing.gutterSm + 4),
    paddingRight: normalize(spacing.gutterSm),
    paddingVertical: normalizeVertical(spacing.gutterSm),
  },
  composerShellExpanded: {
    paddingHorizontal: normalize(spacing.gutterMd),
    paddingTop: normalizeVertical(spacing.gutterMd),
    paddingBottom: normalizeVertical(spacing.gutterSm + 2),
    gap: normalizeVertical(spacing.gutterSm),
  },
  composerMainRowCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(spacing.gutterSm),
  },
  composerMainRowExpanded: {
    width: '100%',
  },
  expandedBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  plusButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusDot: {
    position: 'absolute',
    top: normalizeVertical(5),
    right: normalize(5),
    width: normalize(6),
    height: normalize(6),
    borderRadius: radius.full,
    backgroundColor: colors.secondary,
  },
  composerInput: {
    ...responsiveText(typography.bodyLg),
    flex: 1,
    color: colors.onBackground,
    maxHeight: normalizeVertical(108),
    paddingVertical: normalizeVertical(4),
  },
  composerInputExpanded: {
    flex: 0,
    width: '100%',
    maxHeight: normalizeVertical(140),
    paddingTop: 0,
    paddingBottom: normalizeVertical(2),
  },
  inlineWaveformWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: normalize(spacing.gutterXs),
    height: normalizeVertical(36),
  },
  inlineWaveTick: {
    width: normalize(2.2),
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(spacing.gutterSm),
  },
  micCircleButton: {
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micGhostButton: {
    borderRadius: radius.full,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  micDisabled: {
    opacity: 0.5,
  },
  stopCircleButton: {
    borderRadius: radius.full,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendCircleButton: {
    borderRadius: radius.full,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedOpacity: {
    opacity: 0.8,
  },
});
