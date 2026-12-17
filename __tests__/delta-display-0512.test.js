

jest.requireActual('./helpers/react-native-stub')
jest.requireActual('./helpers/async-storage-stub')

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')
const { deltaDisplay, MIN_DELTA_DAYS } = require('@/lib/data/reports')

describe('deltaDisplay: проценты только до сотни, дальше — словами', () => {
  test('рост ×4,6 — «в 4,6 раза больше», а не «+358%» (кейс со скрина)', () => {

    const d = deltaDisplay(69.3, 15.13, 6)
    expect(d.kind).toBe('times')
    expect(d.text).toBe('в 4,6 раза больше')
    expect(d.pct).toBe(358)
  })

  test('рост в 14 раз — «в 14 раз больше» без дробей (клетчатка со скрина)', () => {
    const d = deltaDisplay(10.8, 0.77, 6)
    expect(d.kind).toBe('times')
    expect(d.text).toBe('в 14 раз больше')
  })

  test('умеренный рост — обычный процент со знаком «+»', () => {
    const d = deltaDisplay(130, 100, 6)
    expect(d.kind).toBe('percent')
    expect(d.text).toBe('+30%')
    expect(d.pct).toBe(30)
  })

  test('граница: рост ровно +100% — ещё процент, +101% — уже «в N раза»', () => {
    expect(deltaDisplay(200, 100, 6).kind).toBe('percent')
    expect(deltaDisplay(200, 100, 6).text).toBe('+100%')
    expect(deltaDisplay(201, 100, 6).kind).toBe('times')
  })

  test('падение — процент со знаком «−» (падение всегда ≤ 100%)', () => {
    const d = deltaDisplay(70, 100, 6)
    expect(d.kind).toBe('percent')
    expect(d.text).toBe('−30%')
    expect(d.pct).toBe(-30)
  })

  test('без изменений — «0%» без знака', () => {
    const d = deltaDisplay(100, 100, 6)
    expect(d.kind).toBe('percent')
    expect(d.text).toBe('0%')
    expect(d.pct).toBe(0)
  })

  test('в прошлом периоде нет данных — сравнения нет вовсе', () => {
    const d = deltaDisplay(500, 0, 0)
    expect(d.kind).toBe('none')
    expect(d.text).toBe('в прошлом периоде нет данных')
    expect(d.pct).toBeNull()
  })

  test('мало данных в прошлом (меньше 3 дней) — сравнения нет', () => {

    const d = deltaDisplay(10.8, 0.77, 1)
    expect(d.kind).toBe('none')
    expect(d.text).toBe('мало данных для сравнения')
    expect(d.pct).toBeNull()
    expect(MIN_DELTA_DAYS).toBe(3)
  })

  test('prevDays не передан — гейт по дням не применяется (чипы шеринг-карточки)', () => {
    const d = deltaDisplay(300, 100, null)
    expect(d.kind).toBe('times')
    expect(d.text).toBe('в 3 раза больше')
  })
})

describe('плитки «Нутриентов»: недобор за период + честная Δ', () => {
  const src = read('src/components/activity/reports/NutrientsCard.jsx')

  test('статус плитки показывает недобор/перебор ЗА ПЕРИОД', () => {
    expect(src).toMatch(/не хватает \$\{Math\.round\(left\)\} г\/день · \$\{per\} г за период/)
    expect(src).toMatch(/сверх нормы · \+\$\{per\} г за период/)

    expect(src).toContain('Math.abs(left) * Math.max(0, recorded)')
  })

  test('Δ сравнивает среднее за день с едой, а не суммы периодов', () => {
    expect(src).toContain(
      'deltaDisplay(cur[s.key] / cur.recorded, prev[s.key] / prev.recorded, prevDays[s.key])'
    )
  })

  test('прошлый период без записей — Δ нет вовсе', () => {
    expect(src).toMatch(/if \(prev\.recorded <= 0\) return null/)
  })

  test('строка статуса может занять две строки (ряд выравнивается)', () => {
    expect(src).toMatch(/numberOfLines=\{2\}\s*\n\s*adjustsFontSizeToFit/)
  })
})

describe('окно «Нутриент · подробнее»: недобор/перебор за период', () => {
  const src = read('src/components/food/NutrientInfoModal.jsx')

  test('есть строка «Не хватает за период» / «Перебор за период»', () => {
    expect(src).toContain("'Не хватает за период'")
    expect(src).toContain("'Перебор за период'")

    expect(src).toContain('Math.abs(goal - amount) * Math.max(0, period.recorded)')
  })
})

describe('карточки «Отчётов», окно истории и шеринг — то же правило Δ', () => {
  const cards = read('src/components/activity/reports/ReportCards.jsx')
  const modal = read('src/components/activity/reports/MetricHistoryModal.jsx')
  const share = read('src/components/activity/reports/WeeklyShareCard.jsx')

  test('карточки «Отчётов» — deltaDisplay с гейтом базы прошлого периода', () => {
    expect(cards).toMatch(
      /deltaDisplay\(avg, prevAvg, prevDaysWith\)/
    )

    expect(cards).not.toContain('Math.abs(pct)')

    expect(cards).not.toMatch(/function prevLabel\(/)
  })

  test('окно истории показателя — deltaDisplay вместо сырого changePct', () => {
    expect(modal).toMatch(/deltaDisplay\(avg, prevAvg, prevDaysWith\)/)
    expect(modal).not.toMatch(/changePct\(avg, prevAvg\)/)
  })

  test('шеринг-карточка — чипы «в N раза больше» вместо «+358%»', () => {
    expect(share).toMatch(/deltaDisplay\(totals\?\.\[m\.key\] \|\| 0, prev\?\.\[m\.key\] \|\| 0\)/)
    expect(share).not.toContain("${pct > 0 ? '+' : ''}${pct}%")
  })
})
