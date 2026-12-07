// Правки по просьбе Кати 08.12 (скрины 20:36–20:49):
//   1) дисциплина — СТРОГИЙ зачёт: «выполнено X/Y · Z%» (математика —
//      в reports.test.js, здесь — клетки календаря и аудит карточки);
//   2) из сводки дня убран «Опыт» («зачем тут опыт?»);
//   3) замеры: дельта целиком одним цветом («цифры на минус горит
//      половину серым»), у веса — то же;
//   4) «Добавить рецепт» — блок крупнее;
//   5) тренировка записана → пинок «пора тренироваться» снимается сразу;
//   6) история тренировок всегда свёрнута + «повторить» у каждой записи;
//   7) блок напоминаний — понятные формулировки («не поняла этот блок»);
//   8) аудит подсчёта калорий: штуки голосом = штуки кнопками
//      (pieces.js), «плитка» = 100 г, сахар ложками одинаков голосом и
//      кнопками, нулевые ккал не превращаются в 1, «только калории»
//      не ломаются при правке, нулевая калорийность показывается честно.

// RN-стабы должны встать до импортов стора
jest.requireActual('./helpers/react-native-stub')
jest.requireActual('./helpers/async-storage-stub')
// food-ai тянет expo-модули — мокаем, как в coffee-spoons-0712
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

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')
const { disciplineCells } = require('@/lib/data/reports')
const { spoonsFor } = require('@/lib/data/spoons')
const { localParsePhrase, expandSpoons, estimateItemKcal } = require('@/lib/food-ai')
const { readdRow } = require('@/lib/data/readd')
const { rescaleEntry } = require('@/lib/data/diary')

describe('дисциплина: строгий зачёт в клетках календаря', () => {
  const GOALS = { kcal: 2000, waterMl: 2000, steps: 7000, burnKcal: 300 }
  const rows = [
    { key: '2026-12-01', steps: 8000, kcal: 1800, waterMl: 2200, burned: 350, sleepMin: 0 }, // выполнен
    { key: '2026-12-02', steps: 3000, kcal: 0, waterMl: 500, burned: 0, sleepMin: 0 }, // записи без целей
    { key: '2026-12-03', steps: 0, kcal: 0, waterMl: 0, burned: 0, sleepMin: 0 }, // пропущен
  ]

  test('клетка различает done (выполнен) и logged (вёлся)', () => {
    const cells = disciplineCells(rows, '2026-12-03', GOALS)
    expect(cells.map((c) => c.done)).toEqual([true, false, false])
    expect(cells.map((c) => c.logged)).toEqual([true, true, false])
  })

  test('без целей done повторяет logged (любой день с записями зачётен)', () => {
    const cells = disciplineCells(rows, '2026-12-03', {})
    expect(cells.map((c) => c.done)).toEqual([true, true, false])
    // goals вообще не переданы — то же
    expect(disciplineCells(rows, '2026-12-03').map((c) => c.done)).toEqual([true, true, false])
  })

  test('карточка и календарь передают цели в одну формулу', () => {
    const card = read('src/components/activity/reports/DisciplineCard.jsx')
    expect(card).toContain('выполнено ${done}/${days} · ${pct}%')
    expect(card).toContain('const pct = days > 0 ? Math.round((done / days) * 100) : 0')
    expect(card).toContain('<DisciplineCalendar rows={rows} goals={goals} onPickDay={setDayKey} />')
  })
})

describe('сводка дня: строка «Опыт» убрана', () => {
  const modal = read('src/components/home/DayDetailsModal.jsx')

  test('строки «Опыт» больше нет (просьба: «зачем тут опыт?»)', () => {
    expect(modal).not.toContain('label="Опыт"')
    expect(modal).not.toContain('⭐')
    // Остальные строки на месте
    expect(modal).toContain('label="Вес"')
    expect(modal).toContain('label="Сон"')
    expect(modal).toContain('label="Шаги"')
    expect(modal).toContain('label="Вода"')
  })
})

