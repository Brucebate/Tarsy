/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import { useEffect } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import BootSplash from 'react-native-bootsplash';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { colors, fontFamilies, spacing, typography } from '@/theme';

function App() {
  useEffect(() => {
    BootSplash.hide({ fade: true });
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const safeAreaInsets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: safeAreaInsets.top,
          paddingBottom: safeAreaInsets.bottom,
        },
      ]}
    >
      <Text style={styles.serifRegular}>
        TARSY — Instrument Serif Regular
      </Text>
      <Text style={styles.serifItalic}>
        Your Mind, Amplified — Instrument Serif Italic
      </Text>
      <Text style={styles.sansRegular}>
        Personal AI Operating System — Plus Jakarta Sans
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterMd,
  },
  serifRegular: {
    ...typography.headlineLg,
    color: colors.onBackground,
  },
  serifItalic: {
    ...typography.headlineMd,
    fontFamily: fontFamilies.serifItalic,
    color: colors.secondary,
  },
  sansRegular: {
    ...typography.bodyLg,
    fontFamily: fontFamilies.sansMedium,
    color: colors.onBackground,
  },
});

export default App;
