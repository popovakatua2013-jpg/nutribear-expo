

module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',

    '\\.(webp|png|jpg|jpeg|gif)$': '<rootDir>/__tests__/helpers/asset-stub.js',
    '^expo-constants$': '<rootDir>/__tests__/helpers/expo-constants-stub.js',
    '^@react-native-async-storage/async-storage$': '<rootDir>/__tests__/helpers/async-storage-stub.js',
    '^react-native$': '<rootDir>/__tests__/helpers/react-native-stub.js',
    '^react-native-svg$': '<rootDir>/__tests__/helpers/react-native-svg-stub.js',
  },
  transform: {
    '^.+\\.(js|jsx)$': ['babel-jest', { configFile: require.resolve('./babel.test.config.js') }],
  },
}
