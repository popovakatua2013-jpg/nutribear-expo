// Красная рыба во всех приготовлениях — запрос Кати 07.12: «добавь в
// базу форель, лосось — в масле, жареную, тушеную, запечённую и т.д».
// На её скрине «Форель 65 гр» в разборе блюда показывала жёлтую пометку
// «нет в базе»: рыбы не было ни в словаре блюд (LOCAL_DISHES), ни в
// словаре составов (INGREDIENTS), ни в базе продуктов (foods.js).
// Нативные модули подменяются как в food-ai-forms.test.js — тестируется
// только разбор текста, без сети.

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

import { estimateFromDescription, estimateByName, recognizeVoiceText, findLocalDish } from '@/lib/food-ai'
import { FOODS } from '@/lib/data/foods'
import fs from 'fs'
import path from 'path'

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('рыба: словарь блюд находит все приготовления', () => {
  const cases = [
    ['форель', 'Форель отварная'], // голая рыба → отварная, как треска/минтай
    ['форель 65 грамм', 'Форель отварная'],
    ['жареная форель 200 грамм', 'Форель жареная в масле'],
    ['форель в масле', 'Форель жареная в масле'],
    ['форель жареная в масле 150 граммов', 'Форель жареная в масле'],
    ['форель тушеная', 'Форель тушёная'],
    ['форель запечённая', 'Форель запечённая'],
    ['форель в духовке', 'Форель запечённая'],
    ['форель слабосоленая', 'Форель слабосолёная'],
    ['лосось', 'Лосось запечённый'], // старое поведение: голый лосось → запечённый
    ['лосось на пару', 'Лосось отварной'],
    ['лосось в масле', 'Лосось жареный в масле'],
    ['сёмга жареная', 'Лосось жареный в масле'],
    ['сёмга слабосоленая', 'Лосось слабосолёный'],
    ['сёмга запечённая', 'Лосось запечённый'],
  ]
  for (const [query, expected] of cases) {
    test(`«${query}» → ${expected}`, () => {
      const d = findLocalDish(query)
      expect(d).not.toBeNull()
      expect(d.n).toBe(expected)
    })
  }

  test('старые разрешения не сломались (специфичность ≠ длина названия)', () => {
    expect(findLocalDish('тарелка борща со свининой').n).toBe('Борщ со свининой')
    expect(findLocalDish('борщ').n).toBe('Борщ')
    expect(findLocalDish('овсяная каша').n).toBe('Овсянка на воде')
    expect(findLocalDish('овсяная каша на молоке').n).toBe('Овсянка на молоке')
    expect(findLocalDish('треска').n).toBe('Треска отварная')
    expect(findLocalDish('гречка').n).toBe('Гречка отварная')
  })

  test('голосовая фраза «форель 65 граммов» разбирается локально, без ИИ', async () => {
    // recognizeVoiceText: если локальный разбор сработал — сеть не трогается
    const r = await recognizeVoiceText('Форель 65 граммов')
    expect(r.items[0].name).toBe('Форель отварная')
    expect(r.items[0].source).toBe('base')
    expect(r.grams).toBe(65)
  })
})

describe('рыба: словарь составов считает «форель 65 гр, молоко 115 гр»', () => {
  // Кейс со скрина Кати 07.12: форель выпадала с пометкой «нет в базе»,
  // считалось только молоко (115 г ≈ 60 ккал)
  const est = estimateFromDescription('форель 65 гр, молоко 115 гр')

  test('форель распознана и вошла в счёт (missed пуст)', () => {
    expect(est).not.toBeNull()
    expect(est.missed).toEqual([])
    expect(est.items.map((i) => i.name)).toEqual(['Форель', 'Молоко'])
    expect(est.items.map((i) => i.grams)).toEqual([65, 115])
  })

  test('КБЖУ на 100 г сходится с ручным расчётом', () => {
    // (141×65 + 52×115) / 180 × 100 = 84.14… → 84 ккал
    expect(est.kcal100).toBe(84)
    // Белки: (19.2×65 + 2.8×115) / 180 × 100 = 8.71… → 8.7
    expect(est.p).toBe(8.7)
    expect(est.weight).toBe(180)
  })

  test('лосось и «красная рыба» в составах тоже считаются', () => {
    const e2 = estimateFromDescription('лосось 200 грамм')
    expect(e2.missed).toEqual([])
    expect(e2.items[0].name).toBe('Лосось')
    expect(e2.kcal100).toBe(208)
    const e3 = estimateFromDescription('красная рыба 150 грамм')
    expect(e3.missed).toEqual([])
    expect(e3.items[0].name).toBe('Лосось')
  })
})

describe('рыба: база продуктов foods.js', () => {
  const byId = Object.fromEntries(FOODS.map((f) => [f.id, f]))

  test('форель и лосось есть в приготовлениях «и т.д»', () => {
    for (const id of [
      'trout-raw', 'trout-boiled', 'trout-fried', 'trout-stewed', 'trout-salted',
      'salmon-raw', 'salmon-boiled', 'salmon-fried', 'salmon-stewed',
    ]) {
      expect(byId[id]).toBeDefined()
      expect(byId[id].kcal).toBeGreaterThan(0)
      expect(byId[id].p).toBeGreaterThan(0)
    }
  })

  test('алиасы: «сёмга» находит лосось, «в масле» — жареный', () => {
    // Поиск продуктов идёт по основам названия и алиасов (findLocalFood)
    const alOf = (id) => byId[id].al || []
    // «Лосось слабосолёный» и «Форель запечённая» — старые позиции foods-xl,
    // им алиасы добавлены, чтобы «сёмга слабосолёная»/«форель в духовке» находили их
    expect(alOf('xl-salted-salmon')).toContain('сёмга слабосолёная')
    expect(alOf('xl-trout-baked')).toContain('форель в духовке')
    expect(alOf('salmon-fried')).toContain('лосось в масле')
    expect(alOf('trout-fried')).toContain('форель в масле')
  })

  test('«Форель 65 гр» уже не требует ИИ: имя из базы без брендовых слов', () => {
    // estimateByName: встроенная база блюд раньше базы брендов —
    // приготовленная форель оценивается бесплатно с source: 'base'
    const names = FOODS.map((f) => f.name)
    expect(names).toContain('Форель отварная')
    expect(names).toContain('Форель жареная в масле')
    expect(names).toContain('Форель запечённая') // foods-xl, алиас «форель в духовке»
  })

  test('КБЖУ рыбы реалистичны: сырьё дешевле жареного в масле', () => {
    expect(byId['trout-raw'].kcal).toBeLessThan(byId['trout-fried'].kcal)
    // «Форель запечённая» — foods-xl (174): запекание дороже варки (131)
    expect(byId['trout-boiled'].kcal).toBeLessThan(byId['xl-trout-baked'].kcal)
    expect(byId['salmon-raw'].kcal).toBeLessThan(byId['salmon-fried'].kcal)
    // «Лосось слабосолёный» — foods-xl (188): соленье ниже жарки (255)
    expect(byId['xl-salted-salmon'].kcal).toBeLessThan(byId['salmon-fried'].kcal)
  })
})

describe('рыба: оценка блюда по названию без ИИ', () => {
  test('«запечённая форель» и «жареный лосось» оцениваются локально', async () => {
    const a = await estimateByName('запечённая форель')
    expect(a.source).toBe('base')
    expect(a.kcal100).toBe(185)
    const b = await estimateByName('жареный лосось')
    expect(b.source).toBe('base')
    expect(b.kcal100).toBe(255)
  })
})
