

import { dayKeyOf } from '@/store/useHistoryStore'

function isLiveDay(row) {
  return Boolean(
    row &&
      ((row.kcal || 0) > 0 ||
        (row.waterMl || 0) > 0 ||
        (row.steps || 0) > 0 ||
        (row.burned || 0) > 0)
  )
}

export function streakOf(days, today = new Date()) {
  if (!days) return 0
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate())

  if (!isLiveDay(days[dayKeyOf(d)])) d.setDate(d.getDate() - 1)
  let streak = 0
  for (let guard = 0; guard < 400; guard += 1) {
    if (!isLiveDay(days[dayKeyOf(d)])) break
    streak += 1
    d.setDate(d.getDate() - 1)
  }
  return streak
}
