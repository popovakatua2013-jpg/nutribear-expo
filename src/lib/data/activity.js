

import { useHistoryStore, dayKeyOf, EMPTY_DAY } from '@/store/useHistoryStore'

export const WATER_GLASS = 250
export const KCAL_PER_STEP = 0.04

export const RANGES = [
  { id: '7d', label: '7 дней', days: 7 },
  { id: '30d', label: '30 дней', days: 30 },
  { id: '90d', label: '90 дней', days: 90 },
]

export function shortWeekday(date) {
  const s = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' }).format(date)
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function shortDate(date) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
  }).format(date)
}

export function dotDateFromKey(key) {
  const d = new Date(`${key}T00:00:00`)
  if (!key || Number.isNaN(d.getTime())) return ''
  return `${d.getDate()}.${d.getMonth() + 1}`
}

function savedDays() {
  return useHistoryStore.getState().days || {}
}

export function dayRow(d, today) {
  const k = dayKeyOf(d)
  const row = { ...(savedDays()[k] || EMPTY_DAY) }
  if (d && dayKeyOf(d) === dayKeyOf() && today) {
    Object.keys(EMPTY_DAY).forEach((f) => {
      if (today[f] != null) row[f] = today[f]
    })
  }
  return row
}

export function history(days, today) {
  const out = []
  const now = new Date()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    out.push({
      ...dayRow(d, today),
      key: dayKeyOf(d),
      label: days <= 7 ? shortWeekday(d) : shortDate(d),
    })
  }
  return out
}

export function xpForDay({ steps, waterMl, mealCount, burned }) {
  const glasses = Math.round(waterMl / WATER_GLASS)
  return (
    Math.round(steps / 500) * 2 + glasses * 5 + mealCount * 10 + Math.round(burned / 10)
  )
}
