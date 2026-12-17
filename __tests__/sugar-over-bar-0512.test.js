// Регрессия правки Кати 05.12: «у сахара невидимая линия или что,
// сделать по темам». При сахаре выше нормы (больше 50 г/день) балл
// сахара = 0 → полоса метрики рисовалась шириной 0% — оставался только
// трек-линия, «невидимая линия». Теперь перебор рисуется ПОЛНОЙ полосой
// в семантике bad активной темы (как «перебор» в «Нутриентах» —
// nutrientStatus из lib/data/bju.js), цифра значения тоже bad.
// Статический аудит исходников + математика nutritionRating.

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('сахар выше нормы — полная полоса bad, а не пустая линия', () => {
  const src = read('src/components/home/NutritionRating.jsx')

  test('MetricRow умеет перебор: полная ширина и цвет bad темы', () => {
    // правка 05.12 №2 («исправь недочёты»): у MetricRow ещё и note —
    // пометка «перебор +N г сверх нормы» под строкой; сборка #31: ещё
    // и кликабельность (open/hint/onToggle)
    expect(src).toContain(
      'function MetricRow({ label, value, norm, score, over, note, open, hint, onToggle })',
    )
    // 17.12: полоса ВСЕГДА чуть видна — при score 0 штрих 4% темы
    // («белки 44%, но линия не окрашена»), перебор — по-прежнему 100%
    expect(src).toContain('pct={shown}')
    expect(src).toMatch(/const shown = over \? 100 : score <= 0 \? 4 : Math\.max\(score, 6\)/)
    expect(src).toMatch(/const bar = over\s*\n\s*\? themeColors\.bad/)
  })

  test('значение при переборе — тоже bad (полоса и цифра сигналят вместе)', () => {
    expect(src).toMatch(/const tone = over \? themeColors\.bad :/)
  })

  test('строка «Сахар» передаёт over: значение выше SUGAR_LIMIT', () => {
    // строка сахара многострочная (появился note) — [\s\S] вместо «.*»
    expect(src).toMatch(/key: 'sugar',[\s\S]{0,400}?over: r\.sugar\.value > SUGAR_LIMIT/)
  })

  test('другим метрикам over не достался (перебор — только у «лучше до»)', () => {
    expect(src).not.toMatch(/key: 'fiber'.*over:/)
    expect(src).not.toMatch(/key: 'protein'.*over:/)
    expect(src).not.toMatch(/key: 'fat'.*over:/)
    expect(src).not.toMatch(/key: 'carbs'.*over:/)
    expect(src).not.toMatch(/key: 'fe'.*over:/)
  })
})

describe('математика: почему линия была невидимой и когда она появляется', () => {
  const { nutritionRating, SUGAR_LIMIT } = require('../src/lib/data/nutrition')

  test('сахар 103.6 г (скрин Кати) — балл сахара 0, потолок «Слабо»', () => {
    // День со скрина: 1705 ккал, сахар 103.6 г, клетчатка 8 г
    const r = nutritionRating({
      kcal: 1705, p: 51, f: 47, c: 205, fib: 8, sug: 103.6,
      rows: 3, mk: 3, fe: 5.7, ca: 250, k: 900, mg: 180, vitc: 40, vita: 300,
    })
    expect(r.sugar.value).toBeCloseTo(103.6)
    expect(r.sugar.score).toBe(0) // ширина полосы была 0% — «невидимая линия»
    expect(r.overall).toBeLessThanOrEqual(39) // потолок «Слабо» за сахар > 100 г
  })

  test('сахар 45 г — в пределах «лучше до 50»: полоса остаётся золотой', () => {
    const r = nutritionRating({
      kcal: 1705, p: 60, f: 55, c: 200, fib: 12, sug: 45,
      rows: 2, mk: 2, fe: 8, ca: 500, k: 1500, mg: 250, vitc: 60, vita: 400,
    })
    expect(r.sugar.score).toBeGreaterThanOrEqual(80)
    expect(r.sugar.value > SUGAR_LIMIT).toBe(false) // over=false — золотая, не bad
  })

  test('сахар ровно 50 г — ещё не перебор (строго больше)', () => {
    const r = nutritionRating({
      kcal: 1800, p: 60, f: 55, c: 200, fib: 12, sug: 50,
      rows: 2, mk: 2, fe: 8, ca: 500, k: 1500, mg: 250, vitc: 60, vita: 400,
    })
    expect(r.sugar.value > SUGAR_LIMIT).toBe(false)
    expect(r.overall).toBeGreaterThan(39)
  })
})
