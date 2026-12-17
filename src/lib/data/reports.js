

import { useHistoryStore, dayKeyOf } from '@/store/useHistoryStore'
import { dayRow } from './activity'

const FIELDS = ['steps', 'kcal', 'waterMl', 'burned', 'xp', 'sleepMin']

function emptyTotals() {
  return { steps: 0, kcal: 0, waterMl: 0, burned: 0, xp: 0, sleepMin: 0 }
}

function dayValue(daysAgo, today) {
  if (daysAgo === 0 && today) return dayRow(new Date(), today)
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return dayRow(d, null)
}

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

export function changePct(cur, prev) {
  if (!prev) return 0
  return Math.round(((cur - prev) / prev) * 100)
}

export function deltaTone(pct, invert, muted = '#7c87a8', good = '#4ade80', bad = '#f87171') {
  if (!pct) return muted
  const isGood = invert ? pct < 0 : pct > 0

  return isGood ? good : bad
}

export function formatLiters(ml) {
  const l = (ml || 0) / 1000
  if (l >= 100) return `${Math.round(l)} л`
  return `${l.toFixed(1).replace('.', ',').replace(',0', '')} л`
}

export function dayGoalsMet(row, goals, kcalGoal = null) {
  if (!row || !dayHasRecords(row)) return false
  const g = goals || {}
  if (g.steps > 0 && !(row.steps >= g.steps)) return false
  if (g.waterMl > 0 && !(row.waterMl >= g.waterMl)) return false
  if (g.kcal > 0 && !(row.kcal > 0 && row.kcal <= (kcalGoal != null ? kcalGoal : g.kcal))) return false
  if (g.burnKcal > 0 && !(row.burned >= g.burnKcal)) return false
  return true
}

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

export function discipline(rows, goals, kcalGoalFor = null) {
  const days = rows.length
  const recorded = rows.filter((r) => r.steps || r.kcal || r.waterMl || r.burned || r.sleepMin).length
  const g = goals || {}

  const kcalGoalOf = kcalGoalFor ? (r) => kcalGoalFor(r.key) : () => g.kcal
  const met = {
    steps: g.steps > 0 ? rows.filter((r) => r.steps >= g.steps).length : 0,
    waterMl: g.waterMl > 0 ? rows.filter((r) => r.waterMl >= g.waterMl).length : 0,
    kcal: g.kcal > 0 ? rows.filter((r) => r.kcal > 0 && r.kcal <= kcalGoalOf(r)).length : 0,
    burned: g.burnKcal > 0 ? rows.filter((r) => r.burned >= g.burnKcal).length : 0,
  }

  const done = rows.filter((r) => dayGoalsMet(r, g, kcalGoalOf(r))).length
  return { days, recorded, done, met }
}

export function diaryAgeDays(savedDays, now = new Date()) {
  const keys = Object.keys(savedDays || {})
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
    .sort()
  const first = keys.length ? new Date(`${keys[0]}T00:00:00`) : now
  if (Number.isNaN(first.getTime())) return 1
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(1, Math.round((today - first) / 86400000) + 1)
}

export function periodLocked(days, diaryAge) {
  return days > 7 && days > diaryAge
}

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

export function calendarCols(n) {
  if (n <= 7) return 7
  if (n <= 30) return 6
  return 10
}

const WEEKDAY_LETTERS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
export function weekdayLetterRu(key) {
  const d = new Date(`${key}T00:00:00`)
  return Number.isNaN(d.getTime()) ? '' : WEEKDAY_LETTERS[d.getDay()]
}

export function bestDay(rows, key) {
  return (rows || []).reduce((mx, r) => Math.max(mx, r[key] || 0), 0)
}

export function bestDays(rows, key, n = 3) {
  return (rows || [])
    .map((r) => ({ row: r, value: r[key] || 0 }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, n)
}

export function dailyAverage(rows, key) {
  const kept = (rows || []).filter((r) => (r?.[key] || 0) > 0)
  if (!kept.length) return 0
  const sum = kept.reduce((acc, r) => acc + (r[key] || 0), 0)
  return Math.round(sum / kept.length)
}

export function deltaPct(rows, key, prevAvg) {
  const hasCur = (rows || []).some((r) => (r?.[key] || 0) > 0)
  if (!hasCur || !(prevAvg > 0)) return null
  return changePct(dailyAverage(rows, key), prevAvg)
}

export const MIN_DELTA_DAYS = 3

export function deltaDisplay(cur, prev, prevDays = null) {
  if (!(prev > 0)) return { kind: 'none', text: 'в прошлом периоде нет данных', pct: null }
  if (prevDays != null && prevDays < MIN_DELTA_DAYS) {
    return { kind: 'none', text: 'мало данных для сравнения', pct: null }
  }
  const ratio = cur / prev
  const pct = Math.round((ratio - 1) * 100)
  if (pct > 100) {
    const n = ratio >= 10 ? Math.round(ratio) : Math.round(ratio * 10) / 10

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

export function countDaysWith(days, offset, field, today) {
  let n = 0
  for (let i = offset; i < offset + days; i++) {
    if ((dayValue(i, today)[field] || 0) > 0) n += 1
  }
  return n
}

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

export function prevLabel(days) {
  if (days <= 7) return 'к прошлой неделе'
  if (days === 30) return 'к прошлому месяцу'
  return `к предыдущим ${days} дням`
}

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

export function closestToGoal(rows, key, goal, n = 3) {
  return (rows || [])
    .map((r) => ({ row: r, value: r[key] || 0, dev: Math.abs((r[key] || 0) - goal) }))
    .filter((d) => d.value > 0)
    .sort((a, b) => a.dev - b.dev || (a.row.key < b.row.key ? -1 : 1))
    .slice(0, n)
}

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

export function dayHasRecords(row) {
  return !!(row && (row.steps || row.kcal || row.waterMl || row.burned || row.sleepMin))
}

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
