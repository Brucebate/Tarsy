import { createMMKV, MMKV } from 'react-native-mmkv';

let sharedStorage: MMKV | null = null;

/**
 * Returns the singleton MMKV storage instance for local-first persistence.
 */
export function getStorage(): MMKV {
  if (!sharedStorage) {
    sharedStorage = createMMKV({ id: 'tarsy-storage' });
  }
  return sharedStorage;
}
