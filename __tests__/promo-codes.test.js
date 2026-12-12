// Коды активации Premium (решение Кати 19.11: поле ввода кода вместо
// демо-кнопки). Проверяем SHA-256 векторами (реализация чистым JS),
// нормализацию, работу валидатора против хэшей из репозитория, целостность
// партии кодов для продажи и ссылку на страницу оплаты.
// Плюс страховка исходника PremiumCard: активация без денег из карточки
// убрана, месяц/год открывают страницу оплаты, код активирует promo-план.

const fs = require('fs')
const path = require('path')
const {
  PAY_PAGE_URL,
  normalizePromoCode,
  sha256Hex,
  isValidPromoCode,
  matchPromoCodePlan,
} = require('../src/lib/promo-codes')
const { PRO_PLANS } = require('../src/store/useProStore')

describe('sha256Hex: корректная реализация (векторы)', () => {
  test('пустая строка', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  })

  test('"abc" — классический вектор', () => {
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })

  test('длинная строка через границу блока 64 байта', () => {
    // Длина 100 байт — два блока после паддинга
    expect(sha256Hex('a'.repeat(100))).toHaveLength(64)
    expect(sha256Hex('a'.repeat(100))).toBe(sha256Hex('a'.repeat(100)))
    expect(sha256Hex('a'.repeat(100))).not.toBe(sha256Hex('a'.repeat(99)))
  })

  test('кириллица не ломает UTF-8', () => {
    // python: hashlib.sha256('медведь'.encode()).hexdigest()
    expect(sha256Hex('медведь')).toBe('4e8901e1591cc7a64bff379e53af467ee51f0c07a4ff7ceaa9b9936623ea42ac')
  })
})

describe('normalizePromoCode', () => {
  // Аудит 12.12: реальные коды в тестах не пишем (публичный репозиторий) —
  // только обезличенные примеры формата
  test('регистр, пробелы и дефисы срезаются', () => {
    expect(normalizePromoCode('  nb-abcde-fghjk ')).toBe('NBABCDEFGHJK')
    expect(normalizePromoCode('Nb Abcde Fghjk')).toBe('NBABCDEFGHJK')
    expect(normalizePromoCode('nb–abcde–fghjk')).toBe('NBABCDEFGHJK')
    expect(normalizePromoCode('NB—ABCDE—FGHJK')).toBe('NBABCDEFGHJK')
  })

  test('код активации NB-XXXXX-XXXXX сводится к NB+10 символов', () => {
    expect(normalizePromoCode('nb-abcde-fghjk')).toBe('NBABCDEFGHJK')
    expect(normalizePromoCode('NB ABCDE FGHIK')).toBe('NBABCDEFGHIK')
    expect(normalizePromoCode('NB—ABCDE—FGHIK')).toBe('NBABCDEFGHIK')
  })

  test('пустые и мусорные входы', () => {
    expect(normalizePromoCode('')).toBe('')
    expect(normalizePromoCode('   ')).toBe('')
    expect(normalizePromoCode(null)).toBe('')
    expect(normalizePromoCode(undefined)).toBe('')
  })
})

describe('isValidPromoCode и matchPromoCodePlan', () => {
  // Аудит 12.12: реальные коды в тестах не пишем. Работоспособность
  // старых промо первых пользователей гарантируется целостностью
  // годового списка хэшей (см. блок «партия кодов» ниже)
  test('чужие/выдуманные коды не проходят', () => {
    expect(isValidPromoCode('NB-AAAAA-BBBBB')).toBe(false)
    expect(isValidPromoCode('PREMIUM')).toBe(false)
    expect(isValidPromoCode('NB-DEMO1-DEMO1')).toBe(false)
    expect(isValidPromoCode('')).toBe(false)
    expect(isValidPromoCode(null)).toBe(false)
  })

  test('matchPromoCodePlan: выдуманный код — null, без падений на мусоре', () => {
    expect(matchPromoCodePlan('NB-AAAAA-BBBBB')).toBeNull()
    expect(matchPromoCodePlan(null)).toBeNull()
    expect(matchPromoCodePlan(42)).toBeNull()
  })

  test('SHA-256 сходится с независимым хэшем (python hashlib)', () => {
    // Векторы посчитаны вне JS-реализации — взаимная проверка
    expect(sha256Hex('NB-DEMO1-DEMO1')).toBe('b2bdec83e4d23a0d291be7cc7756ee025148c70ed1df61a7e360dbcde6b8287d')
    expect(sha256Hex('Медведь2026')).toBe('ae239f9b9ce1852e989efbe8543f4852edb8a364dbea20cc4d00f3016bc7aa55')
    expect(sha256Hex('nutribear-test-vector')).toBe('aabde1f7b1b50bbc004a034cacc62ecb290c4ec301063e02ace3c8e98178cdf1')
  })
})

