

const fs = require('fs')
const path = require('path')

const SRC = path.join(__dirname, '..', 'src')
const read = (p) => fs.readFileSync(path.join(SRC, p), 'utf8')

const DAY = 24 * 60 * 60 * 1000
const now = Date.now()

describe('аудит 12.12: секреты промокодов', () => {
  test('в promo-codes.js нет открытых названий кодов', () => {
    const src = read('lib/promo-codes.js')
    expect(src).not.toMatch(/KEDR/i)
    expect(src).not.toContain('NUTRI-START')
    expect(src).not.toContain('BEAR-GIFT')
  })

  test('два списка кодов: годовые (43) и месячные (20)', () => {
    const src = read('lib/promo-codes.js')
    const hex = (block) => (src.match(new RegExp(block, 's')) || [''])[0].match(/'[0-9a-f]{64}',/g) || []
    expect(hex('const YEAR_CODE_HASHES = \\[[\\s\\S]*?\\n\\]')).toHaveLength(43)
    expect(hex('const MONTH_CODE_HASHES = \\[[\\s\\S]*?\\n\\]')).toHaveLength(20)
    expect(src).toContain('MONTH_CODE_HASHES')
  })

  test('комментарии в promo-codes удалены (17.12), секреты не светятся', () => {
    const src = read('lib/promo-codes.js')
    // 17.12: комментарии удалены из кода — правило живёт в git-истории
    expect(src).not.toContain('НАЗВАНИЯ КОДОВ никогда не пишем')
    expect(src).not.toMatch(/^\s*\/\//m)
  })
})

describe('аудит 12.12: promo-codes API', () => {
  const { sha256Hex, normalizePromoCode, matchPromoCodePlan, isValidPromoCode } = require('../src/lib/promo-codes')

  test('sha256Hex даёт известный вектор abc', () => {
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })

  test('normalizePromoCode терпит регистр, пробелы и дефисы', () => {
    expect(normalizePromoCode(' nb-abcde-fghjk ')).toBe('NBABCDE-FGHJK'.replace('-', ''))
  })

  test('чужой код не проходит, пустой — null/false', () => {
    expect(matchPromoCodePlan('')).toBeNull()
    expect(matchPromoCodePlan('NB-DEMO1-DEMO1')).toBeNull()
    expect(isValidPromoCode('NB-DEMO1-DEMO1')).toBe(false)
    expect(isValidPromoCode(null)).toBe(false)
  })
})

describe('аудит 12.12: триал — один раз', () => {
  const { useProStore } = require('../src/store/useProStore')

  beforeEach(() => {
    useProStore.setState({ pro: false, plan: null, activatedAt: null, trialUsedAt: null })
  })

  test('первый триал активируется и запоминается', () => {
    useProStore.getState().activate('trial')
    const s = useProStore.getState()
    expect(s.pro).toBe(true)
    expect(s.plan).toBe('trial')
    expect(s.trialUsedAt).toBeGreaterThan(0)
    expect(s.activatedAt).toBe(s.trialUsedAt)
  })

  test('повторное включение в живом окне НЕ перезапускает срок', () => {
    useProStore.getState().activate('trial')
    const first = useProStore.getState().trialUsedAt

    useProStore.getState().deactivate()
    useProStore.getState().activate('trial')
    const s = useProStore.getState()
    expect(s.pro).toBe(true)
    expect(s.activatedAt).toBe(first)
    expect(s.trialUsedAt).toBe(first)
  })

  test('после истечения триала повторное включение отказывает', () => {
    useProStore.setState({ trialUsedAt: now - 4 * DAY, pro: false, plan: null, activatedAt: null })
    useProStore.getState().activate('trial')
    expect(useProStore.getState().pro).toBe(false)
    expect(useProStore.getState().plan).toBeNull()
  })

  test('восстановленный триал честно гаснет refresh()', () => {
    useProStore.setState({ trialUsedAt: now - 4 * DAY, pro: true, plan: 'trial', activatedAt: now - 4 * DAY })
    useProStore.getState().refresh()
    expect(useProStore.getState().pro).toBe(false)
  })

  test('месячный код активирует план month на 31 день', () => {
    useProStore.setState({ pro: false, plan: null, activatedAt: null })
    useProStore.getState().activate('month')
    const s = useProStore.getState()
    expect(s.pro).toBe(true)
    expect(s.plan).toBe('month')
    expect(s.activatedAt).toBeGreaterThan(0)
  })
})

describe('аудит 12.12: PremiumCard и rollover', () => {
  test('PremiumCard: план из кода, одноразовый триал в UI', () => {
    const src = read('components/more/PremiumCard.jsx')
    expect(src).toContain('matchPromoCodePlan')
    expect(src).not.toContain('isValidPromoCode')
    expect(src).toContain('Триал уже использован')
    expect(src).toContain('activate(\'month\')')
    expect(src).toContain('activate(\'promo\')')
    expect(src).toContain('trialUsedAt')
  })

  test('rollover: срок Premium гаснет в живой сессии', () => {
    const src = read('lib/rollover.js')
    expect(src).toContain('useProStore')
    expect(src).toMatch(/refresh\(\)/)
    expect(src).toMatch(/useProStore\.getState\(\)\.refresh\(\)/)
  })

  test('chat.js: res.ok проверяется, json защищён', () => {
    const src = read('lib/chat.js')
    expect(src).toMatch(/if \(!res\.ok\)/)
    expect(src).toContain('Помощник недоступен')
  })
})
