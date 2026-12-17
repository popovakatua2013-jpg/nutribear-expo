

const { useProStore } = require('../src/store/useProStore')

const DAY = 24 * 60 * 60 * 1000
const now = Date.now()

function setPlan(plan, activatedAt) {
  useProStore.setState({ pro: true, plan, activatedAt })
}

describe('useProStore.refresh: сроки планов', () => {
  beforeEach(() => {
    useProStore.setState({ pro: false, plan: null, activatedAt: null })
  })

  test('триал жив, пока не прошло 3 дня', () => {
    setPlan('trial', now - 2 * DAY)
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(true)
    expect(useProStore.getState().plan).toBe('trial')
  })

  test('триал гаснет после 3 дней', () => {
    setPlan('trial', now - 4 * DAY)
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(false)
    expect(useProStore.getState().plan).toBeNull()
    expect(useProStore.getState().activatedAt).toBeNull()
  })

  test('месяц жив до 31 дня, гаснет после', () => {
    setPlan('month', now - 30 * DAY)
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(true)

    setPlan('month', now - 32 * DAY)
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(false)
  })

  test('год жив до 366 дней (запас на високосный), гаснет после', () => {
    setPlan('year', now - 365 * DAY)
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(true)

    setPlan('year', now - 367 * DAY)
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(false)
  })

  test('промо жив до 366 дней, гаснет после', () => {
    setPlan('promo', now - 365 * DAY)
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(true)
    expect(useProStore.getState().plan).toBe('promo')

    setPlan('promo', now - 367 * DAY)
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(false)
    expect(useProStore.getState().plan).toBeNull()
  })

  test('activate() сохраняет промо-план как есть', () => {
    useProStore.getState().activate('promo')
    expect(useProStore.getState().pro).toBe(true)
    expect(useProStore.getState().plan).toBe('promo')
    expect(useProStore.getState().activatedAt).toBeGreaterThan(0)
    useProStore.setState({ pro: false, plan: null, activatedAt: null })
  })

  test('без активации refresh ничего не меняет', () => {
    useProStore.setState({ pro: false, plan: null, activatedAt: null })
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(false)

    setPlan('year', null)
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(true)
  })
})

describe('истечение подписки возвращает бесплатного напарника', () => {
  const { useCompanionStore } = require('../src/store/useCompanionStore')

  beforeEach(() => {
    useProStore.setState({ pro: false, plan: null, activatedAt: null })
    useCompanionStore.setState({ companionId: 'kedr' })
  })

  test('Фит после конца подписки — возврат к Кедру', () => {
    useCompanionStore.setState({ companionId: 'fit' })
    useProStore.setState({ pro: true, plan: 'month', activatedAt: now - 32 * DAY })
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(false)
    expect(useCompanionStore.getState().companionId).toBe('kedr')
  })

  test('Топаз/Бусинка после конца подписки — тоже возврат', () => {
    useCompanionStore.setState({ companionId: 'businka' })
    useProStore.setState({ pro: true, plan: 'year', activatedAt: now - 367 * DAY })
    useProStore.getState().refresh()
    expect(useCompanionStore.getState().companionId).toBe('kedr')
  })

  test('бесплатный Кедр при истечении подписки не меняется', () => {
    useCompanionStore.setState({ companionId: 'kedr' })
    useProStore.setState({ pro: true, plan: 'trial', activatedAt: now - 4 * DAY })
    useProStore.getState().refresh()
    expect(useCompanionStore.getState().companionId).toBe('kedr')
  })

  test('enforceTier: при активной подписке премиум-медведь остаётся', () => {
    useCompanionStore.setState({ companionId: 'fit' })
    useCompanionStore.getState().enforceTier(true, false)
    expect(useCompanionStore.getState().companionId).toBe('fit')

    useCompanionStore.getState().enforceTier(false, true)
    expect(useCompanionStore.getState().companionId).toBe('fit')
  })
})
