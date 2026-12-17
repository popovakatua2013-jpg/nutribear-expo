

export const SLEEP_NORM_MIN = 420

export function parseTimeToMin(str) {
  if (typeof str !== 'string') return null
  const m = str.trim().match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  const h = Number(m[1])
  const mm = Number(m[2])
  if (h > 23 || mm > 59) return null
  return h * 60 + mm
}

export function sleepMinutes(bed, wake) {
  const b = typeof bed === 'string' ? parseTimeToMin(bed) : bed
  const w = typeof wake === 'string' ? parseTimeToMin(wake) : wake
  if (!Number.isFinite(b) || !Number.isFinite(w)) return null
  if (b < 0 || b > 1439 || w < 0 || w > 1439) return null
  return (w - b + 1440) % 1440
}

export function fmtSleep(min) {
  const v = Math.max(0, Math.round(Number(min) || 0))
  const h = Math.floor(v / 60)
  const m = v % 60
  if (h === 0) return `${m} мин`
  if (m === 0) return `${h} ч`
  return `${h} ч ${m} мин`
}

export function fmtSleepShort(min) {
  const v = Math.max(0, Math.round(Number(min) || 0))
  const h = Math.floor(v / 60)
  const m = v % 60
  return `${h}:${String(m).padStart(2, '0')}`
}

export function sleepAvg(rows) {
  const kept = (rows || []).filter((r) => r && r.sleepMin > 0)
  if (!kept.length) return 0
  return Math.round(kept.reduce((acc, r) => acc + r.sleepMin, 0) / kept.length)
}

export function nightsInNorm(rows, goalMin = SLEEP_NORM_MIN) {
  return (rows || []).filter((r) => r && r.sleepMin >= goalMin).length
}
