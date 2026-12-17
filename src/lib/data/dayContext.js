

import { bleedDayKeys } from '@/store/useCycleStore'

export const DAY_TYPES = {
  cycle: { emoji: '🌙', label: 'Менструация', color: '#F472B6' },
  trip: { emoji: '✈️', label: 'Командировка', color: '#38BDF8' },
  holiday: { emoji: '🎉', label: 'Праздник', color: '#FBBF24' },
}

export function normalizeType(t) {
  return DAY_TYPES[t] ? t : null
}

export function dayMark(dayKey, ctx, cycle = null) {
  if (!dayKey) return null
  const marks = (ctx && ctx.marks) || {}
  const deltas = (ctx && ctx.deltas) || {}
  const manual = normalizeType(marks[dayKey])
  if (manual) return { type: manual, delta: deltas[manual] || 0, auto: false }
  if (cycle && cycle.enabled && cycle.lastStart) {

    const history = [...(cycle.history || [])]
    if (!history.some((r) => r && r.start === cycle.lastStart)) {
      history.unshift({ start: cycle.lastStart })
    }
    const keys = bleedDayKeys(history, cycle.length, cycle.bleed, dayKey, dayKey)
    if (keys.includes(dayKey)) {
      return { type: 'cycle', delta: deltas.cycle || 0, auto: true }
    }
  }
  return null
}

export function kcalWithDayMark(baseKcal, dayKey, ctx, cycle = null) {
  const base = Math.round(Number(baseKcal) || 0)
  if (!(base > 0)) return base
  const mark = dayMark(dayKey, ctx, cycle)
  return mark ? base + (mark.delta || 0) : base
}
