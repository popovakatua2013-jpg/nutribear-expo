

import { bjuSum, round1 } from './bju'

export function totalConsumed(entries) {
  return Object.values(entries)
    .flat()
    .reduce((sum, e) => sum + e.kcal, 0)
}

export function dayBju(entries) {
  return bjuSum(Object.values(entries).flat())
}

export function rescaleEntry(entry, entryId, newGrams) {
  if (entry.id !== entryId || !entry.grams) return entry
  const k = newGrams / entry.grams
  return {
    ...entry,
    grams: newGrams,

    kcal: Math.round(entry.kcal * k),
    p: round1((entry.p || 0) * k),
    f: round1((entry.f || 0) * k),
    c: round1((entry.c || 0) * k),
    fib: round1((entry.fib || 0) * k),
    sug: round1((entry.sug || 0) * k),
    fe: round1((entry.fe || 0) * k),
    ca: round1((entry.ca || 0) * k),
    k: round1((entry.k || 0) * k),
    mg: round1((entry.mg || 0) * k),
    vitc: round1((entry.vitc || 0) * k),
    vita: round1((entry.vita || 0) * k),
    ...(Number(entry.pieceGrams) > 0
      ? { pieces: Math.max(1, Math.round(newGrams / entry.pieceGrams)) }
      : {}),
  }
}
