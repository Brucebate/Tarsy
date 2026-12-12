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
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  serifRegular: {
    fontFamily: 'InstrumentSerif-Regular',
    fontSize: 28,
    color: '#0F172A',
  },
  serifItalic: {
    fontFamily: 'InstrumentSerif-Italic',
    fontSize: 24,
    color: '#1B727E',
  },
  sansRegular: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 16,
    color: '#0F172A',
  },
});

export default App;
