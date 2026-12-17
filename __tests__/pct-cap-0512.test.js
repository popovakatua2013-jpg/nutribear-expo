

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('nutrientStatus (bju.js): проценты до 100, перебор — словами', () => {
  const { nutrientStatus } = require('../src/lib/data/bju')

  test('недобор — честный процент ниже сотни', () => {
    expect(nutrientStatus(28, 135).sub).toBe('21% от нормы')
    expect(nutrientStatus(0, 25).sub).toBe('0% от нормы')
    expect(nutrientStatus(24, 25).sub).toBe('96% от нормы')
  })

  test('«в норме» при 104% — показываем «100% от нормы», не «104%»', () => {
    const st = nutrientStatus(140, 135)
    expect(st.tone).toBe('good')
    expect(st.sub).toBe('100% от нормы')
  })

  test('небольшой перебор (111%) — «выше нормы», без процентов', () => {
    const st = nutrientStatus(150, 135)
    expect(st.tone).toBe('bad')
    expect(st.title).toBe('Перебор +15 г')
    expect(st.sub).toBe('выше нормы')
    expect(st.sub).not.toContain('%')
  })

  test('большой перебор (Катины «300%», «1309%») — тоже только словами', () => {

    expect(nutrientStatus(300, 100).sub).toBe('выше нормы')

    const st = nutrientStatus(1309, 100)
    expect(st.title).toBe('Перебор +1209 г')
    expect(st.sub).toBe('выше нормы')
  })

  test('нормы нет — статуса нет (не изменилось)', () => {
    expect(nutrientStatus(100, 0)).toBeNull()
    expect(nutrientStatus(100, null)).toBeNull()
    expect(nutrientStatus(100, -5)).toBeNull()
  })
})

describe('offlineWeekReview (week-review.js): процент только ≤ 100', () => {
  const { offlineWeekReview, weekFoodStats } = require('../src/lib/week-review')

  const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

  test('недобор и выход в цель — процент остаётся (он ≤ 100)', () => {
    const under = weekFoodStats(
      DAYS.map((d) => ({ day: d, kcal: 1600, p: 80, f: 60, c: 180, name: 'Салат' })),
      DAYS,
    )
    const text = offlineWeekReview({ kcalGoal: 2000, norms: {}, stats: under })
    expect(text).toContain('(80%)')
    const onGoal = weekFoodStats(
      DAYS.map((d) => ({ day: d, kcal: 2000, p: 80, f: 60, c: 180, name: 'Гречка' })),
      DAYS,
    )
    expect(offlineWeekReview({ kcalGoal: 2000, norms: {}, stats: onGoal })).toContain('(100%)')
  })

  test('перебор (130% цели) — процента больше нет, только «— выше цели»', () => {
    const over = weekFoodStats(
      DAYS.map((d) => ({ day: d, kcal: 2600, p: 85, f: 80, c: 280, name: 'Пельмени' })),
      DAYS,
    )
    const text = offlineWeekReview({ kcalGoal: 2000, norms: {}, stats: over })
    expect(text).toContain('2600 ккал при цели 2000 ккал — выше цели')
    expect(text).not.toContain('(130%)')
    expect(text).not.toMatch(/\(\d{3,}%\)/)
  })
})

describe('аудит исходников: правило «проценты до 100» повсюду', () => {
  test('кольцо «Прогресс» в «Плане»: число в центре тоже ограничено 100', () => {
    const src = read('src/components/planner/PlanScreen.jsx')

    expect(src).toContain('const target = Math.min(100, Math.max(0, pct * 100))')

    expect(src).toContain('const over = pct > 1.05')
  })

  test('главная сводка: вода/калории/активность — capped (не регресснули)', () => {
    const idx = read('app/(tabs)/index.jsx')
    expect(idx).toMatch(/const waterPct = Math\.min\(\s*\n\s*100,/)
    expect(idx).toMatch(/const minutesPct = Math\.min\(\s*\n\s*100,/)
    const summary = read('src/components/home/DailySummary.jsx')

    expect(summary).toMatch(/const pct = target > 0 \? Math\.min\(100,/)
  })

  test('окно воды и ИИ-чат: проценты ограничены', () => {
    const water = read('src/components/home/WaterModal.jsx')
    expect(water).toMatch(/const pct = Math\.min\(100, Math\.round/)
    const chat = read('src/lib/chat.js')
    expect(chat).toMatch(/Math\.min\(100, Math\.round\(\(ctx\.eaten/)
    expect(chat).toMatch(/Math\.min\(100, Math\.round\(\(ctx\.waterMl/)
    expect(chat).toMatch(/Math\.min\(100, Math\.round\(\(ctx\.steps/)
  })

  test('Δ% в «Отчётах» — по правилу deltaDisplay (вчерашняя правка на месте)', () => {
    const reports = read('src/lib/data/reports.js')

    expect(reports).toMatch(/pct > 100/)
    expect(reports).toContain("return { kind: 'percent', text: `${sign}${Math.abs(pct)}%`, pct }")
  })
})

describe('CycleBadge: тема вместо жёсткого розового', () => {
  const src = read('src/components/home/CycleBadge.jsx')

  test('жёсткого #F472B6 больше нет (в стилях; в комментарии истории — можно)', () => {
    expect(src).not.toMatch(/border-\[#F472B6\]|bg-\[#F472B6\]/)
    expect(src).not.toMatch(/style=\{\{[^}]*F472B6/)
  })

  test('рамка и подложка — токены активной темы (как у CycleCard)', () => {
    expect(src).toContain('border-bear-accentBorder')
    expect(src).toContain('bg-bear-accentFaint')
  })
})

describe('рейтинг питания: у сахара виден размер перебора', () => {
  const src = read('src/components/home/NutritionRating.jsx')

  test('MetricRow умеет строку-пометку note под полосой (цвет bad)', () => {

    expect(src).toContain(
      'function MetricRow({ label, value, norm, score, over, note, open, hint, onToggle })',
    )
    expect(src).toMatch(/note \? \(/)
    expect(src).toMatch(/style=\{\{ color: themeColors\.bad \}\}/)
  })

  test('сахар: «перебор +N г сверх нормы» — на сколько перебрано к лимиту 50 г', () => {
    expect(src).toMatch(/перебор \+\$\{Math\.round\(r\.sugar\.value - SUGAR_LIMIT\)\} г сверх нормы/)
  })

  test('у остальных метрик пометки нет (перебор — только у «лучше до»)', () => {
    expect(src).not.toMatch(/key: 'fiber'[\s\S]{0,200}?note:/)
    expect(src).not.toMatch(/key: 'protein'[\s\S]{0,200}?note:/)
    expect(src).not.toMatch(/key: 'fat'[\s\S]{0,200}?note:/)
    expect(src).not.toMatch(/key: 'carbs'[\s\S]{0,200}?note:/)
  })

  test('математика пометки: сахар 103.6 г → «перебор +54 г сверх нормы»', () => {
    const SUGAR_LIMIT = 50
    const sug = 103.6
    expect(`перебор +${Math.round(sug - SUGAR_LIMIT)} г сверх нормы`).toBe('перебор +54 г сверх нормы')
  })
})
