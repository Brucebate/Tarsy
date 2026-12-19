/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { NavigationContainer } from '@react-navigation/native';
import { useEffect } from 'react';
import { AppState, StatusBar, StyleSheet } from 'react-native';
import BootSplash from 'react-native-bootsplash';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { MainNavigator } from '@/app/navigation/MainNavigator';
import { OnboardingScreen } from '@/features/onboarding/screens/OnboardingScreen';
import { ensureNotificationPermission } from '@/services/notifications/reminderScheduler';
import { store } from '@/store';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { hydrateMemories } from '@/store/slices/memoriesSlice';
import {
  hydrateTasks,
  reconcileTaskSchedules,
} from '@/store/slices/tasksSlice';
import { hydrateUser } from '@/store/slices/userSlice';

function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <Provider store={store}>
        <SafeAreaProvider initialMetrics={initialWindowMetrics}>
          <BottomSheetModalProvider>
            <StatusBar barStyle="dark-content" />
            <AppRoot />
          </BottomSheetModalProvider>
        </SafeAreaProvider>
      </Provider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

function AppRoot() {
  const dispatch = useAppDispatch();
  const { hydrated, hasCompletedOnboarding } = useAppSelector(
    state => state.user,
  );

  useEffect(() => {
    dispatch(hydrateUser());
    dispatch(hydrateMemories());
    dispatch(hydrateTasks());
    dispatch(reconcileTaskSchedules());

    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        dispatch(reconcileTaskSchedules());
      }
    });

    return () => {
      subscription.remove();
    };
  }, [dispatch]);

  useEffect(() => {
    if (hydrated) {
      BootSplash.hide({ fade: true });
    }
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated || !hasCompletedOnboarding) {
      return;
    }

    let active = true;
    ensureNotificationPermission()
      .then(result => {
        if (active && result.granted) {
          dispatch(reconcileTaskSchedules());
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [dispatch, hydrated, hasCompletedOnboarding]);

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
