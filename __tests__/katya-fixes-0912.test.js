

const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const src = (p) => fs.readFileSync(path.join(root, p), 'utf8')

const GUARD_FILES = [
  'src/components/food/AddFoodModal.jsx',
  'src/components/food/AddHub.jsx',
  'src/components/food/UserFoodForm.jsx',
  'src/components/home/WaterModal.jsx',
  'src/components/food/RenameMealModal.jsx',
  'src/components/food/RecipesModal.jsx',
  'src/components/bmi/WeightCard.jsx',
  'app/(tabs)/index.jsx',
  'src/components/home/DailySummary.jsx',
  'src/components/home/HistoryModal.jsx',
  'src/components/activity/WheelTimeModal.jsx',
  'src/components/planner/AiMenuModal.jsx',
  'src/components/planner/MealPlanScreen.jsx',
  'src/components/planner/GramsModal.jsx',
  'src/components/planner/AddDishModal.jsx',
  'src/components/home/MealPlanCard.jsx',
]

describe('клавиатура не закрывает поля ввода (аудит Кати 09.12)', () => {
  test.each(GUARD_FILES)('%s → useKeyboardGuard подключён', (file) => {
    const code = src(file)
    expect(code).toContain("from '@/lib/useKeyboardGuard'")

    expect(code).toContain('useKeyboardGuard()')
    expect(code).toMatch(/onLayout=\{kb\.onLayout\}/)
  })

  test('в окнах-обёртках не осталось behavior="height" на Android', () => {

    const wrappers = [
      'src/components/food/AddFoodModal.jsx',
      'src/components/food/AddHub.jsx',
      'src/components/food/UserFoodForm.jsx',
      'src/components/home/WaterModal.jsx',
      'src/components/food/RenameMealModal.jsx',
      'src/components/food/RecipesModal.jsx',
      'src/components/home/MealPlanCard.jsx',
    ]
    for (const file of wrappers) {
      expect(src(file)).not.toMatch(/behavior=\{Platform\.OS === 'ios' \? 'padding' : 'height'\}/)
    }
  })

  test('эталонный паттерн не сломан: AddFoodModal — ручной отступ из guard', () => {
    const code = src('src/components/food/AddFoodModal.jsx')
    expect(code).toContain('const sheetPad = useSheetPad(kb.padBottom)')
    expect(code).toContain("behavior={Platform.OS === 'ios' ? 'padding' : undefined}")
    expect(code).toContain('style={{ paddingBottom: sheetPad }}')
  })

  test('шторки со StyleSheet-стилями тоже поднимаются (GramsModal как образец)', () => {
    const code = src('src/components/planner/GramsModal.jsx')
    expect(code).toMatch(/kb\.padBottom > 0 && \{ paddingBottom: kb\.padBottom \+ 12 \}/)
  })

  test('AddDishModal и HistoryModal считают отступ клавиатуры через useSheetPad', () => {
    for (const file of [
      'src/components/planner/AddDishModal.jsx',
      'src/components/home/HistoryModal.jsx',
    ]) {
      expect(src(file)).toContain('useSheetPad(kb.padBottom)')
    }
  })
})

