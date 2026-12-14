import { StyleSheet } from 'react-native';
import { normalize } from '@/shared';
import { radius, spacing } from '@/theme';

export const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: normalize(spacing.gutterSm - 2),
  },
  pill: {
    borderRadius: radius.full,
  },
});
