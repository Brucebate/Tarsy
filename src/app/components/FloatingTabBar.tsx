import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import {
  Brain,
  CheckSquare,
  Home,
  Mic,
  Settings,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '@/shared';
import { colors, fontFamilies } from '@/theme';
import { styles } from './FloatingTabBar.styles';

const TAB_LABELS: Record<string, string> = {
  Home: 'Home',
  Memories: 'Memories',
  Assistant: 'Voice',
  Tasks: 'Tasks',
  Settings: 'Settings',
};

/**
 * Full-width bottom tab bar with the center circular Mic button seated inside the bar.
 */
export function FloatingTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { normalize, normalizeFont } = useResponsive();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const barHeight = normalize(62);
  const totalHeight = barHeight + insets.bottom;
  const visibilityAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, event => {
      setKeyboardVisible(true);
      Animated.timing(visibilityAnim, {
        toValue: 0,
        duration: event.duration && event.duration > 0 ? event.duration : 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });

    const hideSub = Keyboard.addListener(hideEvent, event => {
      setKeyboardVisible(false);
      Animated.timing(visibilityAnim, {
        toValue: 1,
        duration: event.duration && event.duration > 0 ? event.duration : 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visibilityAnim]);

  const micSize = normalize(44);
  const iconSize = normalize(20);
  const micIconSize = normalize(20);
  const labelSize = normalizeFont(11);

  const translateY = visibilityAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [totalHeight, 0],
  });

  return (
    <Animated.View
      pointerEvents={keyboardVisible ? 'none' : 'auto'}
      style={[
        styles.wrapper,
        {
          paddingBottom: insets.bottom,
          opacity: visibilityAnim,
          transform: [{ translateY }],
        },
      ]}
    >
      <View style={[styles.bar, { height: barHeight }]}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const isCenterMic = route.name === 'Assistant';

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          if (isCenterMic) {
            return (
              <View key={route.key} style={styles.centerSlot}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={isFocused ? { selected: true } : {}}
                  accessibilityLabel={
                    options.tabBarAccessibilityLabel ?? 'Voice Assistant'
                  }
                  onPress={onPress}
                  onLongPress={onLongPress}
                  style={({ pressed }) => [
                    styles.micButton,
                    {
                      width: micSize,
                      height: micSize,
                      borderRadius: micSize / 2,
                      backgroundColor: isFocused
                        ? colors.secondary
                        : colors.primary,
                    },
                    pressed && styles.micPressed,
                  ]}
                >
                  <Mic
                    size={micIconSize}
                    color={colors.onPrimary}
                    strokeWidth={2}
                  />
                </Pressable>
              </View>
            );
          }

          const tintColor = isFocused
            ? colors.primary
            : colors.onSurfaceVariant;
          const label = TAB_LABELS[route.name] ?? route.name;

          const renderTabIcon = () => {
            const stroke = isFocused ? 2.1 : 1.75;
            switch (route.name) {
              case 'Home':
                return (
                  <Home size={iconSize} color={tintColor} strokeWidth={stroke} />
                );
              case 'Memories':
                return (
                  <Brain
                    size={iconSize}
                    color={tintColor}
                    strokeWidth={stroke}
                  />
                );
              case 'Tasks':
                return (
                  <CheckSquare
                    size={iconSize}
                    color={tintColor}
                    strokeWidth={stroke}
                  />
                );
              case 'Settings':
                return (
                  <Settings
                    size={iconSize}
                    color={tintColor}
                    strokeWidth={stroke}
                  />
                );
              default:
                return null;
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.tabSlot,
                pressed && styles.tabPressed,
              ]}
            >
              {renderTabIcon()}
              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  {
                    fontSize: labelSize,
                    color: tintColor,
                    fontFamily: isFocused
                      ? fontFamilies.sansSemiBold
                      : fontFamilies.sansMedium,
                  },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );
}
