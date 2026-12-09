// Данные раздела «Отчёты»: итоги за период, сравнение с прошлым
// периодом и недельное сравнение показателей.
// Прошлые дни — из дневной истории (useHistoryStore), дни без
// записей считаются нулями — только реальные данные пользователя.
// Склейку «история + живое сегодня» берём из activity.js (dayRow) —
// раньше одна и та же логика была написана здесь второй раз.

import { useHistoryStore, dayKeyOf } from '@/store/useHistoryStore'
import { dayRow } from './activity'

const FIELDS = ['steps', 'kcal', 'waterMl', 'burned', 'xp', 'sleepMin']

function emptyTotals() {
  return { steps: 0, kcal: 0, waterMl: 0, burned: 0, xp: 0, sleepMin: 0 }
}

// Показатель дня `daysAgo` дней назад; для «сегодня» поверх истории
// подмешиваются живые значения из сторов (today)
function dayValue(daysAgo, today) {
  if (daysAgo === 0 && today) return dayRow(new Date(), today)
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return dayRow(d, null)
}

// Итоги за `days` дней со сдвигом `offset` (offset=0 — текущий период
// включая сегодня, offset=days — предыдущий период)
export function periodTotals(days, offset, today) {
  const acc = emptyTotals()
  for (let i = offset; i < offset + days; i++) {
    const row = dayValue(i, today)
    FIELDS.forEach((f) => {
      acc[f] += row[f] || 0
    })
  }
  return acc
}

// Изменение в процентах: (текущий − прошлый) / прошлый
export function changePct(cur, prev) {
  if (!prev) return 0
  return Math.round(((cur - prev) / prev) * 100)
}

// Цвет изменения: зелёный — «хорошо», красный — «плохо», серый — нет
// изменений. invert — когда рост плох (калории). Единая логика для
// карточек отчётов и панели недельного сравнения.
export function deltaTone(pct, invert, muted = '#7c87a8', good = '#4ade80', bad = '#f87171') {
  if (!pct) return muted
  const isGood = invert ? pct < 0 : pct > 0
  // Цвета темы передают вызывающие (правка Кати 25.11: «всё в одном
  // стиле» — в неонах и «хорошо», и «плохо» берутся из темы; дефолты —
  // прежние зелёный/красный «Классики»)
  return isGood ? good : bad
}

// 12450 -> «12,5 л», 14000 -> «14 л»
export function formatLiters(ml) {
  const l = (ml || 0) / 1000
  if (l >= 100) return `${Math.round(l)} л`
  return `${l.toFixed(1).replace('.', ',').replace(',0', '')} л`
}

// ===== Дисциплина, теплокарта, рекорды, нутриенты периода =====

// День «выполнен» — СТРОГИЙ зачёт (просьба Кати 08.12: «сделать строгое
// заполнение — сейчас если есть любая запись, это не правильно. Сделай
// выполнено/не выполнено на сколько процентов»): день выполнен, когда
// достигнуты ВСЕ применимые цели — шаги ≥ цели, вода ≥ цели, калории
// в пределах цели (и записаны), сожжённые ≥ цели. Цель 0 — не применима
// и зачёт не мешает; записей нет — день не выполнен. Калории считаются
// достигнутыми, когда еда записана и не выше цели — пустой день не
// «автоматически молодец», а честно не считается.
export function dayGoalsMet(row, goals, kcalGoal = null) {
  if (!row || !dayHasRecords(row)) return false
  const g = goals || {}
  if (g.steps > 0 && !(row.steps >= g.steps)) return false
  if (g.waterMl > 0 && !(row.waterMl >= g.waterMl)) return false
  if (g.kcal > 0 && !(row.kcal > 0 && row.kcal <= (kcalGoal != null ? kcalGoal : g.kcal))) return false
  if (g.burnKcal > 0 && !(row.burned >= g.burnKcal)) return false
  return true
}

