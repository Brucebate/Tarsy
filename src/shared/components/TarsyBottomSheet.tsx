import {
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
  BottomSheetBackgroundProps,
  BottomSheetHandleProps,
  BottomSheetModal,
  BottomSheetView,
  TouchableOpacity,
} from '@gorhom/bottom-sheet';
import { X } from 'lucide-react-native';
import { ReactNode, forwardRef, useCallback } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  normalize,
  normalizeVertical,
  responsiveText,
  useResponsive,
} from '@/shared/utils/responsive';
import { borders, colors, radius, spacing, typography } from '@/theme';

const CLOSE_BUTTON_ZONE_HEIGHT = normalizeVertical(52);

export interface TarsyBottomSheetProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  onDismiss?: () => void;
  closeAccessibilityLabel?: string;
  children: ReactNode;
}

/**
 * Reusable TARSY editorial Gorhom BottomSheetModal with a top-center floating close button above the sheet.
 */
export const TarsyBottomSheet = forwardRef<
  BottomSheetModal,
  TarsyBottomSheetProps
>(
  (
    {
      title,
      eyebrow,
      subtitle,
      onDismiss,
      closeAccessibilityLabel = 'Close sheet',
      children,
    },
    ref,
  ) => {
    const insets = useSafeAreaInsets();
    const { hp, isTablet, normalize: n } = useResponsive();

    const renderBackdrop = useCallback(
      (backdropProps: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...backdropProps}
          appearsOnIndex={0}
          disappearsOnIndex={-1}
          opacity={0.38}
          pressBehavior="close"
        />
      ),
      [],
    );

    const handleClose = useCallback(() => {
      if (ref && typeof ref !== 'function' && ref.current) {
        ref.current.dismiss();
      }
    }, [ref]);

    const renderHandle = useCallback(
      (_handleProps: BottomSheetHandleProps) => (
        <View style={styles.handleOuter} pointerEvents="box-none">
          <View style={styles.floatingCloseRow} pointerEvents="box-none">
            <TouchableOpacity
              onPress={handleClose}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={closeAccessibilityLabel}
              style={styles.floatingCloseButton}
            >
              <X
                size={n(18)}
                color={colors.onBackground}
                strokeWidth={2.2}
              />
            </TouchableOpacity>
          </View>
          <View style={styles.sheetTopHandleBar}>
            <View style={styles.handleIndicator} />
          </View>
        </View>
      ),
      [closeAccessibilityLabel, handleClose, n],
    );

    const renderBackground = useCallback(
      ({ style }: BottomSheetBackgroundProps) => (
        <View
          pointerEvents="none"
          style={[style, styles.sheetBackground]}
        />
      ),
      [],
    );

    return (
      <BottomSheetModal
        ref={ref}
        enableDynamicSizing
        maxDynamicContentSize={Math.round(hp(92))}
        enablePanDownToClose
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
        onDismiss={onDismiss}
        backdropComponent={renderBackdrop}
        handleComponent={renderHandle}
        backgroundComponent={renderBackground}
      >
        <BottomSheetView
          style={[
            styles.contentWrap,
            {
              paddingHorizontal: isTablet ? n(32) : normalize(spacing.gutterLg),
              paddingBottom: insets.bottom + normalizeVertical(spacing.gutterLg),
            },
          ]}
        >
          <View style={styles.headerRow}>
            {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>

          {children}
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

TarsyBottomSheet.displayName = 'TarsyBottomSheet';

const styles = StyleSheet.create({
  handleOuter: {
    backgroundColor: 'transparent',
  },
  floatingCloseRow: {
    height: CLOSE_BUTTON_ZONE_HEIGHT,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: normalizeVertical(2),
  },
  floatingCloseButton: {
    width: normalize(40),
    height: normalize(40),
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: borders.hairlineWidth,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.14,
        shadowRadius: 8,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  sheetTopHandleBar: {
    alignItems: 'center',
    paddingTop: normalizeVertical(10),
    paddingBottom: normalizeVertical(4),
  },
  handleIndicator: {
    backgroundColor: colors.outlineVariant,
    width: normalize(40),
    height: normalizeVertical(4),
    borderRadius: radius.full,
  },
  sheetBackground: {
    top: CLOSE_BUTTON_ZONE_HEIGHT,
    backgroundColor: colors.background,
    borderTopLeftRadius: normalize(radius.xl),
    borderTopRightRadius: normalize(radius.xl),
    borderTopWidth: borders.hairlineWidth,
    borderLeftWidth: borders.hairlineWidth,
    borderRightWidth: borders.hairlineWidth,
    borderColor: colors.outline,
  },
  contentWrap: {
    paddingTop: normalizeVertical(spacing.gutterXs),
  },
  headerRow: {
    marginBottom: normalizeVertical(spacing.gutterMd),
    paddingBottom: normalizeVertical(spacing.gutterSm + 4),
    borderBottomWidth: borders.hairlineWidth,
    borderBottomColor: colors.outline,
  },
  eyebrow: {
    ...responsiveText({ ...typography.monoSm, fontSize: 10 }),
    color: colors.secondary,
    marginBottom: normalizeVertical(3),
  },
  title: {
    ...responsiveText(typography.titleLg),
    color: colors.onBackground,
  },
  subtitle: {
    ...responsiveText(typography.bodyMd),
    color: colors.onSurfaceVariant,
    marginTop: normalizeVertical(2),
  },
});
