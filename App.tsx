/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import { NavigationContainer } from '@react-navigation/native';
import { useEffect } from 'react';
import { StatusBar } from 'react-native';
import BootSplash from 'react-native-bootsplash';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { MainNavigator } from '@/app/navigation/MainNavigator';
import { OnboardingScreen } from '@/features/onboarding/screens/OnboardingScreen';
import { store } from '@/store';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { hydrateUser } from '@/store/slices/userSlice';

function App() {
  return (
    <Provider store={store}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <StatusBar barStyle="dark-content" />
        <AppRoot />
      </SafeAreaProvider>
    </Provider>
  );
}

function AppRoot() {
  const dispatch = useAppDispatch();
  const { hydrated, hasCompletedOnboarding } = useAppSelector(
    state => state.user,
  );

  useEffect(() => {
    dispatch(hydrateUser());
  }, [dispatch]);

  useEffect(() => {
    if (hydrated) {
      BootSplash.hide({ fade: true });
    }
  }, [hydrated]);

  if (!hydrated) {
    return null;
  }

  if (!hasCompletedOnboarding) {
    return <OnboardingScreen />;
  }

  return (
    <NavigationContainer>
      <MainNavigator />
    </NavigationContainer>
  );
}

export default App;