// Доля применимых целей дня, достигнутых — число 0…1 (уточнение Кати
// 09.12: «день выполнен полностью — весь квадрат заполнен цветом по
// теме, выполнено на 50% — квадрат заполнен цветом темы на 50%»):
// клетка календаря дисциплины заливается акцентом ровно на эту долю.
// Цель 0 — не применима и в долю не входит (та же логика, что у
// dayGoalsMet); целей нет вовсе — день с записями зачётен целиком
// (1), как раньше без целей; записей нет — 0. День выполнен строго,
// когда доля = 1 (все применимые цели достигнуты — dayGoalsMet)
export function dayGoalsPct(row, goals, kcalGoal = null) {
  if (!row || !dayHasRecords(row)) return 0
  const g = goals || {}
  const checks = []
  if (g.steps > 0) checks.push(row.steps >= g.steps)
  if (g.waterMl > 0) checks.push(row.waterMl >= g.waterMl)
  if (g.kcal > 0) checks.push(row.kcal > 0 && row.kcal <= (kcalGoal != null ? kcalGoal : g.kcal))
  if (g.burnKcal > 0) checks.push(row.burned >= g.burnKcal)
  if (!checks.length) return 1
  return checks.filter(Boolean).length / checks.length
}

// Дисциплина периода: сколько дней дневник вели (есть любая запись —
// шаги, еда, вода, тренировка, сон) и сколько дней выполнено СТРОГО
// (все применимые цели достигнуты — dayGoalsMet). recorded остаётся
// «заполнено» (для блоков, где важна сама ведённость дневника), done —
// «выполнено»: чип карточки дисциплины и календарь считают его.
// Сожжённые — от цели burnKcal (отзыв Кати: в карточке «Сожжено»
// футер с целью был пуст — цели не считались вовсе)
export function discipline(rows, goals, kcalGoalFor = null) {
  const days = rows.length
  const recorded = rows.filter((r) => r.steps || r.kcal || r.waterMl || r.burned || r.sleepMin).length
  const g = goals || {}
  // Цель калорий ПО ДНЮ: у особого дня (менструация/командировка/
  // праздник) норма выше на прибавку — «Цель: N/7 дн» честно считает
  // по норме каждого дня, а не по базовой (kcalGoalFor даёт ключ дня).
  // Без функции — по базовой цели, как раньше
  const kcalGoalOf = kcalGoalFor ? (r) => kcalGoalFor(r.key) : () => g.kcal
  const met = {
    steps: g.steps > 0 ? rows.filter((r) => r.steps >= g.steps).length : 0,
    waterMl: g.waterMl > 0 ? rows.filter((r) => r.waterMl >= g.waterMl).length : 0,
    kcal: g.kcal > 0 ? rows.filter((r) => r.kcal > 0 && r.kcal <= kcalGoalOf(r)).length : 0,
    burned: g.burnKcal > 0 ? rows.filter((r) => r.burned >= g.burnKcal).length : 0,
  }
  // Строгий зачёт: все применимые цели дня достигнуты (просьба Кати 08.12)
  const done = rows.filter((r) => dayGoalsMet(r, g, kcalGoalOf(r))).length
  return { days, recorded, done, met }
}

// Сколько дней пользователь ведёт дневник: от ПЕРВОЙ записи в истории
// до сегодняшнего дня включительно. Основа «разблокировки» периодов
// (отзыв Кати: «зачем динамика за 90 дней, если он ещё только на 7 дне»):
// 30 дней открываются на 30-й день ведения дневника, 90 — на 90-й.
// Записей нет — считаем первым днём сегодняшний (пользователь в начале пути).
export function diaryAgeDays(savedDays, now = new Date()) {
  const keys = Object.keys(savedDays || {})
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
    .sort()
  const first = keys.length ? new Date(`${keys[0]}T00:00:00`) : now
  if (Number.isNaN(first.getTime())) return 1
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(1, Math.round((today - first) / 86400000) + 1)
}

// Замок периода. Неделя ОТКРЫТА ВСЕГДА (отзыв Кати: на первых 7 днях
// замок на вкладке «7 дней» выглядел как поломка — базовый вид должен
// работать с первого дня), под замком только 30/90 — пока дневник не
// дожил до этих дней. Одна функция на все места: пилюли «Отчётов»,
// окна истории и чипы «Графика веса».
export function periodLocked(days, diaryAge) {
  return days > 7 && days > diaryAge
}

// Уровень дня для теплокарты: met — цель достигнута, mid — не меньше
// половины цели (для калорий — в пределах +15% сверх), low — записи были,
// но совсем мало, over — перебор калорий, none — день без записей.
// Цель не задана (0) — любой ненулевой день считается достигнутым.
export function dayLevel(key, value, goal) {
  if (!value || value <= 0) return 'none'
  if (key === 'kcal') {
    if (!(goal > 0)) return 'met'
    if (value <= goal) return 'met'
    if (value <= goal * 1.15) return 'mid'
    return 'over'
  }
  if (!(goal > 0)) return 'met'
  if (value >= goal) return 'met'
  if (value >= goal / 2) return 'mid'
  return 'low'
}