describe('партии кодов (NB-XXXXX-XXXXX)', () => {
  // Сами коды в репозитории не хранятся (только хэши, список у Кати) —
  // поэтому здесь проверяется только целостность набора хэшей.
  // Аудит 12.12: списков теперь два — годовые и месячные
  const src = fs.readFileSync(path.join(__dirname, '../src/lib/promo-codes.js'), 'utf8')
  const grab = (name) => {
    const m = src.match(new RegExp('const ' + name + ' = \\[([\\s\\S]*?)\\n\\]'))
    return m ? [...m[1].matchAll(/'([0-9a-f]{64})'/g)].map((x) => x[1]) : []
  }
  const year = grab('YEAR_CODE_HASHES')
  const month = grab('MONTH_CODE_HASHES')

  test('годовые: 3 старых промо + партия 1 (40 шт) = 43 хэша', () => {
    expect(year).toHaveLength(43)
  })

  test('месячные: партия 2 (20 шт) — месячный тариф теперь исполним', () => {
    expect(month).toHaveLength(20)
  })

  test('все хэши уникальны и пересечений между списками нет', () => {
    expect(new Set(year).size).toBe(year.length)
    expect(new Set(month).size).toBe(month.length)
    expect(year.filter((h) => month.includes(h))).toEqual([])
  })

  test('в исходнике нет открытых названий кодов', () => {
    expect(src).not.toMatch(/KEDR|NUTRI-START|BEAR-GIFT/i)
  })
})

describe('PAY_PAGE_URL — страница оплаты', () => {
  test('https-ссылка на GitHub Pages этого репозитория (docs/pay.html)', () => {
    expect(PAY_PAGE_URL).toMatch(
      /^https:\/\/popovakatua2013-jpg\.github\.io\/nutribear-expo\/pay\.html$/
    )
  })

  test('страница оплаты лежит в репозитории (docs/pay.html)', () => {
    expect(fs.existsSync(path.join(__dirname, '../docs/pay.html'))).toBe(true)
  })
})

describe('структура: промо не попадает в покупные планы', () => {
  test('в PRO_PLANS три покупаемых плана, промокод — не покупка', () => {
    expect(PRO_PLANS.map((p) => p.id)).toEqual(['trial', 'month', 'year'])
  })
})

describe('страховка исходника PremiumCard', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/components/more/PremiumCard.jsx'), 'utf8')

  test('демо-активация и режимы demo/release убраны', () => {
    expect(src).not.toContain('getPaymentsMode')
    expect(src).not.toContain('Демо-режим оплаты')
    expect(src).not.toContain('активировать без оплаты')
  })

  test('месяц/год — выбор тарифа, оформление через страницу оплаты, триал сразу', () => {
    // Правка Кати 26.11 («при оформлении премиума не дает переключать
    // тариф»): тап по плану выбирает его, «Оформить» открывает страницу
    // оплаты с выбранным тарифом (#plan=month|year)
    expect(src).toContain('Linking.openURL(`${PAY_PAGE_URL}#plan=${selPlan}`)')
    expect(src).toContain("setSelPlan(id)")
    expect(src).toContain("activate('trial')")
    expect(src).toContain("activate('promo')")
  })

  test('поле кода активации и его доступность для скринридера есть', () => {
    expect(src).toContain('Ввод кода активации Premium')
    expect(src).toContain('Активировать код')
    expect(src).toContain('placeholder="Код активации"')
  })

  test('в подписи под планами указан порядок: выбор тарифа → оплата → код на почту', () => {
    expect(src).toContain('страницу оплаты')
    expect(src).toContain('код активации придёт на почту')
  })
})
