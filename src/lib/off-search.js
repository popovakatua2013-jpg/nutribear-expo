

import Constants from 'expo-constants'

const OFF_SEARCH_URL = 'https://world.openfoodfacts.org/cgi/search.pl'
const OFF_BARCODE_URL = 'https://world.openfoodfacts.org/api/v0/product'
const OFF_V2_SEARCH_URL = 'https://world.openfoodfacts.org/api/v2/search'
const PAGE_SIZE = 20

function ua() {
  const v = Constants.expoConfig?.version || '1.0.0'
  return `NutriBear/${v} (Android; nutrition tracker)`
}

function guessTags(name = '') {
  const n = name.toLowerCase()
  const tags = []

  if (/каша|йогурт|молоко|кефир|творог|сырник|яйц|омлет|хлеб|кофе|мюсл|гранол|блин|сироп/.test(n)) {
    tags.push('breakfast')
  }

  if (/суп|плов|паста|борщ|котлет|рис|гречк|плов|лагман|харчо|пельмен|вареник/.test(n)) {
    tags.push('lunch')
  }

  if (/рыб|куриц|мясо|индейк|овощ|стейк|гуляш|рагу|запекан/.test(n)) {
    tags.push('dinner')
  }

  if (/шоколад|конфет|печенье|орех|фрукт|ягод|чипс|сухофрукт|мармелад|зефир/.test(n)) {
    tags.push('snack')
  }

  if (tags.length === 0) tags.push('breakfast', 'lunch', 'dinner', 'snack')
  return tags
}

function parseDefaultGrams(serving) {
  if (!serving || typeof serving !== 'string') return 100

  const m = serving.match(/(\d+(?:[.,]\d+)?)\s*(?:гр|gr|г|g)(?=\s|$|[^\wа-яёa-z])/i)
  if (m) {
    const n = parseFloat(m[1].replace(',', '.'))
    if (n > 0 && n < 1000) return Math.round(n)
  }
  return 100
}

export function parseOFFProduct(p) {
  if (!p || typeof p !== 'object') return null
  const name = p.product_name || p.product_name_ru || p.generic_name || ''
  if (!name || name.length < 2) return null
  const nm = p.nutriments || {}

  let kcalVal = null
  const kcalDirect = Number(nm['energy-kcal_100g'])
  if (Number.isFinite(kcalDirect) && kcalDirect > 0) {
    kcalVal = kcalDirect
  } else if (nm.energy_100g != null) {
    const e = Number(nm.energy_100g)
    if (Number.isFinite(e) && e > 0) {

      kcalVal = Math.round(e / 4.184)
    }
  }
  if (kcalVal == null || !Number.isFinite(kcalVal) || kcalVal <= 0) return null

  const num = (v) => {
    if (v == null) return 0
    const n = Number(v)
    return Number.isFinite(n) && n >= 0 ? n : 0
  }

  return {

    id: p.code ? `off-${p.code}` : `off-${name.slice(0, 20).replace(/\s+/g, '-')}`,
    name: name.slice(0, 80),
    emoji: '📦',
    kcal: Math.round(kcalVal),
    p: num(nm.proteins_100g),
    f: num(nm.fat_100g),
    c: num(nm.carbohydrates_100g),
    fib: num(nm.fiber_100g),
    sug: num(nm.sugars_100g),
    defaultGrams: parseDefaultGrams(p.serving_size),
    tags: guessTags(name),
    source: 'off',
    barcode: p.code || null,
    brand: p.brands || null,
  }
}

export async function searchOpenFoodFacts(query, opts = {}) {
  const q = (query || '').trim()
  if (q.length < 2) return []
  const timeoutMs = opts.timeoutMs || 6000
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const url =
      `${OFF_SEARCH_URL}?search_terms=${encodeURIComponent(q)}` +
      `&search_simple=1&action=process&json=1&page_size=${PAGE_SIZE}` +
      `&fields=code,product_name,product_name_ru,generic_name,brands,serving_size,nutriments`
    const res = await fetch(url, {
      headers: { 'User-Agent': ua() },
      signal: ctrl.signal,
    })
    if (!res.ok) return []
    const data = await res.json().catch(() => null)
    const products = data?.products || []
    const out = []
    for (const p of products) {
      const parsed = parseOFFProduct(p)
      if (parsed) out.push(parsed)
    }
    return out
  } catch {

    return []
  } finally {
    clearTimeout(timer)
  }
}

async function barcodeV2Fallback(code, timeoutMs) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const url =
      `${OFF_V2_SEARCH_URL}?code=${code}` +
      '&fields=code,product_name,product_name_ru,generic_name,brands,serving_size,nutriments'
    const res = await fetch(url, { headers: { 'User-Agent': ua() }, signal: ctrl.signal })
    if (!res.ok) return null
    const data = await res.json().catch(() => null)
    const products = data?.products || []
    for (const p of products) {

      const parsed = parseOFFProduct(p)
      if (parsed) return parsed
    }
    return null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function getFoodByBarcode(code, opts = {}) {
  const c = String(code || '').replace(/\D/g, '')
  if (c.length < 8) return null
  const timeoutMs = opts.timeoutMs || 6000
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const url = `${OFF_BARCODE_URL}/${c}.json?fields=code,product_name,product_name_ru,generic_name,brands,serving_size,nutriments`
    const res = await fetch(url, {
      headers: { 'User-Agent': ua() },
      signal: ctrl.signal,
    })
    if (res.ok) {
      const data = await res.json().catch(() => null)
      if (data?.status === 1) {
        const parsed = parseOFFProduct(data.product)
        if (parsed) return parsed
      }
    }

    return await barcodeV2Fallback(c, timeoutMs)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export function isOFFProduct(food) {
  return Boolean(food && food.source === 'off')
}
