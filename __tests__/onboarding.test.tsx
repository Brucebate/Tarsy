import React from 'react';
import { BackHandler, TextInput } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import {
  formatPersonalizedGreeting,
  sanitizeUserName,
} from '@/domain/types/user';
import { settingsRepository } from '@/repositories/mmkv/mmkvSettingsRepository';
import { store } from '@/store';
import { resetOnboarding } from '@/store/slices/userSlice';

beforeEach(() => {
  jest.useFakeTimers();
  settingsRepository.resetOnboarding();
  store.dispatch(resetOnboarding());
});

afterEach(() => {
  jest.useRealTimers();
});

test('sanitizes names and formats personalized greeting', () => {
  expect(sanitizeUserName('  Aarav   Sharma  ')).toBe('Aarav Sharma');
  expect(
    formatPersonalizedGreeting('', new Date('2026-12-14T09:00:00')),
  ).toBe('Good morning, Engineer. Your personal intelligence system is ready.');
  expect(
    formatPersonalizedGreeting('  Maya ', new Date('2026-12-14T20:00:00')),
  ).toBe('Good evening, Maya. Your personal intelligence system is ready.');
});

test('completing onboarding saves user name and transitions to personalized HomeScreen', async () => {
  let latestBackHandler: (() => boolean) | undefined;
  const backSpy = jest
    .spyOn(BackHandler, 'addEventListener')
    .mockImplementation((_event, handler) => {
      latestBackHandler = handler as () => boolean;
      return { remove: jest.fn() };
    });

  let tree!: ReactTestRenderer.ReactTestRenderer;

  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });

  const root = tree.root;

  // Slide 1 copy and Lottie animation
  expect(
    root.findByProps({ children: '01 · MEMORY VAULT' }),
  ).toBeTruthy();
  expect(
    root.findByProps({ accessibilityLabel: 'Remember animation' }),
  ).toBeTruthy();

  // Advance to Slide 2 via Continue and verify animated waveform
  const continueButtons = root.findAllByProps({
    accessibilityLabel: 'Continue',
  });
  await ReactTestRenderer.act(async () => {
    continueButtons[0].props.onPress();
  });
  expect(
    root.findByProps({ children: '02 · VOICE & ACTION' }),
  ).toBeTruthy();
  expect(
    root.findByProps({ accessibilityLabel: 'Voice waveform animation' }),
  ).toBeTruthy();

  // Skip to Slide 3
  const skipButton = root.findByProps({ accessibilityLabel: 'Skip' });
  await ReactTestRenderer.act(async () => {
    skipButton.props.onPress();
  });

  // Preview greeting card should not be rendered on Slide 3
  expect(
    root.findAll(
      node =>
        typeof node.props.children === 'string' &&
        node.props.children.includes('Your personal intelligence system is ready.'),
    ),
  ).toHaveLength(0);

  // Hardware/edge-swipe back on Slide 3 returns to Slide 2 without closing the app
  let handled = false;
  await ReactTestRenderer.act(async () => {
    handled = Boolean(latestBackHandler?.());
  });
  expect(handled).toBe(true);
  expect(
    root.findByProps({ accessibilityRole: 'progressbar' }).props
      .accessibilityValue.now,
  ).toBe(2);

  // Advance back to Slide 3 via Skip to complete onboarding
  await ReactTestRenderer.act(async () => {
    root.findByProps({ accessibilityLabel: 'Skip' }).props.onPress();
  });
  expect(
    root.findByProps({ accessibilityRole: 'progressbar' }).props
      .accessibilityValue.now,
  ).toBe(3);

  backSpy.mockRestore();

  // Attempting to launch without a name shows validation error
  const launchButton = root.findByProps({
    accessibilityLabel: 'Launch TARSY',
  });
  await ReactTestRenderer.act(async () => {
    launchButton.props.onPress();
  });
  expect(
    root.findByProps({
      children: 'Please enter the name you want TARSY to call you.',
    }),
  ).toBeTruthy();

  // Enter user name and launch TARSY
  const nameInput = root.findByType(TextInput);
  await ReactTestRenderer.act(async () => {
    nameInput.props.onChangeText('Karan');
  });

  await ReactTestRenderer.act(async () => {
    launchButton.props.onPress();
  });

  expect(store.getState().user.hasCompletedOnboarding).toBe(true);
  expect(store.getState().user.userName).toBe('Karan');
  expect(settingsRepository.getUserProfile().userName).toBe('Karan');
  expect(
    root.findByProps({
      children: 'Your private second brain is ready on this device.',
    }),
  ).toBeTruthy();
  expect(root.findByProps({ children: 'Karan.' })).toBeTruthy();
  expect(
    root.findByProps({ accessibilityLabel: 'Voice Assistant' }),
  ).toBeTruthy();

  await ReactTestRenderer.act(async () => {
    tree.unmount();
  });
});
