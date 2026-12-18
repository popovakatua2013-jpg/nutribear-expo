


const fs = require('fs')
const path = require('path')

const { DAY_TYPES } = require('@/lib/data/dayContext')

const readSrc = (rel) =>
  fs.readFileSync(path.join(__dirname, '..', 'src', rel), 'utf8')

describe('цикл — цвета только из активной темы, без жёсткого розового', () => {
  test('у типа «Менструация» нет фиксированного цвета — чип красится токенами темы', () => {
    expect(DAY_TYPES.cycle.label).toBe('Менструация')
    expect(DAY_TYPES.cycle.emoji).toBe('🌙')
    expect(DAY_TYPES.cycle.color).toBeUndefined()
  })

  test('CycleCard не содержит жёстких розовых хексов', () => {
    const src = readSrc(path.join('components', 'more', 'CycleCard.jsx'))
    expect(src).not.toMatch(/F472B6/i)
    expect(src).not.toMatch(/F9A8D4/i)
    expect(src).not.toMatch(/bg-\[#F472B6\]/)
  })

  test('чип «Менструация» в DailySummary — на акцентах активной темы', () => {
    const src = readSrc(path.join('components', 'home', 'DailySummary.jsx'))
    expect(src).not.toMatch(/DAY_TYPES\.cycle\.color/)
    expect(src).not.toMatch(/F472B6|F9A8D4/i)
    expect(src).toMatch(/themeColors\.accentBorder/)
    expect(src).toMatch(/themeColors\.accentFaint2/)
  })

  test('молочная база полная: у кефира, сметаны и творога есть вся линейка жирности', () => {
    const { FOODS } = require('../src/lib/data/foods')
    const names = new Set(FOODS.map((f) => f.name))

    expect(names.has('Кефир 1%')).toBe(true)
    expect(names.has('Кефир 0%')).toBe(true)
    expect(names.has('Кефир 2,5%')).toBe(true)
    expect(names.has('Кефир 3,2%')).toBe(true)

    expect(names.has('Сметана 10%')).toBe(true)
    expect(names.has('Сметана 15%')).toBe(true)
    expect(names.has('Сметана 20%')).toBe(true)
    expect(names.has('Сметана 25%')).toBe(true)
    expect(names.has('Сметана 30%')).toBe(true)

    expect(names.has('Творог 2%')).toBe(true)
    expect(names.has('Творог 5%')).toBe(true)
    expect(names.has('Творог 9%')).toBe(true)
    expect(names.has('Творог обезжиренный')).toBe(true)
  })
})