describe('замеры и вес: дельта целиком одним цветом', () => {
  const meas = read('src/components/bmi/MeasurementsCard.jsx')
  const weight = read('src/components/bmi/WeightCard.jsx')

  test('deltaTone больше не смотрит на slimGood — минус хорош для ЛЮБОГО замера', () => {
    expect(meas).toContain('function deltaTone(d, themeColors)')
    expect(meas).not.toContain('slimGood')
    expect(meas).toContain('return d < 0 ? themeColors.good : themeColors.bad')
  })

  test('стрелки и текст «Изменение» красятся одним тоном (не серым текстом + цветной точкой)', () => {
    // Стрелки — toneColor (раньше при нейтральном тоне красились bad)
    expect(weight).toContain('<TrendingDown size={14} color={toneColor} />')
    expect(weight).toContain('<TrendingUp size={14} color={toneColor} />')
    // Текст пилюли «Изменение: …» — цветной, а не text-bear-sub
    expect(weight).not.toContain('text-bear-sub">\n                {`Изменение:')
    expect(weight.match(/style=\{\{ color: toneColor \}\}\s*\n\s*>\s*\n\s*\{`Изменение/)).not.toBeNull()
  })
})

describe('«Добавить рецепт» — блок крупнее', () => {
  const plan = read('src/components/planner/PlanScreen.jsx')

  test('плитка 44, паддинг 16, название 16.5 (было 36/12/13.5)', () => {
    expect(plan).toContain('width: 44,')
    expect(plan).toContain('height: 44,')
    expect(plan.match(/recipeInner: \{[\s\S]*?padding: 16/)).not.toBeNull()
    expect(plan).toContain('fontSize: 16.5')
    expect(plan).toContain('fontSize: 12.5')
    expect(plan).toContain('<ChefHat size={22} color={P.accentText} />')
  })
})

describe('тренировки: история свёрнута по умолчанию + «повторить» у каждой', () => {
  const ex = read('src/components/activity/ExerciseSection.jsx')

  test('histOpen — локальное состояние, false по умолчанию (не useUiPrefsStore)', () => {
    expect(ex).toContain('const [histOpen, setHistOpen] = useState(false)')
    expect(ex).not.toContain("expanded['workouts-history']")
    expect(ex).not.toContain("from '@/store/useUiPrefsStore'")
  })

  test('repeatOne копирует одну запись в сегодня, значок у каждой строки', () => {
    expect(ex).toContain('function repeatOne(e)')
    expect(ex.match(/repeatOne\(e\)/g).length).toBeGreaterThanOrEqual(3) // определение + 2 вызова
    expect(ex).toContain('accessibilityLabel={`Повторить ${e.name} — записать снова в сегодня`}')
    // Значок есть и у записей сегодня, и в истории прошлых дней
    expect(ex.match(/<RotateCcw size=\{14\} color=\{themeColors.link\} \/>/g).length).toBe(2)
  })
})

describe('напоминание о тренировке снимается при записи тренировки', () => {
  const rem = read('src/lib/reminders.js')

  test('агент подписан на стор тренировок и перепланирует пинок', () => {
    expect(rem).toContain('function rescheduleWorkoutPoke()')
    expect(rem).toContain('function queueRescheduleWorkout()')
    expect(rem).toContain('useExerciseStore.subscribe((s, prev)')
    expect(rem).toContain("cancelScheduledNotificationAsync('workout-daily')")
    // отписка и таймер прибираются
    expect(rem).toContain('exUnsub()')
    expect(rem).toContain('if (workoutTimer)')
  })
})

describe('блок напоминаний: понятные формулировки', () => {
  const notif = read('src/components/more/NotificationsSection.jsx')

  test('строка переименована, статус «всё хорошо» вместо «ок»', () => {
    expect(notif).toContain('title="Приходят ли напоминания"')
    expect(notif).toContain("ok: 'всё хорошо'")
    expect(notif).toContain("late: 'могут опаздывать'")
    expect(notif).toContain("chip === 'всё хорошо'")
  })

  test('объяснение блока и человеческие тексты чеков', () => {
    expect(notif).toContain('Этот блок показывает, не глушит ли телефон напоминания')
    expect(notif).toContain('Уведомления разрешены — приложение может присылать напоминания')
    expect(notif).toContain('Точные будильники выключены — телефон может задерживать напоминания')
    expect(notif).toContain('Разрешить точные будильники')
    expect(notif).toContain('Разрешить работу в фоне')
    expect(notif).toContain('Проверка: пуш через 4 секунды')
    // Старые технические формулировки убраны
    expect(notif).not.toContain('Пуш через 4 секунды — проверить')
    expect(notif).not.toContain('Не ограничивать в фоне')
    expect(notif).not.toContain('напоминания могут приходить с задержкой или не приходить вовсе')
  })
})

describe('аудит калорий: ложки и штуки — одинаковые везде', () => {
  test('сахар кнопками «ч.л./ст.л.» — те же 5/15 г, что в голосе', () => {
    const sp = spoonsFor({ id: 'sugar', name: 'Сахар-песок' })
    expect(sp).toEqual({ tsp: 5, tbsp: 15 })
    const spName = spoonsFor({ name: 'сахар тростниковый' })
    expect(spName).toEqual({ tsp: 5, tbsp: 15 })
  })

  test('expandSpoons не менялся: ч.л. = 5 г, ст.л. = 15 г', () => {
    expect(expandSpoons('сахар 3 ч.л.')).toContain('15 грамм')
    expect(expandSpoons('сахар 1 ст.л.')).toContain('15 грамм')
  })

  test('«яблоко 2 штуки» голосом = 300 г — как кнопки «шт» в базе (150 г/шт)', () => {
    const res = localParsePhrase('яблоко 2 штуки')
    expect(res.items.length).toBeGreaterThanOrEqual(1)
    const apple = res.items.find((i) => /яблок/i.test(i.name))
    expect(apple.grams).toBe(300)
  })

  test('«шоколад 2 плитки» = 200 г (плитка ≈ 100 г, а не долька 5 г)', () => {
    const res = localParsePhrase('шоколад 2 плитки')
    expect(res.items.length).toBeGreaterThanOrEqual(1)
    expect(res.items[0].grams).toBe(200)
  })

  test('регресс кофе (вопрос Кати 08.12): «3 ч.л. сахара, 100 мл молока» считаются по-прежнему', () => {
    const res = localParsePhrase('3 ч.л. сахара, 100 мл молока 3.2%')
    const names = res.items.map((i) => i.name)
    expect(names).toEqual(['Сахар-песок', 'Молоко 3.2%'])
    const kcal = res.items.reduce((s, i) => s + Math.round(((i.kcal100 || 0) * (i.grams || 0)) / 100), 0)
    expect(kcal).toBe(119) // 15 г сахара (60) + 100 мл молока (59)
  })
})

describe('аудит калорий: нулевые ккал и правка записей', () => {
  test('readdRow: ноль не превращается в 1 ккал (повтор воды/колы-ноль)', () => {
    const added = []
    readdRow((mealId, entry) => added.push(entry), 'snack', {
      id: 'r1', name: 'Вода', emoji: '💧', grams: 500, kcal: 0, p: 0, f: 0, c: 0,
    })
    expect(added[0].kcal).toBe(0)
  })

  test('rescaleEntry: нулевая калорийность остаётся нулевой', () => {
    const entry = { id: 'e1', grams: 100, kcal: 0, p: 0, f: 0, c: 0 }
    const next = rescaleEntry(entry, 'e1', 200)
    expect(next.kcal).toBe(0)
    expect(next.grams).toBe(200)
  })

  test('estimateItemKcal: без веса — типовая порция 100 г (как у «Добавить всё»)', () => {
    expect(estimateItemKcal({ kcal100: 88 })).toBe(88)
    expect(estimateItemKcal({ kcal100: 88, grams: 250 })).toBe(220)
  })

  test('EditEntryModal: запись «только калории» (grams: 0) не становится «1 г»', () => {
    const edit = read('src/components/food/EditEntryModal.jsx')
    expect(edit).toContain('grams: entry.grams > 0 ? gramsN : 0,')
    // ккал разрешён от нуля (нулевые позиции при правке не всплывают в 1)
    expect(edit).toContain('parseNum(kcal, entry.kcal, 0, 9999)')
  })

  test('EditAiFoodModal: минимум ккал — 0, история «только калорий» не подставляется', () => {
    const edit = read('src/components/food/EditAiFoodModal.jsx')
    expect(edit).toContain('parseNum(kcal, item.kcal100 ?? 100, 0, 2000)')
    expect(edit).toContain('const previewKcal = Math.round((kcalN * portionG) / 100)')
    expect(edit).toContain('const g = Number(hit.grams) > 0 ? Number(hit.grams) : null')
  })

  test('FoodList: нулевая калорийность показывается честно «0 ккал / 100 г»', () => {
    const list = read('src/components/food/FoodList.jsx')
    expect(list).toContain('0 ккал / 100 г')
  })
})
