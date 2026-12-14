import { StyleSheet } from 'react-native';
import { normalize, normalizeVertical } from '@/shared';
import { borders, colors, spacing } from '@/theme';

export const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
    borderTopWidth: borders.hairlineWidth,
    borderTopColor: colors.outline,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: normalize(spacing.gutterXs),
  },
  tabSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: normalizeVertical(3),
  },
  tabPressed: {
    opacity: 0.72,
  },
  tabLabel: {
    letterSpacing: 0.1,
  },
  centerSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  micPressed: {
    transform: [{ scale: 0.94 }],
  },
});
