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

jest.mock('react-native-worklets', () => ({
  __esModule: true,
  createSerializable: val => val,
  runOnUI: fn => fn,
  runOnJS: fn => fn,
  scheduleOnRN: fn => fn,
  scheduleOnUI: fn => fn,
}));

jest.mock('react-native-reanimated', () =>
  require('react-native-reanimated/mock'),
);

jest.mock('react-native-gesture-handler', () => {
  const ReactNative = require('react-native');
  const passthrough = ({ children }) => children;
  return {
    __esModule: true,
    GestureHandlerRootView: passthrough,
    GestureDetector: passthrough,
    Gesture: {
      Pan: () => ({
        onStart: () => ({}),
        onUpdate: () => ({}),
        onEnd: () => ({}),
      }),
      Tap: () => ({ onEnd: () => ({}) }),
      Simultaneous: () => ({}),
    },
    State: {
      UNDETERMINED: 0,
      FAILED: 1,
      BEGAN: 2,
      CANCELLED: 3,
      ACTIVE: 4,
      END: 5,
    },
    TextInput: ReactNative.TextInput,
    ScrollView: ReactNative.ScrollView,
    FlatList: ReactNative.FlatList,
    Switch: ReactNative.Switch,
    TouchableOpacity: ReactNative.TouchableOpacity,
    TouchableHighlight: ReactNative.TouchableHighlight,
    TouchableWithoutFeedback: ReactNative.TouchableWithoutFeedback,
  };
});

jest.mock('@gorhom/bottom-sheet', () =>
  require('@gorhom/bottom-sheet/mock'),
);

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: props => React.createElement(View, props),
    DateTimePickerAndroid: {
      open: jest.fn(),
      dismiss: jest.fn().mockResolvedValue(true),
    },
  };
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

jest.mock('@notifee/react-native', () => {
  const triggerIds = new Set();
  return {
    __esModule: true,
    default: {
      requestPermission: jest.fn().mockResolvedValue({ authorizationStatus: 1 }),
      getNotificationSettings: jest.fn().mockResolvedValue({
        authorizationStatus: 1,
        android: { alarm: 1 },
      }),
      createChannel: jest.fn().mockResolvedValue('tarsy-reminders-custom-v2'),
      deleteChannel: jest.fn().mockResolvedValue(undefined),
      displayNotification: jest.fn(async notification => {
        return notification?.id || 'notif-display-1';
      }),
      createTriggerNotification: jest.fn(async notification => {
        const id = notification?.id || `notif-${triggerIds.size + 1}`;
        triggerIds.add(id);
        return id;
      }),
      cancelTriggerNotification: jest.fn(async id => {
        triggerIds.delete(id);
      }),
      cancelAllNotifications: jest.fn(async ids => {
        if (Array.isArray(ids)) {
          ids.forEach(id => triggerIds.delete(id));
        } else {
          triggerIds.clear();
        }
      }),
      getTriggerNotificationIds: jest.fn(async () => Array.from(triggerIds)),
      openAlarmPermissionSettings: jest.fn().mockResolvedValue(undefined),
      openNotificationSettings: jest.fn().mockResolvedValue(undefined),
      onBackgroundEvent: jest.fn(),
    },
    AlarmType: {
      SET: 0,
      SET_AND_ALLOW_WHILE_IDLE: 1,
      SET_EXACT: 2,
      SET_EXACT_AND_ALLOW_WHILE_IDLE: 3,
      SET_ALARM_CLOCK: 4,
    },
    AndroidImportance: {
      DEFAULT: 3,
      HIGH: 4,
    },
    AndroidNotificationSetting: {
      NOT_SUPPORTED: -1,
      DISABLED: 0,
      ENABLED: 1,
    },
    AuthorizationStatus: {
      NOT_DETERMINED: -1,
      DENIED: 0,
      AUTHORIZED: 1,
      PROVISIONAL: 2,
    },
    TriggerType: {
      TIMESTAMP: 0,
      INTERVAL: 1,
    },
  };
});