describe('«веду дневник 9 день, а пишет два дня» — окно всегда явное', () => {
  test('карточка «Разбор недели» (PlanScreen): неделя + возраст дневника', () => {
    const code = src('src/components/planner/PlanScreen.jsx')
    expect(code).toContain('Записи еды на этой неделе: ')
    expect(code).toContain('дневник ведётся ${diaryAge}-й день')

    expect(code).toContain('diaryAgeDays')
    expect(code).toContain('useHistoryStore')
  })

  test('окно «Разбор недели» (WeekReviewModal): та же формулировка', () => {
    const code = src('src/components/planner/WeekReviewModal.jsx')
    expect(code).toContain('Записи еды на этой неделе: ')
    expect(code).toContain('дневник ведётся ${diaryAge}-й день')
    expect(code).toContain('diaryAgeDays')
  })

  test('офлайн-разбор и промпт ИИ (week-review.js) говорят «этой недели»', () => {
    const code = src('src/lib/week-review.js')
    expect(code).toContain('Еду записывали ${stats.loggedDays} из 7 дней этой недели')
    expect(code).toContain('Дней с записями еды на этой неделе (Пн–Вс): ${stats.loggedDays} из 7.')

    expect(code).not.toContain('Дней с записями: ${stats.loggedDays} из 7.')
  })

  test('«Нутриенты» (NutrientsCard): рядом с «N из M дн. с едой» стоит возраст дневника', () => {
    const code = src('src/components/activity/reports/NutrientsCard.jsx')
    expect(code).toContain('дневник ведётся {diaryAge}-й день')
    expect(code).toContain('diaryAgeDays')
    expect(code).toContain('useHistoryStore')
  })

  test('diaryAgeDays: от первой записи до сегодня включительно (9-й день дневника — 9)', () => {
    const { diaryAgeDays } = require('@/lib/data/reports')
    const days = { '2026-12-01': { kcal: 300 } }

    expect(diaryAgeDays(days, new Date(2026, 11, 9))).toBe(9)

    expect(diaryAgeDays({ junk: { kcal: 1 }, '2026-12-01': { kcal: 300 } }, new Date(2026, 11, 9))).toBe(9)

    expect(diaryAgeDays({}, new Date(2026, 11, 9))).toBe(1)
    expect(diaryAgeDays(null, new Date(2026, 11, 9))).toBe(1)
  })

  test('weekFoodStats считает дни недели, а возраст дневника — отдельная функция', () => {

    const { weekFoodStats } = require('@/lib/week-review')
    const stats = weekFoodStats(
      [
        { day: '2026-12-07', kcal: 1500 },
        { day: '2026-12-08', kcal: 1600 },
        { day: '2026-12-01', kcal: 1700 },
      ],
      ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'],
    )

    expect(stats.loggedDays).toBe(2)
  })
})

describe('календарь дисциплины: «пропущен» отличим от «вёлся без целей»', () => {
  const calendar = src('src/components/activity/reports/DisciplineCalendar.jsx')

  test('пропущенный день — серый кружок, вёлся без целей — прочерк, выполнен — галочка', () => {

    expect(calendar).toContain('borderRadius: 5,')
    expect(calendar).toContain('withAlpha(themeColors.sub, 0.45)')
    expect(calendar).toContain("backgroundColor: 'rgba(255,255,255,0.92)'")
    expect(calendar).toContain('<Check size={13} color="#FFFFFF" strokeWidth={3.2} />')

    expect(calendar).toContain('if (!c.logged) {')
    expect(calendar).toContain('const pct = Math.max(0, Math.min(1, c.pct || 0))')
  })

  test('легенда удалена («удали все подсказки», 09.12) — состояния в a11y-подписях', () => {
    expect(calendar).not.toContain('прочерк — записи были без целей')
    expect(calendar).not.toContain('крестик — день пропущен; рамка — сегодня')

    expect(calendar).toContain('выполнено ${Math.round(pct * 100)}% целей')
    expect(calendar).toContain('день пропущен')
  })

  test('данные клеток не изменились: logged/done из одной формулы с чипом', () => {
    const { disciplineCells, dayGoalsMet } = require('@/lib/data/reports')
    const goals = { steps: 6000, waterMl: 1500, kcal: 2000, burnKcal: 0 }
    const rows = [
      { key: '2026-12-07', steps: 6308, kcal: 1455, waterMl: 0, burned: 0, sleepMin: 0 },
      { key: '2026-12-08', steps: 0, kcal: 0, waterMl: 0, burned: 0, sleepMin: 0 },
    ]
    const cells = disciplineCells(rows, '2026-12-08', goals)
    expect(cells[0]).toMatchObject({ key: '2026-12-07', logged: true, done: false })
    expect(cells[1]).toMatchObject({ key: '2026-12-08', logged: false, done: false, today: true })

    expect(dayGoalsMet(rows[0], goals)).toBe(false)
    expect(dayGoalsMet({ ...rows[0], waterMl: 1500 }, goals)).toBe(true)
  })
})
