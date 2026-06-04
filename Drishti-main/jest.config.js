module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['./jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-navigation|react-native-safe-area-context|react-native-gesture-handler|react-native-reanimated|react-native-vector-icons)/)',
  ],
};
