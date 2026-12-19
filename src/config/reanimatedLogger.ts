import {
  ReanimatedLogLevel,
  configureReanimatedLogger,
} from 'react-native-reanimated';

// Suppress upstream @gorhom/bottom-sheet web-only dependency warnings on Reanimated 4 native while keeping errors enabled.
configureReanimatedLogger({
  level: ReanimatedLogLevel.error,
  strict: false,
});
