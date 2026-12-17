

jest.requireActual('./helpers/react-native-stub')
jest.requireActual('./helpers/async-storage-stub')

describe('metFromKcal: обратная формула MET', () => {
  const { metFromKcal, kcalBurned } = require('@/lib/data/exercises')

  test('формула MET и metFromKcal — взаимные обратные', () => {

    const met = metFromKcal(250, 42, 42)
    expect(met).toBeCloseTo(8.1, 1)
    expect(kcalBurned(met, 42, 42)).toBe(250)
  })

  test('без веса, минут или калорий — null', () => {
    expect(metFromKcal(250, 0, 42)).toBeNull()
    expect(metFromKcal(250, 42, 0)).toBeNull()
    expect(metFromKcal(0, 42, 42)).toBeNull()
  })
})

describe('calibrateCustomFromKcal: ручная цифра запоминается', () => {
  let useExerciseStore, calibrateCustomFromKcal

  beforeAll(() => {
    ;({ useExerciseStore, calibrateCustomFromKcal } = require('@/store/useExerciseStore'))
  })

  beforeEach(() => {
    useExerciseStore.setState({
      logs: {},
      custom: [
        { id: 'custom-box', name: 'Бокс', emoji: '🥊', met: 5.5 },
        { id: 'custom-pad', name: 'Падел', emoji: '🏸', met: 7 },
      ],
    })
  })

  test('ручные ккал за N минут запоминаются как новый MET тренировки', () => {
    const met = calibrateCustomFromKcal('custom-box', 250, 42, 42)
    expect(met).not.toBeNull()
    const box = useExerciseStore.getState().custom.find((c) => c.id === 'custom-box')
    expect(box.met).toBe(met)

    const { kcalBurned } = require('@/lib/data/exercises')
    expect(kcalBurned(box.met, 42, 42)).toBe(250)

    expect(useExerciseStore.getState().custom.find((c) => c.id === 'custom-pad').met).toBe(7)
  })

  test('существенное отличие запоминается даже после округления MET', () => {

    const met = calibrateCustomFromKcal('custom-box', 300, 42, 42)
    expect(met).not.toBeNull()
    expect(met).toBeGreaterThan(5.5)
  })

  test('цифра в пределах 2% от текущей — калибровка не нужна (null)', () => {

    expect(calibrateCustomFromKcal('custom-box', 170, 42, 42)).toBeNull()
    const box = useExerciseStore.getState().custom.find((c) => c.id === 'custom-box')
    expect(box.met).toBe(5.5)
  })

  test('абсурдная интенсивность (MET вне 1..25) не запоминается', () => {

    expect(calibrateCustomFromKcal('custom-box', 5000, 5, 42)).toBeNull()
    expect(useExerciseStore.getState().custom.find((c) => c.id === 'custom-box').met).toBe(5.5)
  })

  test('каталожная тренировка не калибруется — только «Мои»', () => {
    expect(calibrateCustomFromKcal('run', 300, 42, 42)).toBeNull()
  })

  test('неизвестный id — null', () => {
    expect(calibrateCustomFromKcal('custom-ghost', 300, 42, 42)).toBeNull()
  })

  test('без веса в профиле калибровка невозможна — null', () => {
    expect(calibrateCustomFromKcal('custom-box', 300, 42, 0)).toBeNull()
    expect(calibrateCustomFromKcal('custom-box', 300, 42, undefined)).toBeNull()
  })

  test('повторная калибровка перезаписывает MET на новую цифру', () => {
    calibrateCustomFromKcal('custom-box', 250, 42, 42)
    const met2 = calibrateCustomFromKcal('custom-box', 320, 42, 42)
    expect(met2).not.toBeNull()
    const box = useExerciseStore.getState().custom.find((c) => c.id === 'custom-box')
    expect(box.met).toBe(met2)
  })
})
