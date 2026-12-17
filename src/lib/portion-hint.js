

export const PORTION_CHIPS = [150, 200, 300]

const ANY_PORTION_RE = /(^|,\s*)(порция\s*~?\s*)\d+\s*г(?=[,.;\s]|$)/i

function portionRe(g) {
  return new RegExp(`(^|,\\s*)порция\\s*~?\\s*${g}\\s*г(?=[,.;\\s]|$)`, 'i')
}

export function portionActive(hint, g) {
  return portionRe(g).test(String(hint || ''))
}

export function applyPortion(hint, g) {
  const h = String(hint || '')
  if (ANY_PORTION_RE.test(h)) {
    return h.replace(ANY_PORTION_RE, (_m, sep, head) => `${sep}${head}${g} г`)
  }
  const t = h.trim()
  if (!t) return `Порция ${g} г`
  return `${t.replace(/,\s*$/, '')}, порция ${g} г`
}
