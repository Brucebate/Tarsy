import { StyleSheet, View } from 'react-native';
import { useResponsive } from '@/shared';
import { colors, radius, spacing } from '@/theme';

interface StepIndicatorProps {
  totalSteps: number;
  currentStep: number;
}

/**
 * Three-pill horizontal progress indicator matching TARSY's onboarding header.
 */
export function StepIndicator({ totalSteps, currentStep }: StepIndicatorProps) {
  const { normalize } = useResponsive();

  return (
    <View
      style={styles.row}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: totalSteps, now: currentStep + 1 }}
    >
      {Array.from({ length: totalSteps }).map((_, index) => {
        const isActive = index === currentStep;
        const isCompleted = index < currentStep;

        return (
          <View
            key={index}
            style={[
              styles.pill,
              {
                width: isActive ? normalize(24) : normalize(14),
                height: normalize(4),
                backgroundColor: isActive
                  ? colors.primary
                  : isCompleted
                    ? colors.secondary
                    : colors.outline,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm - 2,
  },
  pill: {
    borderRadius: radius.full,
  },
});
