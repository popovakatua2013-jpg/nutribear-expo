

import { estimateBju } from './bju'
import { FOODS } from './foods'

export const SOURCE_EMOJI = {
  local: '🍽️',
  off: '📦',
  ai: '📸',
  recipe: '🍴',
  voice: '🎤',
}

export function normFoodName(s) {
  return (s || '').toLowerCase().replace(/ё/g, 'е').trim()
}

let foodByNameIndex = null
function foodByName(name) {
  if (!foodByNameIndex) {
    foodByNameIndex = new Map()
    FOODS.forEach((f) => {
      const key = normFoodName(f.name)
      if (key && !foodByNameIndex.has(key)) foodByNameIndex.set(key, f)
    })
    FOODS.forEach((f) => {
      ;(f.al || []).forEach((a) => {
        const key = normFoodName(a)
        if (key && !foodByNameIndex.has(key)) foodByNameIndex.set(key, f)
      })
    })
  }
  return foodByNameIndex.get(normFoodName(name)) || null
}

export function findFoodDuplicate(name, ownItems = [], excludeId = null) {
  const key = normFoodName(name)
  if (!key) return null
  const own = ownItems.find((f) => f.id !== excludeId && normFoodName(f.name) === key)
  if (own) return { name: own.name, kcal: own.kcal, from: 'own' }
  const base = foodByName(name)
  if (base) {
    return {
      name: base.name,
      kcal: base.kcal,
      from: 'base',
      micros: base.fe != null || base.ca != null,
    }
  }
  return null
}

export function buildFood(item) {
  const kcal100 = Math.max(0, Math.round(Number(item.kcal100) || 0))
  const hasMacro = Number(item.p) > 0 || Number(item.f) > 0 || Number(item.c) > 0
  const base = item.name ? foodByName(item.name) : null
  const baseHasMacro =
    !!base && (Number(base.p) > 0 || Number(base.f) > 0 || Number(base.c) > 0)
  const bju = hasMacro
    ? { p: item.p || 0, f: item.f || 0, c: item.c || 0 }
    : baseHasMacro
      ? { p: base.p || 0, f: base.f || 0, c: base.c || 0 }
      : kcal100 > 0
        ? estimateBju(kcal100)
        : { p: 0, f: 0, c: 0 }

  const fib = hasMacro ? item.fib || 0 : item.fib || (baseHasMacro && base.fib) || 0
  const sug = hasMacro ? item.sug || 0 : item.sug || (baseHasMacro && base.sug) || 0

  const hasMicros =
    item.fe != null || item.ca != null || item.k != null || item.mg != null
  let micros = {
    fe: item.fe || 0,
    ca: item.ca || 0,
    k: item.k || 0,
    mg: item.mg || 0,
    vitc: item.vitc || 0,
    vita: item.vita || 0,
  }
  let mk = hasMicros ? 1 : undefined
  if (!hasMicros && base && (base.fe != null || base.ca != null)) {
    micros = {
      fe: base.fe || 0,
      ca: base.ca || 0,
      k: base.k || 0,
      mg: base.mg || 0,
      vitc: base.vitc || 0,
      vita: base.vita || 0,
    }
    mk = 1
  }
  return {
    id: item.id || `${item.source || 'ext'}-${Date.now().toString(36)}`,
    name: item.name,
    emoji: item.emoji || SOURCE_EMOJI[item.source] || '🍽️',
    kcal: kcal100,
    ...bju,
    fib,
    sug,
    ...micros,
    mk,
    defaultGrams: item.defaultGrams || 100,
    pieceGrams: Number(item.pieceGrams) > 0 ? Number(item.pieceGrams) : undefined,
    tags: [],
    source: item.source || 'ext',
  }
}
