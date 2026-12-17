

import { dayKeyOf, EMPTY_DAY } from '@/store/useHistoryStore'

export function dayData(history, key, todayLive) {
  const row = { ...EMPTY_DAY, ...(history[key] || {}) }
  if (todayLive && key === dayKeyOf()) {
    Object.keys(todayLive).forEach((f) => {
      if (todayLive[f] != null) row[f] = todayLive[f]
    })
  }
  return row
}

export function dayStatus(d, goalKcal) {
  if (!d || (!d.kcal && !d.steps && !d.waterMl)) return null
  const target = Math.round(goalKcal || 0)
  if (!target) return null
  if (d.kcal > target * 1.1) return 'over'
  if (d.kcal >= target * 0.5) return 'ok'
  return null
}
