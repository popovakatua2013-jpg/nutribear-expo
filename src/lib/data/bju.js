

import { FIBER_NORM } from './nutrition'

const round1 = (n) => Math.round(n * 10) / 10

export { round1 }

export function estimateBju(kcal100) {
  return {
    p: round1((kcal100 * 0.2) / 4),
    f: round1((kcal100 * 0.3) / 9),
    c: round1((kcal100 * 0.5) / 4),
  }
}

export function macroNormsFor(kcal, goalId, weightKg = null) {
  const cut = goalId === 'cut'
  let p = Math.round((kcal * (cut ? 0.35 : 0.3)) / 4)
  const f = Math.round((kcal * (cut ? 0.25 : 0.3)) / 9)
  let c = Math.round((kcal * 0.4) / 4)
  if (Number(weightKg) > 0) {
    const cap = Math.round(Number(weightKg) * 2.2)
    if (p > cap) {
      c += p - cap
      p = cap
    }
  }
  return { p, f, c, fib: FIBER_NORM }
}

export function bjuForPortion(bju100, grams) {
  const k = grams / 100
  return {
    p: round1((bju100?.p || 0) * k),
    f: round1((bju100?.f || 0) * k),
    c: round1((bju100?.c || 0) * k),
    fib: round1((bju100?.fib || 0) * k),
    sug: round1((bju100?.sug || 0) * k),
    fe: round1((bju100?.fe || 0) * k),
    ca: round1((bju100?.ca || 0) * k),
    k: round1((bju100?.k || 0) * k),
    mg: round1((bju100?.mg || 0) * k),
    vitc: round1((bju100?.vitc || 0) * k),
    vita: round1((bju100?.vita || 0) * k),
  }
}

export function bjuSum(entries) {
  return entries.reduce(
    (acc, e) => ({
      p: acc.p + (e.p || 0),
      f: acc.f + (e.f || 0),
      c: acc.c + (e.c || 0),
      fib: acc.fib + (e.fib || 0),
      sug: acc.sug + (e.sug || 0),
    }),
    { p: 0, f: 0, c: 0, fib: 0, sug: 0 }
  )
}

export function bjuLine(b) {
  return `Б ${Math.round(b.p)} · Ж ${Math.round(b.f)} · У ${Math.round(b.c)}`
}

export function nutrientStatus(amount, goal) {
  if (!(goal > 0)) return null
  const left = goal - amount
  const pctRaw = Math.round((amount / goal) * 100)
  const pct = Math.min(100, pctRaw)
  if (pctRaw >= 95 && pctRaw <= 105) {
    return { tone: 'good', title: 'В норме', sub: `${pct}% от нормы` }
  }
  if (left > 0) {
    return { tone: 'warn', title: `Не хватает ${Math.round(left)} г`, sub: `${pct}% от нормы` }
  }
  return { tone: 'bad', title: `Перебор +${Math.round(-left)} г`, sub: 'выше нормы' }
}
