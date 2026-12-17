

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

import fs from 'fs'
import path from 'path'
import { estimateFromDescription } from '@/lib/food-ai'
import { toRecipeTotals } from '@/lib/data/recipe-est'
import { FOODS } from '@/lib/data/foods'

describe('каша на молоке — скрин Кати 06.12 «Большое расхождение»', () => {
  const DESC = 'овсяные хлопья 35 г, молоко 3.2% 185 г, вода 160 г, сахар 6 г'

  test('овсяные хлопья распознаются и попадают в счёт (не в missed)', () => {
    const est = estimateFromDescription(DESC)
    expect(est.missed).toEqual([])
    expect(est.items.map((i) => i.name)).toEqual([
      'Овсяные хлопья',
      'Молоко 3.2%',
      'Вода',
      'Сахар',
    ])
  })

  test('вес и ккал совпадают с внешним калькулятором (386 г, ~261 ккал)', () => {
    const est = estimateFromDescription(DESC)
    expect(est.weight).toBe(386)

    expect(est.items).toEqual([
      { name: 'Овсяные хлопья', grams: 35, kcal: 128 },
      { name: 'Молоко 3.2%', grams: 185, kcal: 109 },
      { name: 'Вода', grams: 160, kcal: 0 },
      { name: 'Сахар', grams: 6, kcal: 24 },
    ])

    expect(est.kcal100).toBe(68)

    expect(toRecipeTotals(est)).toEqual({ weight: 386, kcal: 262, p: 10, f: 8, c: 39 })
  })

  test('молоко с жирностью: «3.2%» → 59 ккал, голое «молоко» → 52 (2.5%) как раньше', () => {
    const withFat = estimateFromDescription('молоко 3.2% 185 г')
    expect(withFat.items).toEqual([{ name: 'Молоко 3.2%', grams: 185, kcal: 109 }])
    const plain = estimateFromDescription('молоко 300 г')
    expect(plain.items).toEqual([{ name: 'Молоко', grams: 300, kcal: 156 }])

    const comma = estimateFromDescription('молоко 3,2% 185 г')
    expect(comma.items).toEqual([{ name: 'Молоко 3.2%', grams: 185, kcal: 109 }])
  })

  test('число без единицы у знакомого продукта не ломает разбор («сметана 20% 100 г»)', () => {
    const est = estimateFromDescription('сметана 20% 100 г')
    expect(est.items).toEqual([{ name: 'Сметана', grams: 100, kcal: 200 }])
    expect(est.missed).toEqual([])
  })

  test('готовая овсянка («овсянка 250 г») не стала сухими хлопьями', () => {
    const est = estimateFromDescription('овсянка 250 г')

    expect(est.items).toEqual([{ name: 'Овсянка на воде', grams: 250, kcal: 220 }])
  })

  test('«геркулес 40 г» — сухие хлопья 366 ккал/100 г', () => {
    const est = estimateFromDescription('геркулес 40 г')
    expect(est.items).toEqual([{ name: 'Овсяные хлопья', grams: 40, kcal: 146 }])
  })

  test('в базе продуктов появилась позиция «Овсяные хлопья» (поиск/дневник)', () => {
    const oat = FOODS.find((f) => f.name === 'Овсяные хлопья')
    expect(oat).toBeTruthy()
    expect(oat.kcal).toBe(366)
    expect(oat.p).toBe(11.9)
    expect(oat.f).toBe(7.2)
    expect(oat.c).toBe(69.3)
  })
})

describe('разбор недели — скролл и закреплённая кнопка (скрин Кати 06.12)', () => {
  const SRC = fs.readFileSync(
    path.join(__dirname, '..', 'src', 'components', 'planner', 'WeekReviewModal.jsx'),
    'utf8'
  )

  test('кнопка действия вынесена из ScrollView — видна при любом объёме текста', () => {
    const scrollStart = SRC.indexOf('<ScrollView')
    const scrollEnd = SRC.indexOf('</ScrollView>')
    const btn = SRC.indexOf('{pro && (', scrollEnd)
    expect(scrollStart).toBeGreaterThan(-1)
    expect(scrollEnd).toBeGreaterThan(scrollStart)

    expect(btn).toBeGreaterThan(scrollEnd)

    expect(SRC.slice(scrollStart, scrollEnd)).not.toContain('styles.runBtn')
  })

  test('высота шторки — в пикселях, не в процентах (Android игнорирует % в Modal)', () => {
    expect(SRC).toContain('Math.round(winH * 0.86)')
    expect(SRC).not.toContain("maxHeight: '86%'")
    expect(SRC).toContain('useWindowDimensions')
  })

  test('скролл помечен nestedScrollEnabled (Android)', () => {
    const scrollBlock = SRC.slice(SRC.indexOf('<ScrollView'), SRC.indexOf('>', SRC.indexOf('<ScrollView')))
    expect(scrollBlock).toContain('nestedScrollEnabled')
  })
})
