

jest.mock(
  'expo-secure-store',
  () => {
    throw new Error('native module not available (тестовое окружение)')
  },
  { virtual: true }
)

const AsyncStorage = require('@react-native-async-storage/async-storage').default
const { secureStorage } = require('../src/lib/secure-storage')

describe('secureStorage: откат на AsyncStorage', () => {
  beforeEach(async () => {

    const keys = await AsyncStorage.getAllKeys()
    await AsyncStorage.multiRemove(keys)
  })

  test('setItem/getItem: запись и чтение через откат работают', async () => {
    await secureStorage.setItem('nutribear-cycle-v1', '{"enabled":true}')

    await expect(secureStorage.getItem('nutribear-cycle-v1')).resolves.toBe('{"enabled":true}')

    await expect(AsyncStorage.getItem('nutribear-cycle-v1')).resolves.toBe('{"enabled":true}')
  })

  test('getItem: старые данные из AsyncStorage возвращаются (миграция)', async () => {

    await AsyncStorage.setItem('nutribear-profile-v1', '{"name":"Катя"}')
    await expect(secureStorage.getItem('nutribear-profile-v1')).resolves.toBe('{"name":"Катя"}')
  })

  test('getItem: пустое хранилище — null', async () => {
    await expect(secureStorage.getItem('nutribear-cycle-v1')).resolves.toBeNull()
  })

  test('removeItem: чистит откатное хранилище и не падает без SecureStore', async () => {
    await secureStorage.setItem('nutribear-cycle-v1', 'x')
    await secureStorage.removeItem('nutribear-cycle-v1')
    await expect(AsyncStorage.getItem('nutribear-cycle-v1')).resolves.toBeNull()

    await expect(secureStorage.removeItem('nutribear-cycle-v1')).resolves.toBeUndefined()
  })
})
