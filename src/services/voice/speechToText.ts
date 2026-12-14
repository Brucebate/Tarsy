import {
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';

interface TarsySpeechNativeModule {
  isAvailable(): Promise<boolean>;
  startListening(languageTag?: string | null): Promise<void>;
  stopListening(): Promise<void>;
  cancelListening(): Promise<void>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

const nativeSpeech: TarsySpeechNativeModule | undefined =
  NativeModules.TarsySpeech;

const speechEmitter = nativeSpeech
  ? new NativeEventEmitter(nativeSpeech)
  : null;

export interface SpeechListeners {
  onStart?: () => void;
  onPartialResult?: (text: string) => void;
  onResult?: (text: string) => void;
  onRmsChanged?: (rms: number) => void;
  onEnd?: () => void;
  onError?: (error: { code: number; message: string }) => void;
}

/**
 * Checks whether native OS speech recognition is available on this device.
 */
export async function isSpeechAvailable(): Promise<boolean> {
  if (!nativeSpeech) {
    return false;
  }
  try {
    return await nativeSpeech.isAvailable();
  } catch {
    return false;
  }
}

/**
 * Requests runtime microphone permission on Android before starting dictation.
 */
export async function requestMicrophonePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  const alreadyGranted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
  );
  if (alreadyGranted) {
    return true;
  }

  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    {
      title: 'Microphone Permission',
      message:
        'TARSY needs microphone access to transcribe your speech into text.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    },
  );

  return result === PermissionsAndroid.RESULTS.GRANTED;
}

/**
 * Starts native OS speech-to-text dictation.
 */
export async function startSpeechRecognition(
  languageTag?: string,
): Promise<void> {
  if (!nativeSpeech) {
    throw new Error(
      'Native speech recognition module is not available. Rebuild the app.',
    );
  }
  await nativeSpeech.startListening(languageTag ?? null);
}

/**
 * Signals the recognizer to finish and emit the final transcription result.
 */
export async function stopSpeechRecognition(): Promise<void> {
  if (!nativeSpeech) {
    return;
  }
  await nativeSpeech.stopListening();
}

/**
 * Cancels an active speech session immediately without waiting for results.
 */
export async function cancelSpeechRecognition(): Promise<void> {
  if (!nativeSpeech) {
    return;
  }
  await nativeSpeech.cancelListening();
}

/**
 * Subscribes to native speech recognition events and returns a cleanup function.
 */
export function subscribeToSpeechEvents(listeners: SpeechListeners): () => void {
  if (!speechEmitter) {
    return () => {};
  }

  const subscriptions = [
    speechEmitter.addListener('TarsySpeechStart', () => {
      listeners.onStart?.();
    }),
    speechEmitter.addListener(
      'TarsySpeechPartialResult',
      (payload?: { text?: string }) => {
        if (payload?.text) {
          listeners.onPartialResult?.(payload.text);
        }
      },
    ),
    speechEmitter.addListener(
      'TarsySpeechResult',
      (payload?: { text?: string }) => {
        listeners.onResult?.(payload?.text ?? '');
      },
    ),
    speechEmitter.addListener(
      'TarsySpeechRms',
      (payload?: { rms?: number }) => {
        if (typeof payload?.rms === 'number') {
          listeners.onRmsChanged?.(payload.rms);
        }
      },
    ),
    speechEmitter.addListener('TarsySpeechEnd', () => {
      listeners.onEnd?.();
    }),
    speechEmitter.addListener(
      'TarsySpeechError',
      (payload?: { code?: number; message?: string }) => {
        listeners.onError?.({
          code: payload?.code ?? -1,
          message: payload?.message ?? 'Speech recognition failed.',
        });
      },
    ),
  ];

  return () => {
    subscriptions.forEach(sub => sub.remove());
  };
}
