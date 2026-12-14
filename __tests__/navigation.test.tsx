import React from 'react';
import { DeviceEventEmitter, Keyboard, TextInput } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { settingsRepository } from '@/repositories/mmkv/mmkvSettingsRepository';
import { store } from '@/store';
import { completeOnboarding, resetOnboarding } from '@/store/slices/userSlice';

beforeEach(() => {
  jest.useFakeTimers();
  settingsRepository.resetOnboarding();
  store.dispatch(resetOnboarding());
  store.dispatch(completeOnboarding('Aarav'));
});

afterEach(() => {
  jest.useRealTimers();
});

test('navigates across all 5 tabs and exercises Chat/Voice, Memories, Tasks, and Settings', async () => {
  let tree!: ReactTestRenderer.ReactTestRenderer;

  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });

  const root = tree.root;

  // Starts on HomeScreen
  expect(root.findByProps({ children: 'Aarav.' })).toBeTruthy();

  // Tap center circular Mic tab -> opens Chat / Audio UI
  const voiceTab = root.findByProps({ accessibilityLabel: 'Voice Assistant' });
  await ReactTestRenderer.act(async () => {
    voiceTab.props.onPress();
  });

  expect(root.findByProps({ children: 'Chat & Voice' })).toBeTruthy();
  expect(
    root.findByProps({ children: 'How can I help, Aarav?' }),
  ).toBeTruthy();

  // First stage: Ask TARSY placeholder and only Mic button on right
  expect(
    root.findByProps({ accessibilityLabel: 'Ask TARSY' }),
  ).toBeTruthy();
  expect(
    root.findAllByProps({ accessibilityLabel: 'Send message' }),
  ).toHaveLength(0);

  // Toggle listening -> dismisses keyboard, shows inline waveform + arrow loader
  const dismissSpy = jest.spyOn(Keyboard, 'dismiss');
  await ReactTestRenderer.act(async () => {
    root.findByProps({ accessibilityLabel: 'Toggle voice input' }).props.onPress();
  });
  expect(dismissSpy).toHaveBeenCalled();
  dismissSpy.mockRestore();

  expect(
    root.findByProps({ accessibilityLabel: 'Voice waveform input' }),
  ).toBeTruthy();
  expect(
    root.findByProps({ accessibilityLabel: 'Transcribing speech' }),
  ).toBeTruthy();

  // Stream partial speech result into expanded Ask TARSY input while loader stays active
  await ReactTestRenderer.act(async () => {
    DeviceEventEmitter.emit('TarsySpeechPartialResult', {
      text: 'Remind me tomorrow at 7 PM',
    });
  });
  expect(
    root.findByProps({ accessibilityLabel: 'Ask TARSY' }).props.value,
  ).toBe('Remind me tomorrow at 7 PM');
  expect(
    root.findByProps({ accessibilityLabel: 'Transcribing speech' }),
  ).toBeTruthy();

  // Stop recording -> finalizes, then final speech result enables Send arrow button
  await ReactTestRenderer.act(async () => {
    root
      .findByProps({ accessibilityLabel: 'Stop voice recording' })
      .props.onPress();
  });
  expect(
    root.findByProps({ accessibilityLabel: 'Transcribing speech' }),
  ).toBeTruthy();
  expect(
    root.findByProps({ accessibilityLabel: 'Ask TARSY' }).props.editable,
  ).toBe(false);

  await ReactTestRenderer.act(async () => {
    DeviceEventEmitter.emit('TarsySpeechResult', {
      text: 'Remind me tomorrow at 7 PM to revise closures',
    });
    DeviceEventEmitter.emit('TarsySpeechEnd');
  });

  expect(
    root.findByProps({ accessibilityLabel: 'Ask TARSY' }).props.value,
  ).toBe('Remind me tomorrow at 7 PM to revise closures');

  const sendDismissSpy = jest.spyOn(Keyboard, 'dismiss');
  await ReactTestRenderer.act(async () => {
    root.findByProps({ accessibilityLabel: 'Send message' }).props.onPress();
  });
  expect(sendDismissSpy).toHaveBeenCalled();
  sendDismissSpy.mockRestore();
  expect(
    root.findByProps({
      children:
        'Got it, Aarav. "Remind me tomorrow at 7 PM to revise closures" is noted — once Gemini and local storage are connected, I\'ll handle it right here.',
    }),
  ).toBeTruthy();

  // Memories tab: search filters memory list
  await ReactTestRenderer.act(async () => {
    root.findByProps({ accessibilityLabel: 'Memories' }).props.onPress();
  });
  expect(
    root.findByProps({ children: 'Android MMKV Nitro Autolinking Fix' }),
  ).toBeTruthy();

  const searchInput = root.findByProps({
    accessibilityLabel: 'Search memories',
  });
  await ReactTestRenderer.act(async () => {
    searchInput.props.onChangeText('Closures');
  });
  expect(
    root.findByProps({ children: 'JavaScript Closures & Lexical Scope' }),
  ).toBeTruthy();

  // Tasks tab: renders pending tasks and toggles completion
  await ReactTestRenderer.act(async () => {
    root.findByProps({ accessibilityLabel: 'Tasks' }).props.onPress();
  });
  expect(
    root.findByProps({ children: 'Revise JavaScript closures' }),
  ).toBeTruthy();

  await ReactTestRenderer.act(async () => {
    root
      .findByProps({
        accessibilityLabel: 'Mark Revise JavaScript closures as completed',
      })
      .props.onPress();
  });
  expect(root.findByProps({ children: 'Completed · 2' })).toBeTruthy();

  // Settings tab: edit display name updates Redux & MMKV
  await ReactTestRenderer.act(async () => {
    root.findByProps({ accessibilityLabel: 'Settings' }).props.onPress();
  });
  expect(
    root.findByProps({ children: 'TARSY addresses you as Aarav' }),
  ).toBeTruthy();

  await ReactTestRenderer.act(async () => {
    root.findByProps({ accessibilityLabel: 'Edit Name' }).props.onPress();
  });
  const editNameInput = root.findByProps({
    accessibilityLabel: 'Update your name',
  }) as ReactTestRenderer.ReactTestInstance;
  expect(editNameInput.type).toBe(TextInput);
  await ReactTestRenderer.act(async () => {
    editNameInput.props.onChangeText('Rohan');
  });
  await ReactTestRenderer.act(async () => {
    root.findByProps({ accessibilityLabel: 'Save Name' }).props.onPress();
  });

  expect(store.getState().user.userName).toBe('Rohan');
  expect(settingsRepository.getUserProfile().userName).toBe('Rohan');

  await ReactTestRenderer.act(async () => {
    tree.unmount();
  });
});
