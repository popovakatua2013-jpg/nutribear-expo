// Календарь дисциплины (просьба Кати 07.12: «в дисциплине не хватает
// сводки календаря — как в стандартных приложениях: день успешный
// заполняется, если нет — что день пропущен»).
// Часть 1 — математика cells/cols/букв дней недели (Node-тест reports.js).
// Часть 2 — статический аудит компонента (как reports-layout-audit.test.js):
// клетки на каждый день, цвета темы, квадратные клетки без хрупких
// aspect-классов, заливка по проценту целей, подключение в карточку
// «Дисциплина». Легенда удалена 09.12 («удали все подсказки»)

// RN-стабы должны встать до импортов стора (dayKeyOf живёт рядом с ним)
jest.requireActual('./helpers/react-native-stub')
jest.requireActual('./helpers/async-storage-stub')

const { disciplineCells, calendarCols, weekdayLetterRu, discipline } = require('@/lib/data/reports')
const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('календарь дисциплины: клетки дней', () => {
  // rows как их строит history(): каждый день периода, последний — сегодня
  const rows = [
    { key: '2026-11-30', steps: 0, kcal: 0, waterMl: 0, burned: 0, sleepMin: 0 }, // пропущен
    { key: '2026-12-01', steps: 6000, kcal: 0, waterMl: 0, burned: 0, sleepMin: 0 }, // только шаги — день велся
    { key: '2026-12-02', steps: 0, kcal: 1420, waterMl: 0, burned: 0, sleepMin: 0 }, // только еда
    { key: '2026-12-03', steps: 0, kcal: 0, waterMl: 500, burned: 0, sleepMin: 0 }, // только вода
    { key: '2026-12-04', steps: 0, kcal: 0, waterMl: 0, burned: 120, sleepMin: 0 }, // тренировка
    { key: '2026-12-05', steps: 0, kcal: 0, waterMl: 0, burned: 0, sleepMin: 480 }, // сон
    { key: '2026-12-06', steps: 0, kcal: 0, waterMl: 0, burned: 0, sleepMin: 0 }, // пропущен
  ]

  test('клетка на каждый день периода, порядок сохранён', () => {
    const cells = disciplineCells(rows, '2026-12-06')
    expect(cells.length).toBe(7)
    expect(cells.map((c) => c.key)).toEqual(rows.map((r) => r.key))
    // Число дня — из ключа «ГГГГ-ММ-ДД»
    expect(cells[0].d).toBe(30)
    expect(cells[1].d).toBe(1)
    expect(cells[6].d).toBe(6)
  })

  test('день велся = есть ЛЮБАЯ запись (те же правила, что у «дней с записями»)', () => {
    const cells = disciplineCells(rows, '2026-12-06')
    expect(cells.map((c) => c.logged)).toEqual([false, true, true, true, true, true, false])
    // Согласовано со счётчиком дисциплины: записанных дней 5 из 7
    const { recorded, days } = discipline(rows, {})
    expect(recorded).toBe(5)
    expect(days).toBe(7)
    expect(cells.filter((c) => c.logged).length).toBe(recorded)
  })

  test('рамка «сегодня» — только у клетки с ключом todayKey', () => {
    const cells = disciplineCells(rows, '2026-12-06')
    expect(cells.filter((c) => c.today).map((c) => c.key)).toEqual(['2026-12-06'])
    // todayKey не из набора — рамок нет вовсе
    expect(disciplineCells(rows, '2026-12-31').every((c) => !c.today)).toBe(true)
    // пустой todayKey — тоже (безопасный дефолт)
    expect(disciplineCells(rows).every((c) => !c.today)).toBe(true)
  })

  test('пустые строки и null — безопасно', () => {
    expect(disciplineCells(null, '')).toEqual([])
    expect(disciplineCells([], '')).toEqual([])
    expect(disciplineCells([{}], '').length).toBe(1)
  })
})

describe('календарь дисциплины: разметка и подписи', () => {
  test('клеток в ряду: 7 дней — 7, 30 — 6, 90 — 10 (влезает на 361dp)', () => {
    expect(calendarCols(7)).toBe(7)
    expect(calendarCols(5)).toBe(7)
    expect(calendarCols(30)).toBe(6)
    expect(calendarCols(90)).toBe(10)
    expect(calendarCols(0)).toBe(7)
  })

  test('буквы дней недели из ключа: 2026-12-07 — понедельник', () => {
    expect(weekdayLetterRu('2026-12-07')).toBe('Пн')
    expect(weekdayLetterRu('2026-12-06')).toBe('Вс')
    expect(weekdayLetterRu('2026-12-05')).toBe('Сб')
    expect(weekdayLetterRu('мусор')).toBe('')
    expect(weekdayLetterRu(undefined)).toBe('')
  })
})

