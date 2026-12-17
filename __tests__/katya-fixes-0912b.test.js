

jest.requireActual('./helpers/react-native-stub')
jest.requireActual('./helpers/async-storage-stub')

const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const src = (p) => fs.readFileSync(path.join(root, p), 'utf8')

describe('dayGoalsPct: доля применимых целей дня (заливка клетки)', () => {
  let dayGoalsPct
  beforeAll(() => {
    ;({ dayGoalsPct } = require('@/lib/data/reports'))
  })

  const goals = { steps: 6000, waterMl: 1500, kcal: 2000, burnKcal: 0 }

  test('без записей — 0 (пустой день не «молодец»)', () => {
    expect(dayGoalsPct(null, goals)).toBe(0)
    expect(dayGoalsPct({ key: '2026-12-09', steps: 0, kcal: 0, waterMl: 0, burned: 0, sleepMin: 0 }, goals)).toBe(0)
  })

  test('все цели взяты — 1, половина — 0.5', () => {
    const row = { key: '2026-12-09', steps: 7000, kcal: 1500, waterMl: 1600, burned: 0, sleepMin: 0 }
    expect(dayGoalsPct(row, goals)).toBe(1)

    const g4 = { ...goals, burnKcal: 200 }
    expect(dayGoalsPct(row, g4)).toBe(0.75)

    const g4b = { steps: 6000, waterMl: 1500, kcal: 2000, burnKcal: 200 }
    const half = { key: '2026-12-09', steps: 3000, kcal: 1500, waterMl: 1600, burned: 0, sleepMin: 0 }
    expect(dayGoalsPct(half, g4b)).toBe(0.5)
  })

  test('цель 0 — не применима (в долю не входит)', () => {
    const row = { key: '2026-12-09', steps: 3000, kcal: 0, waterMl: 1600, burned: 0, sleepMin: 0 }

    expect(dayGoalsPct(row, { steps: 0, waterMl: 1500, kcal: 0, burnKcal: 0 })).toBe(1)

    expect(dayGoalsPct(row, {})).toBe(1)
    expect(dayGoalsPct(row, null)).toBe(1)
  })

  test('согласовано со строгим зачётом: pct = 1 ⇔ dayGoalsMet', () => {
    const { dayGoalsMet } = require('@/lib/data/reports')
    const rows = [
      { key: '2026-12-09', steps: 7000, kcal: 1500, waterMl: 1600, burned: 0, sleepMin: 0 },
      { key: '2026-12-08', steps: 3000, kcal: 1500, waterMl: 1600, burned: 0, sleepMin: 0 },
      { key: '2026-12-07', steps: 7000, kcal: 2400, waterMl: 1600, burned: 0, sleepMin: 0 },
    ]
    for (const r of rows) {
      expect(dayGoalsPct(r, goals) >= 1).toBe(dayGoalsMet(r, goals))
    }
  })
})

describe('disciplineCells: клетка несёт pct для заливки', () => {
  const { disciplineCells } = require('@/lib/data/reports')
  const goals = { steps: 6000, waterMl: 1500, kcal: 2000, burnKcal: 0 }

  test('pct считается только для вёдшихся дней, пустой день — 0', () => {
    const rows = [
      { key: '2026-12-08', steps: 7000, kcal: 1500, waterMl: 1600, burned: 0, sleepMin: 0 },
      { key: '2026-12-09', steps: 0, kcal: 0, waterMl: 0, burned: 0, sleepMin: 0 },
    ]
    const cells = disciplineCells(rows, '2026-12-09', goals)
    expect(cells[0]).toMatchObject({ logged: true, done: true, pct: 1 })
    expect(cells[1]).toMatchObject({ logged: false, done: false, pct: 0 })
  })

  test('вёлся без целей — pct < 1, half day — 0.5 (полквадрата)', () => {
    const rows = [
      { key: '2026-12-07', steps: 3000, kcal: 1500, waterMl: 1600, burned: 0, sleepMin: 0 },
      { key: '2026-12-06', steps: 0, kcal: 0, waterMl: 500, burned: 0, sleepMin: 0 },
    ]
    const cells = disciplineCells(rows, '', goals)
    expect(cells[0].pct).toBeCloseTo(2 / 3)
    expect(cells[1].pct).toBe(0)
    expect(cells[1].logged).toBe(true)
  })
})

