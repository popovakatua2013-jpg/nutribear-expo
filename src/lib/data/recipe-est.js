

export function toRecipeTotals(est) {
  if (!est || typeof est !== 'object') return null
  const weight = Math.round(Number(est.weight) || 0)
  if (weight < 10) return null
  const kcal = Math.round(((Number(est.kcal100) || 0) * weight) / 100)
  if (kcal <= 0) return null

  const conv = (v) => Math.round(((Number(v) || 0) * weight) / 100)
  return { weight, kcal, p: conv(est.p), f: conv(est.f), c: conv(est.c) }
}

export function recipeItemsLine(items, max = 3) {
  if (!Array.isArray(items) || !items.length) return ''
  const shown = items.slice(0, Math.max(1, max))
  const parts = shown.map((it) => `${it.name} ${it.grams} г`)
  const rest = items.length - shown.length
  return parts.join(' · ') + (rest > 0 ? ` · ещё ${rest}` : '')
}
