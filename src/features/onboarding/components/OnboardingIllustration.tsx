import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useResponsive } from '@/shared';
import { colors, radius } from '@/theme';

interface WaveBarSpec {
  id: string;
  baseHeight: number;
  minScale: number;
  maxScale: number;
  duration: number;
  delay: number;
  color: string;
}

const WAVE_BARS: readonly WaveBarSpec[] = [
  {
    id: 'outer-left',
    baseHeight: 26,
    minScale: 0.55,
    maxScale: 1.35,
    duration: 620,
    delay: 0,
    color: colors.outlineVariant,
  },
  {
    id: 'inner-left',
    baseHeight: 52,
    minScale: 0.6,
    maxScale: 1.28,
    duration: 540,
    delay: 140,
    color: colors.secondary,
  },
  {
    id: 'center',
    baseHeight: 78,
    minScale: 0.58,
    maxScale: 1.18,
    duration: 480,
    delay: 70,
    color: colors.primary,
  },
  {
    id: 'inner-right',
    baseHeight: 52,
    minScale: 0.6,
    maxScale: 1.28,
    duration: 560,
    delay: 220,
    color: colors.secondary,
  },
  {
    id: 'outer-right',
    baseHeight: 26,
    minScale: 0.55,
    maxScale: 1.35,
    duration: 640,
    delay: 100,
    color: colors.outlineVariant,
  },
];

/**
 * Animated 5-bar audio waveform for the Voice & Action onboarding slide.
 */
export function OnboardingIllustration() {
  const { normalize } = useResponsive();
  const animValues = useRef(WAVE_BARS.map(() => new Animated.Value(1))).current;

  useEffect(() => {
    const loops = animValues.map((val, idx) => {
      const spec = WAVE_BARS[idx];
      return Animated.loop(
        Animated.sequence([
          Animated.delay(spec.delay),
          Animated.timing(val, {
            toValue: spec.maxScale,
            duration: spec.duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: spec.minScale,
            duration: spec.duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      );
    });

    loops.forEach(loop => loop.start());
    return () => loops.forEach(loop => loop.stop());
  }, [animValues]);

  const barWidth = normalize(7);
  const barGap = normalize(11);

  const containerStyle = useMemo(
    () => [styles.row, { gap: barGap }],
    [barGap],
  );

  return (
    <View
      style={containerStyle}
      accessibilityLabel="Voice waveform animation"
    >
      {WAVE_BARS.map((bar, index) => (
        <Animated.View
          key={bar.id}
          style={[
            styles.bar,
            {
              width: barWidth,
              height: normalize(bar.baseHeight),
              backgroundColor: bar.color,
              transform: [{ scaleY: animValues[index] }],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    borderRadius: radius.full,
  },
});
