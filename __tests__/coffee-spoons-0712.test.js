// Вопрос Кати 08.12 про кофе с молоком и сахаром: «почему 3 ч.л. сахара
// и 100 мл молока — одна калорийность, а кофе с такими же пропорциями —
// в несколько раз больше, ведь вода и само кофе почти не имеют
// калорийности». Причины найдены и исправлены все три:
//   1) «ч.л.» не понимались — сахар молча исчезал из записи;
//   2) «молоко 3.2%» считалось 2.5% (52 вместо 59 ккал/100 мл) — блюдо
//      «Молоко 2.5%» с алиасом «молоко» перебивало базу продуктов,
//      где цифра жирности выбирает позицию;
//   3) составное блюдо «Кофе с молоком и сахаром» (в 200 мл уже есть
//      молоко и сахар) + отдельно перечисленные молоко/сахар считались
//      ДВАЖДЫ — 52 ккал превращались в 152+ («в несколько раз больше»).
// Было (скрин-модель): «3 ч.л. сахара, 100 мл молока 3.2%» → 52 ккал,
// та же фраза с «кофе с молоком и сахаром» → 152 ккал. Стало: 119 и 123.

jest.mock('expo-file-system', () => ({
  File: class File {
    constructor() {}
  },
  Paths: { document: '/tmp', cache: '/tmp' },
}))
jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: {},
  SaveFormat: {},
}))

import { localParsePhrase, expandSpoons, estimateFromDescription } from '@/lib/food-ai'

// Сумма ккал распознанной фразы (вес из grams или дефолтной порции)
function kcalOf(res) {
  return (res?.items || []).reduce((s, it) => {
    const g = Number(it.grams ?? it.defaultGrams ?? 0)
    const k = Number(it.kcal100 ?? 0)
    return s + (k * g) / 100
  }, 0)
}
function names(res) {
  return (res?.items || []).map((it) => it.name)
}
function weights(res) {
  return (res?.items || []).map((it) => it.grams ?? it.defaultGrams ?? null)
}

describe('ложки → граммы: expandSpoons', () => {
  test('ч.л. = 5 г, ст.л. = 15 г, «ложка» = столовая', () => {
    expect(expandSpoons('сахар 3 ч.л.')).toContain('15 грамм')
    expect(expandSpoons('сахар 2 ст.л.')).toContain('30 грамм')
    expect(expandSpoons('мёд 1 ложка')).toContain('15 грамм')
    expect(expandSpoons('2 чайные ложки сахара')).toContain('10 грамм')
    expect(expandSpoons('масло 1,5 ст.л.')).toContain('23 грамм') // 1.5×15 ≈ 22.5 → 23
  })

  test('в голосовой разбор ложки уходят маркером «лг» — привязка вперёд', () => {
    expect(expandSpoons('кофе 3 ч.л. сахара', 'лг')).toContain('15 лг')
  })
})

describe('сахар больше не исчезает из фразы', () => {
  test('«сахар 15 грамм» → Сахар-песок 15 г (≈60 ккал)', () => {
    const res = localParsePhrase('сахар 15 грамм')
    expect(names(res)).toEqual(['Сахар-песок'])
    expect(weights(res)).toEqual([15])
    expect(Math.round(kcalOf(res))).toBe(60)
  })

  test('«3 ч.л. сахара» → 15 г (раньше сахар молча терялся)', () => {
    const res = localParsePhrase('3 ч.л. сахара')
    expect(names(res)).toEqual(['Сахар-песок'])
    expect(weights(res)).toEqual([15])
  })

  test('«2 ст.л. сахара» → 30 г', () => {
    const res = localParsePhrase('2 ст.л. сахара')
    expect(weights(res)).toEqual([30])
  })
})

