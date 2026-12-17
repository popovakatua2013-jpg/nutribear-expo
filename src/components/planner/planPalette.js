

import { useMemo } from 'react'
import { useThemeColors } from '@/lib/use-theme'

export function buildPlanPalette(c) {
  return {
    bg: c.bg,
    card: c.card,
    tile: c.card2,
    tileSoft: c.accentFaint,
    deep: c.deep,
    line: c.line,
    text: c.text,
    text2: c.sub,
    text3: c.dim,
    accent: c.accent,
    accentInk: c.accentOn,
    accentSoft: c.accentFaint2,
    accentBorder: c.accentBorder,
    accentText: c.accentBright,
    blue: c.nutP,
    orange: c.nutF,
    purple: c.nutC,
    green: c.nutFib,
    pink: c.nutSug,
    red: c.bad,
  }
}

export function buildPlanModalPalette(c) {
  const P = buildPlanPalette(c)
  return {
    ...P,
    surface: c.pop,
    surface2: c.card2,
    cyan: c.link,
    cyanSoft: c.accentFaint,
  }
}

export function usePlanPalette() {
  const c = useThemeColors()
  return useMemo(() => ({ P: buildPlanPalette(c), C: buildPlanModalPalette(c) }), [c])
}

export function goodsWord(n) {
  const m10 = Math.abs(Math.round(n)) % 10
  const m100 = Math.abs(Math.round(n)) % 100
  if (m10 === 1 && m100 !== 11) return 'товар'
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'товара'
  return 'товаров'
}
