import Config from 'react-native-config';

/**
 * Typed runtime environment values exposed via react-native-config (.env).
 */
export const env = {
  geminiApiKey: (Config.GEMINI_API_KEY ?? '').trim(),
  hasGeminiApiKey: Boolean((Config.GEMINI_API_KEY ?? '').trim()),
} as const;