// ===== Календарь дисциплины (просьба Кати 07.12: «в дисциплине не
// хватает сводки календаря — как в стандартных приложениях: день
// успешный заполняется, нет — что день пропущен») =====

// Клетка календаря из строки дневной истории. logged — день ВЁЛСЯ (есть
// ЛЮБАЯ запись: шаги, еда, вода, тренировка, сон), done — день ВЫПОЛНЕН
// строго (все применимые цели достигнуты — dayGoalsMet; просьба Кати
// 08.12: «сделай выполнено/не выполнено на сколько процентов»). pct —
// доля достигнутых применимых целей 0…1 (dayGoalsPct; уточнение Кати
// 09.12: клетка заливается цветом темы ровно на эту долю — выполнено
// на 50% — половина квадрата). goals можно не передавать — тогда done
// повторяет logged (целей нет — любой день с записями зачётен).
// todayKey — ключ сегодняшнего дня: клетка обводится рамкой, как в
// трекерах привычек.
export function disciplineCells(rows, todayKey = '', goals = null) {
  return (rows || []).map((r) => {
    const logged = Boolean(r.steps || r.kcal || r.waterMl || r.burned || r.sleepMin)
    return {
      key: r.key,
      d: parseInt(String(r.key || '').slice(8, 10), 10) || null,
      logged,
      done: logged && dayGoalsMet(r, goals),
      pct: logged ? dayGoalsPct(r, goals) : 0,
      today: r.key === todayKey,
    }
  })
}

// Клеток в ряду календаря: 7 дней — одна строка (под ней буквы дней
// недели), 30 — по 6 в ряду, 90 — по 10 (клетка ≈30dp — влезает
// на узкий экран 361dp с паддингами карточки)
export function calendarCols(n) {
  if (n <= 7) return 7
  if (n <= 30) return 6
  return 10
}

// Буква дня недели из ключа «ГГГГ-ММ-ДД» — подпись над рядом недели
const WEEKDAY_LETTERS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
export function weekdayLetterRu(key) {
  const d = new Date(`${key}T00:00:00`)
  return Number.isNaN(d.getTime()) ? '' : WEEKDAY_LETTERS[d.getDay()]
}

// Лучший день периода: максимум показателя по дням (0 — записей нет).
// Для «калорий» не показываем: есть больше всех — не достижение.
export function bestDay(rows, key) {
  return (rows || []).reduce((mx, r) => Math.max(mx, r[key] || 0), 0)
}

