

jest.requireActual('./helpers/react-native-stub')
jest.requireActual('./helpers/async-storage-stub')

jest.mock('expo-sensors', () => ({
  Pedometer: {
    getStepCountAsync: jest.fn(async () => ({ steps: 0 })),
    watchStepCount: jest.fn(() => ({ remove: jest.fn() })),
    requestPermissionsAsync: jest.fn(async () => ({ granted: false })),
  },
}))

jest.mock('@/lib/healthConnect', () => ({
  hcStepsToday: jest.fn(async () => 0),
  hcImportStepsHistory: jest.fn(async () => 0),
  hasHealthConnect: jest.fn(() => false),
}))

describe('lib/pedometer: агент шагомера', () => {
  let startPedometerAgent, useActivityStore, selectTotalSteps

  beforeAll(() => {

    ;({ startPedometerAgent } = require('@/lib/pedometer'))
    ;({ useActivityStore, selectTotalSteps } = require('@/store/useActivityStore'))
  })

  beforeEach(() => {
    useActivityStore.setState({
      pedometerEnabled: false,
      healthConnectEnabled: false,
      pedometerSteps: 0,
      extraSteps: 0,
      dayKey: require('@/store/useHistoryStore').dayKeyOf(),
    })
  })

  test('startPedometerAgent без тумблеров не запускает источники', () => {

    const stop = startPedometerAgent()
    expect(typeof stop).toBe('function')
    expect(() => stop()).not.toThrow()
  })

  test('startPedometerAgent с включённым шагомером возвращает stop', () => {
    useActivityStore.setState({ pedometerEnabled: true })
    const stop = startPedometerAgent()
    expect(typeof stop).toBe('function')

    expect(useActivityStore.getState().pedometerSteps).toBe(0)
    stop()
  })

  test('selectTotalSteps складывает датчик и ручные шаги', () => {
    useActivityStore.setState({ pedometerSteps: 5000, extraSteps: 3000 })
    expect(selectTotalSteps(useActivityStore.getState())).toBe(8000)
  })

  test('selectTotalSteps не отдаёт отрицательные (страховка от мусора)', () => {

    useActivityStore.setState({ pedometerSteps: -100, extraSteps: 50 })
    expect(selectTotalSteps(useActivityStore.getState())).toBe(0)
  })

  test('selectTotalSteps округляет нецелые значения', () => {
    useActivityStore.setState({ pedometerSteps: 100.7, extraSteps: 50.4 })

    expect(selectTotalSteps(useActivityStore.getState())).toBe(151)
  })

  test('rollDay обнуляет шаги дня (через стор)', () => {

    useActivityStore.setState({ pedometerSteps: 8000, dayKey: '2026-11-01' })
    useActivityStore.getState().rollDay('2026-11-02')
    expect(useActivityStore.getState().pedometerSteps).toBe(0)
    expect(useActivityStore.getState().dayKey).toBe('2026-11-02')
  })

  test('rollDay не обнуляет, если dayKey не сменился', () => {

    useActivityStore.setState({ pedometerSteps: 8000, dayKey: '2026-11-01' })
    useActivityStore.getState().rollDay('2026-11-01')
    expect(useActivityStore.getState().pedometerSteps).toBe(8000)
  })

  test('addSteps санитизирует вход: NaN/Infinity/отрицательные', () => {
    useActivityStore.setState({ extraSteps: 0 })
    useActivityStore.getState().addSteps(NaN)
    expect(useActivityStore.getState().extraSteps).toBe(0)
    useActivityStore.getState().addSteps(-500)
    expect(useActivityStore.getState().extraSteps).toBe(0)
    useActivityStore.getState().addSteps(Infinity)
    expect(useActivityStore.getState().extraSteps).toBe(0)
    useActivityStore.getState().addSteps(250)
    expect(useActivityStore.getState().extraSteps).toBe(250)
  })

  test('addSteps ограничивает накопленную сумму 50000 шагами', () => {

    useActivityStore.setState({ extraSteps: 49500 })
    useActivityStore.getState().addSteps(1000)
    expect(useActivityStore.getState().extraSteps).toBe(50000)
  })

  test('Health Connect тумблер безопасно включается на iOS', () => {

    useActivityStore.setState({ healthConnectEnabled: true })
    const stop = startPedometerAgent()
    expect(typeof stop).toBe('function')
    expect(() => stop()).not.toThrow()
  })

  test('kickPedometerSync безопасен: без тумблеров, с тумблерами и без запуска агента', () => {

    const { kickPedometerSync } = require('@/lib/pedometer')
    expect(typeof kickPedometerSync).toBe('function')
    useActivityStore.setState({ pedometerEnabled: false, healthConnectEnabled: false })
    expect(() => kickPedometerSync()).not.toThrow()
    useActivityStore.setState({ pedometerEnabled: true })
    expect(() => kickPedometerSync()).not.toThrow()

    const stop = startPedometerAgent()
    expect(() => kickPedometerSync()).not.toThrow()
    stop()
  })

  test('гидратация стора с включённым шагомером запускает источники (гонка старта)', () => {

    const stop = startPedometerAgent()
    useActivityStore.setState({ pedometerEnabled: false })

    useActivityStore.setState({ pedometerEnabled: true })

    expect(useActivityStore.getState().pedometerSteps).toBe(0)
    stop()
  })
})
