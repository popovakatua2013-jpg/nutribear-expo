

import AsyncStorage from '@react-native-async-storage/async-storage'

let SecureStore = null
try {

  SecureStore = require('expo-secure-store')
} catch {}

let nativeOk = null

async function backend() {
  if (SecureStore && nativeOk !== false) {
    if (nativeOk === null) {
      try {
        await SecureStore.getItemAsync('nutribear-secure-probe')
        nativeOk = true
      } catch {
        nativeOk = false
      }
    }
    if (nativeOk) return SecureStore
  }
  return AsyncStorage
}

export const secureStorage = {

  async getItem(key) {
    const store = await backend()
    try {
      const value = await store.getItemAsync(key)
      if (value != null) return value
    } catch {
      if (store === SecureStore) nativeOk = false
    }

    const legacy = await AsyncStorage.getItem(key)
    if (legacy != null && SecureStore && nativeOk !== false) {

      SecureStore.setItemAsync(key, legacy).catch(() => {
        nativeOk = false
      })
    }
    return legacy
  },

  async setItem(key, value) {
    const store = await backend()
    try {
      await store.setItemAsync(key, value)
      return
    } catch {
      if (store === SecureStore) nativeOk = false
    }
    await AsyncStorage.setItem(key, value)
  },

  async removeItem(key) {
    let failed = false
    if (SecureStore && nativeOk !== false) {
      try {
        await SecureStore.deleteItemAsync(key)
      } catch {

        nativeOk = false
        failed = true
      }
    }
    try {
      await AsyncStorage.removeItem(key)
    } catch {}
    if (failed && nativeOk === false) {

    }
  },
}