// Топ дней периода по показателю — для списка «Лучшие дни» в окне
// истории. Пустые дни не участвуют; равные значения сохраняют
// хронологический порядок (сортировка стабильна): раньше — выше.
export function bestDays(rows, key, n = 3) {
  return (rows || [])
    .map((r) => ({ row: r, value: r[key] || 0 }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, n)
}

// Среднее за день по показателю — для карточки «В среднем за день»
// в окне истории. Делится только на дни, где есть САМ показатель
// (отзыв Кати 01.12: «средняя калорийность рассчитывается за 7 дней,
// хотя дневник ведётся только 4-й; с водой и остальными отчётами то же
// самое» — в её истории шаги автосинхронизировались и на дни до начала
// дневника, и «честный ноль» калорий в эти дни топил среднее: 6896 за
// 4 дня делилось на 7 и показывало 985 вместо 1724). Философия — как у
// веса в окне истории: день без показателя в среднее не попадает вовсе,
// график (серый столбик «нет записей») и среднее всегда согласованы.
export function dailyAverage(rows, key) {
  const kept = (rows || []).filter((r) => (r?.[key] || 0) > 0)
  if (!kept.length) return 0
  const sum = kept.reduce((acc, r) => acc + (r[key] || 0), 0)
  return Math.round(sum / kept.length)
}

// Δ% показателя между периодами — только когда есть ЧТО сравнивать:
// в текущем периоде нужна хотя бы одна запись показателя, а в прошлом —
// среднее для сравнения (отзыв Кати 03.12: «почему 100% при пустых
// данных?» — вода за неделю не записывалась ни разу, а карточка
// показывала «−100% к прошлой неделе»: пустой период — не ноль, а
// «данных нет»). Записей нет в любом из периодов — дельты нет.
export function deltaPct(rows, key, prevAvg) {
  const hasCur = (rows || []).some((r) => (r?.[key] || 0) > 0)
  if (!hasCur || !(prevAvg > 0)) return null
  return changePct(dailyAverage(rows, key), prevAvg)
}

// Минимальная база прошлого периода для сравнения: дней с показателем
// должно быть хотя бы MIN_DELTA_DAYS, иначе проценты взлетают (запрос
// Кати 05.12: «почему такие большие %» — клетчатка в старых записях ИИ
// не считалась вовсе, и рост с почти нуля дал «+1309% к прошлому периоду»)
export const MIN_DELTA_DAYS = 3

// Δ к прошлому периоду в читаемом виде (запрос Кати 05.12: «почему такие
// большие %, обычно до 100% максимум» — в плитках «Нутриентов» было
// «358%», «1309% к прошлому периоду»): проценты выше сотни читаются как
// ошибка. Правила:
//  - в прошлом периоде нет данных (prev <= 0) — сравнения нет;
//  - дней с показателем в прошлом периоде мало (prevDays < MIN_DELTA_DAYS)
//    — сравнения тоже нет: база почти нулевая, любой рост на ней даёт
//    сотни процентов;
//  - рост больше +100% — словами: «в 4,6 раза больше» (а не «+358%»);
//  - остальное — процент СО ЗНАКОМ: «+35%» / «−30%» (падение всегда
//    ≤ 100%, там процент читается нормально).
// Возвращает { kind, text, pct }: kind — 'none' | 'percent' | 'times';
// pct — честный процент со знаком (для стрелки и цвета), в 'none' — null.
// prevDays — число дней с показателем в прошлом периоде; null — база
// неизвестна (гейт по дням не применяется, работает только prev > 0).
export function deltaDisplay(cur, prev, prevDays = null) {
  if (!(prev > 0)) return { kind: 'none', text: 'в прошлом периоде нет данных', pct: null }
  if (prevDays != null && prevDays < MIN_DELTA_DAYS) {
    return { kind: 'none', text: 'мало данных для сравнения', pct: null }
  }
  const ratio = cur / prev
  const pct = Math.round((ratio - 1) * 100)
  if (pct > 100) {
    const n = ratio >= 10 ? Math.round(ratio) : Math.round(ratio * 10) / 10
    // «раз»/«раза» по-русски: 2–4 — «раза» (но 11–14 — «раз»),
    // 5–20 — «раз», дробные — «раза» (4,6 раза)
    const whole = Math.floor(n)
    const mod10 = whole % 10
    const mod100 = whole % 100
    const word =
      !Number.isInteger(n) || (mod10 >= 2 && mod10 <= 4 && (mod100 < 11 || mod100 > 14))
        ? 'раза'
        : 'раз'
    return { kind: 'times', text: `в ${String(n).replace('.', ',')} ${word} больше`, pct }
  }
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : ''
  return { kind: 'percent', text: `${sign}${Math.abs(pct)}%`, pct }
}

// Сколько дней периода со сдвигом offset содержит показатель field —
// база для гейта сравнения периодов (см. deltaDisplay). today — живые
// значения «сегодня», как в periodTotals.
export function countDaysWith(days, offset, field, today) {
  let n = 0
  for (let i = offset; i < offset + days; i++) {
    if ((dayValue(i, today)[field] || 0) > 0) n += 1
  }
  return n
}

// Сетка точечной теплокарты «по дням недели» (окно истории): столбцы
// Пн…Вс, строки — недели периода, старшая сверху. Начало дополняется
// пустыми клетками до понедельника, конец — до полной недели.
// День недели берётся из ключа «ГГГГ-ММ-ДД», поэтому функция чистая.
export function weekdayMatrix(rows) {
  const list = rows || []
  if (!list.length) return []
  const pad = (new Date(`${list[0].key}T00:00:00`).getDay() + 6) % 7
  const cells = [...Array.from({ length: pad }, () => null), ...list]
  while (cells.length % 7 !== 0) cells.push(null)
  const grid = []
  for (let i = 0; i < cells.length; i += 7) grid.push(cells.slice(i, i + 7))
  return grid
}

// Подпись сравнения: с каким прошлым периодом сравниваем — общая
// для карточек-итогов и окна истории (раньше жила в ReportCards)
export function prevLabel(days) {
  if (days <= 7) return 'к прошлой неделе'
  if (days === 30) return 'к прошлому месяцу'
  return `к предыдущим ${days} дням`
}

// ===== Окно истории показателя: вес, «ближе к цели», дни недели =====

// Вес по дням: журнал взвешиваний (useProfileStore.weights — новые
// сверху, date — ISO) → карта «ГГГГ-ММ-ДД» → кг. Несколько взвешиваний
// за один день — в карте ПОСЛЕДНЕЕ (первое в массиве — оно новое).
// Переноса на соседние дни нет: где не взвешивалась — там пусто,
// честная история, а не разглаженная линия.
export function weightByDay(weights) {
  const out = {}
  for (const w of weights || []) {
    if (!w || !w.date || !(w.kg > 0)) continue
    const d = new Date(w.date)
    if (Number.isNaN(d.getTime())) continue
    const k = dayKeyOf(d)
    if (!out[k]) out[k] = Math.round(w.kg * 10) / 10
  }
  return out
}

// Дни периода, БЛИЖЕ ВСЕГО к цели по калориям — для блока «Ближе к цели»
// в окне истории: «лучший» день по максимуму калорий — это перебор,
// а вот минимальное отклонение от цели — аккуратный день. Пустые дни
// не участвуют; равное отклонение — раньше по хронологии выше.
export function closestToGoal(rows, key, goal, n = 3) {
  return (rows || [])
    .map((r) => ({ row: r, value: r[key] || 0, dev: Math.abs((r[key] || 0) - goal) }))
    .filter((d) => d.value > 0)
    .sort((a, b) => a.dev - b.dev || (a.row.key < b.row.key ? -1 : 1))
    .slice(0, n)
}

// Среднее по дням недели (Пн…Вс) за период — ряд точек в окне истории
// по макету пользователя: одна строка из семи точек вместо сетки недель.
// Делится только на дни, где есть сам показатель (та же философия,
// что у dailyAverage — отзыв Кати 01.12): простои среднее не топят.
// recorded — был ли у дня недели хотя бы один день с показателем.
export function weekdayAverages(rows, key) {
  const buckets = Array.from({ length: 7 }, () => ({ sum: 0, n: 0 }))
  for (const r of rows || []) {
    if (!((r?.[key] || 0) > 0)) continue
    const wd = (new Date(`${r.key}T00:00:00`).getDay() + 6) % 7
    buckets[wd].sum += r[key] || 0
    buckets[wd].n += 1
  }
  return buckets.map((b) => ({ avg: b.n ? Math.round(b.sum / b.n) : 0, recorded: b.n > 0 }))
}

// День «с записями» — дневник хоть что-то фиксировал (та же честная
// проверка, что у дисциплины и стрика; нулевой показатель дня с
// едой/водой — не «простой», а честный ноль)
export function dayHasRecords(row) {
  return !!(row && (row.steps || row.kcal || row.waterMl || row.burned || row.sleepMin))
}

// Нутриенты по дням из журнала приёмов (useFoodStore.history — у записей
// есть день «ГГГГ-ММ-ДД» и БЖУ с клетчаткой). Старые записи без fib/sug
// считаются нулями — как в «Рейтинге питания».
export function nutrientsByDay(foodHistory) {
  const out = {}
  for (const e of foodHistory || []) {
    if (!e || typeof e.day !== 'string') continue
    const b = out[e.day] || (out[e.day] = { kcal: 0, p: 0, f: 0, c: 0, fib: 0 })
    b.kcal += e.kcal || 0
    b.p += e.p || 0
    b.f += e.f || 0
    b.c += e.c || 0
    b.fib += e.fib || 0
  }
  return out
}

// Итоги нутриентов за `days` дней со сдвигом `offset` (0 — текущий период,
// days — предыдущий). recorded — только дни, где еда действительно была:
// среднее делится на них, простои среднее не топят.
export function nutrientTotals(byDay, days, offset = 0) {
  const acc = { kcal: 0, p: 0, f: 0, c: 0, fib: 0, recorded: 0 }
  const now = new Date()
  for (let i = offset; i < offset + days; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const row = byDay[dayKeyOf(d)]
    if (row && (row.kcal > 0 || row.p > 0 || row.f > 0 || row.c > 0 || row.fib > 0)) {
      acc.recorded += 1
      acc.kcal += row.kcal
      acc.p += row.p
      acc.f += row.f
      acc.c += row.c
      acc.fib += row.fib
    }
  }
  return acc
}
