

const KCAL_PER_KG = 7700
const MIN_DAYS = 3
const MIN_RATE = 0.05
const WINDOW_DAYS = 14

const pad = (n) => String(n).padStart(2, '0')

const dayKeyOf = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const round1 = (x) => Math.round(x * 10) / 10

export function goalForecast({
  history = [],
  kcalGoal = 0,
  weightKg = null,
  goalWeightKg = null,
  now = new Date(),
  windowDays = WINDOW_DAYS,
}) {

  const perDay = new Map()
  for (const h of Array.isArray(history) ? history : []) {
    if (!h?.day) continue
    perDay.set(h.day, (perDay.get(h.day) || 0) + (Number(h.kcal) || 0))
  }

  const keys = new Set()
  for (let i = 0; i < windowDays; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    keys.add(dayKeyOf(d))
  }

  let loggedDays = 0
  let totalKcal = 0
  for (const k of keys) {
    const v = perDay.get(k) || 0
    if (v > 0) {
      loggedDays += 1
      totalKcal += v
    }
  }

  if (!kcalGoal || kcalGoal <= 0 || loggedDays < MIN_DAYS) {
    return {
      ok: false,
      reason: 'need-data',
      deficitKcal: 0,
      rateKgWeek: 0,
      loggedDays,
      needDays: Math.max(0, MIN_DAYS - loggedDays),
    }
  }

  const deficit = kcalGoal - totalKcal / loggedDays
  const rate = (deficit * 7) / KCAL_PER_KG

  const base = {
    deficitKcal: Math.round(deficit),
    rateKgWeek: round1(rate),
    loggedDays,
  }

  if (goalWeightKg == null || weightKg == null) {
    return { ok: false, reason: 'no-goal', ...base }
  }

  const delta = goalWeightKg - weightKg

  if (Math.abs(delta) < 0.05) {
    return { ok: false, reason: 'reached', ...base }
  }

  if (Math.abs(rate) < MIN_RATE) {
    return { ok: false, reason: 'too-slow', ...base }
  }

  const sameDir = (delta < 0 && rate > 0) || (delta > 0 && rate < 0)
  if (!sameDir) {
    return { ok: false, reason: 'wrong-dir', ...base }
  }

  const daysLeft = Math.round((Math.abs(delta) / Math.abs(rate)) * 7)
  const date = new Date(now)
  date.setDate(date.getDate() + daysLeft)

  return { ok: true, reason: 'ok', ...base, daysLeft, date }
}
