/* eslint-env jest */
jest.mock('react-native-bootsplash', () => {
  return {
    hide: jest.fn().mockResolvedValue(),
    isVisible: jest.fn(),
    useHideAnimation: jest.fn().mockReturnValue({
      container: {},
      logo: { source: 0 },
      brand: { source: 0 },
    }),
  };
});

jest.mock('react-native-mmkv', () => {
  const stores = new Map();

  return {
    createMMKV: jest.fn(({ id = 'default' } = {}) => {
      if (!stores.has(id)) {
        stores.set(id, new Map());
      }
      const data = stores.get(id);

      return {
        id,
        getString: jest.fn(key => data.get(key)),
        getBoolean: jest.fn(key => data.get(key)),
        getNumber: jest.fn(key => data.get(key)),
        set: jest.fn((key, value) => {
          data.set(key, value);
        }),
        contains: jest.fn(key => data.has(key)),
        remove: jest.fn(key => data.delete(key)),
        getAllKeys: jest.fn(() => Array.from(data.keys())),
        clearAll: jest.fn(() => data.clear()),
      };
    }),
  };
});

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === '__esModule') {
          return true;
        }
        return props => React.createElement(View, props);
      },
    },
  );
});

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 375, height: 812 };
  const SafeAreaInsetsContext = React.createContext(insets);
  const SafeAreaFrameContext = React.createContext(frame);
  return {
    SafeAreaInsetsContext,
    SafeAreaFrameContext,
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: ({ children }) => children,
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => frame,
    initialWindowMetrics: { insets, frame },
  };
});

jest.mock('lottie-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  return props => React.createElement(View, props);
});

const { NativeModules, PermissionsAndroid } = require('react-native');

NativeModules.TarsySpeech = {
  isAvailable: jest.fn().mockResolvedValue(true),
  startListening: jest.fn().mockResolvedValue(undefined),
  stopListening: jest.fn().mockResolvedValue(undefined),
  cancelListening: jest.fn().mockResolvedValue(undefined),
  addListener: jest.fn(),
  removeListeners: jest.fn(),
};

if (PermissionsAndroid) {
  PermissionsAndroid.check = jest.fn().mockResolvedValue(true);
  PermissionsAndroid.request = jest.fn().mockResolvedValue('granted');
}

jest.mock('react-native-config', () => ({
  __esModule: true,
  Config: {},
  default: {},
}));
