

import { FOODS } from './foods'

const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е')

const clampGrams = (g) => Math.max(10, Math.min(2000, Math.round(g) || 10))

export function swapCandidates(item, pool = FOODS, count = 3) {
  const kcal100 = Number(item?.kcal100 ?? item?.kcal) || 0
  if (!(kcal100 > 0)) return []
  const self = norm(item?.name)
  const others = pool.filter((f) => f && f.kcal > 0 && norm(f.name) !== self)
  if (!others.length) return []

  const scored = others
    .map((f) => ({ f, diff: Math.abs(f.kcal - kcal100) / kcal100 }))
    .sort((a, b) => a.diff - b.diff)

  let picked = scored.filter((x) => x.diff <= 0.5).slice(0, count)
  if (picked.length < 2) picked = scored.filter((x) => x.diff <= 0.75).slice(0, count)
  if (picked.length < 2) picked = scored.slice(0, count)

  return picked.map((x) => x.f)
}

export function gramsForSameKcal(kcal100, kcalPortion) {
  if (!(kcal100 > 0) || !(kcalPortion > 0)) return 100
  return clampGrams((kcalPortion / kcal100) * 100)
}
