

export const RATE_STORE_URL = 'https://www.rustore.ru/catalog/app/com.nutribear.app'

export const RATE_MIN_DIARY_DAYS = 3
export const RATE_REASK_DAYS = 14

function toDayKey(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function rateTodayKey(now = new Date()) {
  return toDayKey(now)
}

export function rateReaskDate(postponedAt) {
  const p = new Date(`${String(postponedAt || '').slice(0, 10)}T00:00:00`)
  if (Number.isNaN(p.getTime())) return null
  return new Date(p.getTime() + RATE_REASK_DAYS * 86400000)
}

export function rateDecision({ diaryAge, asked, postponedAt, now = new Date() }) {
  if (asked) return { show: false, reason: 'asked' }
  if (!Number.isFinite(Number(diaryAge)) || Number(diaryAge) < RATE_MIN_DIARY_DAYS) {
    return { show: false, reason: 'too-early' }
  }
  const due = rateReaskDate(postponedAt)
  if (due && now < due) return { show: false, reason: 'postponed' }
  return { show: true, reason: 'ready' }
}
