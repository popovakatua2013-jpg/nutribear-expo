

import { FREE_LIMITS } from '@/lib/entitlements'

const DAY_MS = 86400000

export function localDayKey(date) {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

export function historyCutoffKey(now, pro) {
  if (pro) return null
  return localDayKey(new Date(now.getTime() - (FREE_LIMITS.historyDays - 1) * DAY_MS))
}

export function filterHistoryByCutoff(rows, cutoff) {
  if (!cutoff) return rows
  return rows.filter((r) => !r.day || r.day >= cutoff)
}