describe('жирность молока/кефира: цифра выбирает позицию базы', () => {
  test('«молоко 3.2%» → «Молоко 3.2%» 59 ккал/100 (раньше 2.5% и 52)', () => {
    const res = localParsePhrase('молоко 100 мл 3.2%')
    expect(names(res)).toEqual(['Молоко 3.2%'])
    expect(weights(res)).toEqual([100])
    expect(Math.round(kcalOf(res))).toBe(59)
  })

  test('«молоко 2,5» остаётся «Молоко 2.5%» (регресс старого теста)', () => {
    const res = localParsePhrase('молоко 2,5')
    expect(names(res)).toEqual(['Молоко 2.5%'])
    expect(res.items[0].grams).toBeUndefined()
  })

  test('«кефир 2.5%» → «Кефир 2,5%» 53 ккал (раньше «Кефир 1%» 40 перебивал)', () => {
    const res = localParsePhrase('кефир 2.5%')
    expect(names(res)).toEqual(['Кефир 2,5%'])
  })
})

describe('составное блюдо + его ингредиенты отдельно: без двойного счёта', () => {
  test('«кофе с молоком и сахаром» сам по себе — блюдо целиком (100 ккал)', () => {
    const res = localParsePhrase('кофе с молоком и сахаром')
    expect(names(res)).toEqual(['Кофе с молоком и сахаром'])
    expect(weights(res)).toEqual([200])
    expect(Math.round(kcalOf(res))).toBe(100)
  })

  test('…и с явным объёмом «250 мл» — блюдо целиком (125 ккал), без развала на сахар', () => {
    const res = localParsePhrase('кофе с молоком и сахаром 250 мл')
    expect(names(res)).toEqual(['Кофе с молоком и сахаром'])
    expect(weights(res)).toEqual([250])
  })

  test('«кофе с молоком и сахаром, 3 ч.л. сахара, 100 мл молока 3.2%» → кофе без сахара + сахар + молоко = 123 ккал', () => {
    const res = localParsePhrase('кофе с молоком и сахаром, 3 ч.л. сахара, 100 мл молока 3.2%')
    expect(names(res)).toEqual(['Кофе без сахара', 'Сахар-песок', 'Молоко 3.2%'])
    expect(weights(res)).toEqual([200, 15, 100])
    // кофе ≈ 4 + сахар 15 г ≈ 60 + молоко 100 мл ≈ 59 — как у Кати вручную
    expect(Math.round(kcalOf(res))).toBe(123)
  })

  test('«кофе, сахар 15 грамм, молоко 100 мл 3.2%» — то же без составного блюда (123)', () => {
    const res = localParsePhrase('кофе, сахар 15 грамм, молоко 100 мл 3.2%')
    expect(names(res)).toEqual(['Кофе без сахара', 'Сахар-песок', 'Молоко 3.2%'])
    expect(Math.round(kcalOf(res))).toBe(123)
  })

  test('сплошная диктовка без запятых: «кофе 3 ч.л. сахара 100 мл молока» — ложки сахару, мл молоку', () => {
    const res = localParsePhrase('кофе 3 ч.л. сахара 100 мл молока')
    expect(names(res)).toEqual(['Кофе без сахара', 'Сахар-песок', 'Молоко 2.5%'])
    expect(weights(res)).toEqual([200, 15, 100])
  })

  test('«чай с сахаром, 1 ст.л. сахара» → чай без сахара + сахар', () => {
    const res = localParsePhrase('чай с сахаром, 1 ст.л. сахара')
    expect(names(res)).toEqual(['Чай без сахара', 'Сахар-песок'])
    expect(weights(res)).toEqual([200, 15])
  })
})

describe('ложки в КБЖУ по составу рецепта', () => {
  test('«сахар 3 ч.л., молоко 100 мл» → сахар 15 г (60 ккал) + молоко 100 г', () => {
    const est = estimateFromDescription('сахар 3 ч.л., молоко 100 мл 3.2%')
    expect(est.items.map((i) => [i.name, i.grams])).toEqual([
      ['Сахар', 15],
      ['Молоко', 100],
    ])
    const sugar = est.items[0]
    expect(Math.round(sugar.kcal)).toBe(60)
  })
})