describe('интервальное питание: таймер останавливается по истечении времени', () => {
  let store
  beforeAll(() => {
    ;({ useFastingStore: store } = require('@/store/useFastingStore'))
  })

  beforeEach(() => {
    store.setState({ windowStart: 10, windowHours: 8, fastHours: null, startedAt: null, laps: [] })
  })

  test('completeAtGoal до цели — ничего не делает', () => {
    store.setState({ startedAt: Date.now() - 3600000, fastHours: 16 })
    expect(store.getState().completeAtGoal()).toBe(false)
    expect(store.getState().startedAt).not.toBeNull()
    expect(store.getState().laps).toEqual([])
  })

  test('цель достигнута — сеанс сам завершён и записан в историю', () => {
    const from = Date.now() - 16.5 * 3600000
    store.setState({ startedAt: from, fastHours: 16 })
    expect(store.getState().completeAtGoal()).toBe(true)
    const s = store.getState()
    expect(s.startedAt).toBeNull()
    expect(s.fastHours).toBeNull()
    expect(s.laps).toHaveLength(1)
    expect(s.laps[0].from).toBe(from)

    expect(s.laps[0].to).toBeGreaterThanOrEqual(from + 16 * 3600000)
  })

  test('без активного сеанса — false, историю не трогает', () => {
    store.setState({ laps: [{ from: 1, to: 2 }], startedAt: null, fastHours: null })
    expect(store.getState().completeAtGoal()).toBe(false)
    expect(store.getState().laps).toEqual([{ from: 1, to: 2 }])
  })

  test('экран голодания вызывает completeAtGoal на тике и сам снимает сеанс', () => {
    const code = src('src/components/planner/FastingScreen.jsx')
    expect(code).toContain('completeAtGoal()')

    expect(code).not.toContain('Таймер идёт дальше')
    expect(code).toContain('таймер остановлен')
  })

  test('карточка «Плана» тоже доводит сеанс до конца на своём тике', () => {
    const code = src('src/components/planner/PlanScreen.jsx')
    expect(code).toContain('completeAtGoal()')
    expect(code).toMatch(/setInterval[\s\S]{0,200}completeAtGoal/)
  })
})

describe('подсказки удалены («удали все подсказки», 09.12)', () => {
  test('компонент HintBox удалён и нигде не подключён', () => {
    expect(fs.existsSync(path.join(root, 'src/components/ui/HintBox.jsx'))).toBe(false)
    for (const f of ['src/components/planner/FastingScreen.jsx', 'src/components/planner/MealPlanScreen.jsx']) {
      expect(src(f)).not.toContain('HintBox')
      expect(src(f)).not.toContain('HOW_STEPS')
    }
  })

  test('карточка «Дисциплина» — без пояснительного абзаца, календарь на месте', () => {
    const card = src('src/components/activity/reports/DisciplineCard.jsx')
    expect(card).not.toContain('День выполнен, когда цели достигнуты')
    expect(card).not.toContain('Записей за период пока нет')
    expect(card).toContain('<DisciplineCalendar rows={rows} goals={goals} onPickDay={setDayKey} />')

    expect(card).toContain('выполнено ${done}/${days} · ${pct}%')
  })

  test('календарь — без текстовой легенды, но с a11y-процентами', () => {
    const calendar = src('src/components/activity/reports/DisciplineCalendar.jsx')
    expect(calendar).not.toContain('Галочка — день выполнен')
    expect(calendar).toContain('выполнено ${Math.round(pct * 100)}% целей')
  })
})

describe('меню на неделю: кнопка по теме + без пустого пространства', () => {
  const code = src('src/components/planner/MealPlanScreen.jsx')

  test('«Все приёмы пищи» закрашена акцентом темы', () => {

    expect(code).toContain('backgroundColor: P.accent,')
    expect(code).toMatch(/showAllText: \{ fontSize: 13, fontWeight: '700', fontFamily: F\[700\], color: P\.accentInk \}/)

    expect(code).toContain('showAllOn: { backgroundColor: P.accentSoft }')
    expect(code).toContain('showAllTextOn: { color: P.accentText }')

    expect(code).toContain('showAll && styles.showAllOn]')
    expect(code).toContain('showAll && styles.showAllTextOn]')
  })

  test('карточка уплотнена: строки приёмов ниже, плитки меньше, зазоры меньше', () => {
    expect(code).toMatch(/mealRow: \{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 \}/)
    expect(code).toMatch(/mealBlock: \{ marginTop: 5 \}/)
    expect(code).toContain('width: 30,\n    height: 30,')
    expect(code).toMatch(/daysStrip: \{ flexDirection: 'row', gap: 4, marginTop: 8 \}/)
    expect(code).toContain('height: 36,')

    expect(code).toMatch(/headAction: \{[\s\S]*?maxWidth: 32/)
    expect(code).toMatch(/headActions: \{[\s\S]*?gap: 8/)
  })
})

describe('итоги недели: «дней недели с записями» вместо безликого «7 из 7»', () => {
  test('WeeklyShareCard называет окно: недели (7 дней) / периода (30, 90)', () => {
    const code = src('src/components/activity/reports/WeeklyShareCard.jsx')
    expect(code).toContain("дней ${days === 7 ? 'недели' : 'периода'} с записями: ${recorded} из ${days}")

    expect(code).not.toContain('`дней с записями: ${recorded} из ${days}`')

    expect(code).toContain('подряд 🔥')
  })
})
