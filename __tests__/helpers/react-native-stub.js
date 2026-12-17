

module.exports = {
  NativeModules: {},
  Platform: { OS: 'ios', select: (o) => o.ios || o.default },
  AppState: { addEventListener: () => ({ remove() {} }) },
  Dimensions: { get: () => ({ width: 390, height: 844 }) },
  InteractionManager: { runAfterInteractions: (f) => f() },
  processColor: (c) => c,
  NativeEventEmitter: class {
    addListener() {
      return { remove() {} }
    }
    removeAllListeners() {}
    remove() {}
  },

  Share: {
    share: jest.fn(async () => ({ action: 'shared' })),
    shareAction: 'shared',
    dismissSheetAction: 'dismissed',
  },
}

