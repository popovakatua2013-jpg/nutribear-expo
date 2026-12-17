

export const FIBER_NORM = 25
export const SUGAR_IDEAL = 25
export const SUGAR_LIMIT = 50

export const MICRO_NORMS = {
  fe: 14,
  ca: 1000,
  k: 3500,
  mg: 400,
  vitc: 90,
  vita: 900,
}

const MICRO_KEYS = ['fe', 'ca', 'k', 'mg', 'vitc', 'vita']

const ZERO = { kcal: 0, p: 0, f: 0, c: 0, fib: 0, sug: 0, fe: 0, ca: 0, k: 0, mg: 0, vitc: 0, vita: 0, rows: 0, mk: 0 }

export function sumNutrition(rows) {
  return rows.reduce(
    (a, e) => ({
      kcal: a.kcal + (e.kcal || 0),
      p: a.p + (e.p || 0),
      f: a.f + (e.f || 0),
      c: a.c + (e.c || 0),
      fib: a.fib + (e.fib || 0),
      sug: a.sug + (e.sug || 0),
      fe: a.fe + (e.fe || 0),
      ca: a.ca + (e.ca || 0),
      k: a.k + (e.k || 0),
      mg: a.mg + (e.mg || 0),
      vitc: a.vitc + (e.vitc || 0),
      vita: a.vita + (e.vita || 0),
      rows: a.rows + 1,
      mk: a.mk + (e.mk ? 1 : 0),
    }),
    { ...ZERO }
  )
}

export function macroShares(n) {
  const pk = n.p * 4
  const fk = n.f * 9
  const ck = n.c * 4
  const total = pk + fk + ck
  const denom = n.kcal > 0 ? n.kcal : total
  if (denom <= 0) return { pPct: 0, fPct: 0, cPct: 0 }
  return {
    pPct: Math.min(100, Math.round((pk / denom) * 100)),
    fPct: Math.min(100, Math.round((fk / denom) * 100)),
    cPct: Math.min(100, Math.round((ck / denom) * 100)),
  }
}

function band(v, empty, idealFrom, idealTo, over) {
  if (v <= 0) return empty
  if (v >= idealFrom && v <= idealTo) return 100
  if (v < idealFrom) return Math.round(((v - empty) / (idealFrom - empty)) * 100)
  return Math.max(0, Math.round(((over - v) / (over - idealTo)) * 100))
}

function enoughScore(amount, norm) {
  if (amount <= 0) return 0
  return Math.min(100, Math.round((amount / norm) * 100))
}

function fiberScore(grams, norm = FIBER_NORM) {
  return enoughScore(grams, norm > 0 ? norm : FIBER_NORM)
}

function sugarScore(grams) {
  if (grams <= SUGAR_IDEAL) return 100
  if (grams <= SUGAR_LIMIT) return Math.round(100 - ((grams - SUGAR_IDEAL) / (SUGAR_LIMIT - SUGAR_IDEAL)) * 20)
  return Math.max(0, Math.round(80 - ((grams - SUGAR_LIMIT) / SUGAR_LIMIT) * 80))
}

export function nutritionRating(n, opts = {}) {
  const fiberNorm = opts.fiberNorm > 0 ? opts.fiberNorm : FIBER_NORM
  const { pPct, fPct, cPct } = macroShares(n)
  const micro = {
    fe: { value: n.fe, score: enoughScore(n.fe, MICRO_NORMS.fe) },
    ca: { value: n.ca, score: enoughScore(n.ca, MICRO_NORMS.ca) },
    k: { value: n.k, score: enoughScore(n.k, MICRO_NORMS.k) },
    mg: { value: n.mg, score: enoughScore(n.mg, MICRO_NORMS.mg) },
    vitc: { value: n.vitc, score: enoughScore(n.vitc, MICRO_NORMS.vitc) },
    vita: { value: n.vita, score: enoughScore(n.vita, MICRO_NORMS.vita) },
  }
  const microAvg = Math.round(
    MICRO_KEYS.reduce((s, key) => s + micro[key].score, 0) / MICRO_KEYS.length
  )
  const parts = {
    fiber: { value: n.fib, score: fiberScore(n.fib, fiberNorm), norm: fiberNorm },
    sugar: { value: n.sug, score: n.kcal > 0 || n.sug > 0 ? sugarScore(n.sug) : 0 },
    protein: { value: pPct, score: band(pPct, 0, 15, 30, 40) },
    fat: { value: fPct, score: band(fPct, 0, 20, 35, 45) },
    carbs: { value: cPct, score: band(cPct, 0, 45, 65, 80) },
    micro,
    microAvg,
  }

  const microShare = n.rows > 0 ? Math.max(0, Math.min(1, n.mk / n.rows)) : 0

  const macroW =
    parts.fiber.score * 0.25 +
    parts.sugar.score * 0.2 +
    parts.protein.score * 0.1 +
    parts.fat.score * 0.1 +
    parts.carbs.score * 0.1
  const microW = microAvg * 0.25 * microShare
  let overall = Math.round((macroW + microW) / (0.75 + 0.25 * microShare))

  if (n.kcal > 0 && n.fib <= 0) overall = Math.min(overall, 59)

  if (n.sug > SUGAR_LIMIT * 2) overall = Math.min(overall, 39)
  else if (n.sug > SUGAR_LIMIT) overall = Math.min(overall, 59)
  parts.microShare = microShare
  parts.overall = overall
  return parts
}

export function ratingLabel(score) {
  if (score >= 80) return { label: 'Отлично', emoji: '🥇' }
  if (score >= 60) return { label: 'Хорошо', emoji: '👍' }
  if (score >= 40) return { label: 'Средне', emoji: '🤔' }
  return { label: 'Слабо', emoji: '🐻' }
}

export function monthRows(history, now = new Date()) {
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  return (history || []).filter((h) => typeof h.day === 'string' && h.day.startsWith(prefix))
}

export function daysCount(rows) {
  return new Set(rows.map((r) => r.day).filter(Boolean)).size
}

export function monthNutrition(rows) {
  const sum = sumNutrition(rows)
  const days = daysCount(rows)
  if (days === 0) return { ...sum, days: 0 }
  const avg = (v) => Math.round((v / days) * 10) / 10
  return {
    kcal: Math.round(sum.kcal / days),
    p: avg(sum.p),
    f: avg(sum.f),
    c: avg(sum.c),
    fib: avg(sum.fib),
    sug: avg(sum.sug),
    fe: avg(sum.fe),
    ca: avg(sum.ca),
    k: avg(sum.k),
    mg: avg(sum.mg),
    vitc: avg(sum.vitc),
    vita: avg(sum.vita),
    rows: sum.rows,
    mk: sum.mk,
    days,
  }
}
