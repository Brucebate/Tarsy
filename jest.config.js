module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest/setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-redux|@reduxjs/toolkit|immer|lucide-react-native|react-native-svg|react-native-safe-area-context|react-native-reanimated|react-native-worklets|react-native-gesture-handler|@gorhom/bottom-sheet)/)',
  ],
};