describe('календарь дисциплины: аудит компонента', () => {
  const calendar = read('src/components/activity/reports/DisciplineCalendar.jsx')
  const card = read('src/components/activity/reports/DisciplineCard.jsx')

  test('календарь подключён в карточку «Дисциплина» под полосой (с целями для строгого зачёта)', () => {
    expect(card).toContain("import { DisciplineCalendar } from './DisciplineCalendar'")
    // Тап по клетке — сводка дня (предложение Кати 07.12): карточка
    // передаёт в календарь обработчик onPickDay; цели — для строгого
    // зачёта (одна формула с чипом «выполнено X/Y · Z%», 08.12)
    expect(card).toContain('<DisciplineCalendar rows={rows} goals={goals} onPickDay={setDayKey} />')
  })

  test('тап по клетке открывает сводку дня (DayDetailsModal)', () => {
    // Календарь — клетки-кнопки с колбэком дня; цели — пропс для done
    expect(calendar).toContain('export function DisciplineCalendar({ rows, goals, onPickDay })')
    expect(calendar).toContain('disciplineCells(rows, rows?.[rows.length - 1]?.key || \'\', goals)')
    expect(calendar).toContain('onPress={onPickDay ? () => onPickDay(c.key) : undefined}')
    expect(calendar).toContain('— открыть сводку дня')
    // Карточка держит окно сводки на тех же данных, что окно истории:
    // история/цели/веса — из сторов, а не свои копии
    expect(card).toContain("import { DayDetailsModal } from '../../home/DayDetailsModal'")
    expect(card).toContain('open={Boolean(dayKey)}')
    expect(card).toContain('history={savedDays}')
    expect(card).toContain('weights={weights}')
  })

  test('заполненный день — акцент темы, пропущенный — нейтральный серый', () => {
    // Заливка клетки-с-записями — accent/accentBright темы
    expect(calendar).toContain('themeColors.accentBright')
    expect(calendar.match(/themeColors\.accent\b/)).not.toBeNull()
    // Пропущенный — нейтральный серый (16.12: красный bad-фон с крестиком
    // читался как «ошибка», теперь спокойный «ещё не было записей»)
    expect(calendar).toContain('withAlpha(themeColors.sub, 0.10)')
    expect(calendar).toContain('withAlpha(themeColors.sub, c.today ? 0.55 : 0.22)')
  })

  test('отметки по строгому зачёту: галочка — выполнен, прочерк — вёлся без целей, крестик — пропущен (09.12)', () => {
    // Выполненный день — маленькая БЕЛАЯ галочка (иконка Check)
    expect(calendar).toContain("from 'lucide-react-native'")
    expect(calendar).toContain('<Check size={13} color="#FFFFFF" strokeWidth={3.2} />')
    // Вёлся без целей — БЕЛЫЙ прочерк (полоска), а не цветной текст
    expect(calendar).toContain("backgroundColor: 'rgba(255,255,255,0.92)'")
    // Пропущенный день — НЕЙТРАЛЬНЫЙ серый кружок (16.12): крестик
    // читался как «ошибка»; кружок мягко говорит «записей не было»
    expect(calendar).toContain('withAlpha(themeColors.sub, 0.45)')
    // Три ветки отрисовки: пропущен (ранний выход), вёлся с pct 0 —
    // прочерк, выполнен (pct ≥ 1) — галочка
    expect(calendar).toContain('if (!c.logged) {')
    expect(calendar).toContain('fillDone ? (')
    expect(calendar).toContain('pct <= 0 ? (')
    // Подложка вёдшегося дня — бледный акцент, пустого — нейтральный серый
    expect(calendar).toContain('withAlpha(themeColors.accent, 0.14)')
    expect(calendar).toContain('withAlpha(themeColors.sub, 0.10)')
    // Старые отметки «число дня» и «×» убраны
    expect(calendar).not.toContain("c.logged ? c.d : '×'")
    expect(calendar.match(/c\.logged \? c\.d/)).toBeNull()
  })

  test('клетки квадратные через aspectRatio: 1 (без хрупких aspect-классов)', () => {
    expect(calendar).toContain('aspectRatio: 1')
    expect(calendar.match(/aspect-/)).toBeNull()
    // Ряд — flex-строка равных клеток (flex-1 в ряду, а не фиксированная ширина)
    expect(calendar).toContain('min-w-0 flex-1 items-center justify-center')
  })

  test('буквы недели — только у однострочного периода (7 дней)', () => {
    expect(calendar).toContain('cells.length <= 7')
    expect(calendar).toContain('weekdayLetterRu(c.key)')
  })

  test('заливка клетки по проценту целей (уточнение Кати 09.12: 50% — полквадрата)', () => {
    // Заливка — абсолютный слой снизу на pct*100% высоты, цвет темы
    expect(calendar).toContain("position: 'absolute'")
    expect(calendar).toContain('bottom: 0,')
    expect(calendar).toContain("height: `${pct * 100}%`")
    // Цвет заливки — акцент темы (сегодня — ярчайший)
    expect(calendar).toContain('const fillColor = c.today ? themeColors.accentBright : themeColors.accent')
    // Заливка не вылезает за скругление клетки
    expect(calendar).toContain("overflow: 'hidden'")
    // Клетка сама гасит pct за пределы 0…1 (данные из disciplineCells уже
    // в коридоре, но заливка не должна доверять extern)
    expect(calendar).toContain('Math.min(1, c.pct || 0)')
  })

  test('легенда удалена («удали все подсказки», 09.12), состояния — в a11y-подписях клеток', () => {
    // Текстовой легенды под календарём больше нет
    expect(calendar).not.toContain('Галочка — день выполнен (цели достигнуты)')
    // Но подписи доступности объясняют каждое состояние — включая процент
    expect(calendar).toContain('день выполнен')
    expect(calendar).toContain('записи есть, цели не выполнены')
    expect(calendar).toContain('день пропущен')
    expect(calendar).toContain('выполнено ${Math.round(pct * 100)}% целей')
    expect(calendar).toContain('Тап по клетке — сводка дня') // в a11y-подписи
    expect(calendar).toContain("accessibilityLabel={`${c.d} числа:")
    expect(calendar).toContain('accessibilityLabel="Календарь дисциплины"')
  })

  test('правила дня — те же, что у счётчика «дней с записями» (одна формула)', () => {
    // В components не должно быть своей копии критерия «день велся»:
    // клетка берёт logged из disciplineCells (reports.js)
    const ownRule = calendar.match(/r\.steps\s*\|\|/)
    expect(ownRule).toBeNull()
  })
})
