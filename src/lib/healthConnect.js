

import { Platform } from 'react-native'
import { dayKeyOf, useHistoryStore } from '@/store/useHistoryStore'

export const HC_NOT_ANDROID = 'not-android'
export const HC_OK = 'ok'
export const HC_UNAVAILABLE = 'unavailable'
export const HC_UPDATE_REQUIRED = 'update'

const DAY_MS = 24 * 60 * 60 * 1000

export function sumStepRecords(records) {
  if (!Array.isArray(records)) return 0
  return records.reduce((acc, r) => {
    const n = Math.round(Number(r && r.count) || 0)
    return acc + Math.max(0, n)
  }, 0)
}

export function dayKeyStartMs(dayKey) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dayKey || ''))
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0).getTime()
}

export function lastDayKeys(n, { dayKeyFn = dayKeyOf, now = new Date() } = {}) {
  const count = Math.max(0, Math.round(Number(n) || 0))
  const keys = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    keys.push(dayKeyFn(d))
  }
  return keys
}

let cached = null
async function loadModule() {
  if (Platform.OS !== 'android') return null
  if (cached) return cached
  try {
    cached = await import('react-native-health-connect')
    return cached
  } catch {
    return null
  }
}

let initPromise = null
async function ensureInit() {
  const m = await loadModule()
  if (!m) return null
  if (!initPromise) {
    initPromise = m
      .initialize()
      .then(() => true)
      .catch(() => {
        initPromise = null
        return false
      })
  }
  return (await initPromise) ? m : null
}

export async function hcAvailability() {
  const m = await loadModule()
  if (!m) return HC_NOT_ANDROID
  try {
    const status = await m.getSdkStatus()
    if (status === m.SdkAvailabilityStatus.SDK_AVAILABLE) return HC_OK
    if (status === m.SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) {
      return HC_UPDATE_REQUIRED
    }
    return HC_UNAVAILABLE
  } catch {
    return HC_UNAVAILABLE
  }
}

export async function hcOpenSettings() {
  const m = await loadModule()
  if (!m) return false
  try {
    await m.openHealthConnectSettings()
    return true
  } catch {
    return false
  }
}

export async function hcRequestStepsPermission() {
  const m = await ensureInit()
  if (!m) return false
  try {
    const granted = await m.requestPermission([
      { accessType: 'read', recordType: 'Steps' },
    ])
    return (
      Array.isArray(granted) &&
      granted.some((p) => p && p.accessType === 'read' && p.recordType === 'Steps')
    )
  } catch {
    return false
  }
}

export async function hcStepsBetween(startMs, endMs) {
  const m = await ensureInit()
  if (!m) return 0
  try {
    const { records } = await m.readRecords('Steps', {
      timeRangeFilter: {
        operator: 'between',
        startTime: new Date(startMs).toISOString(),
        endTime: new Date(endMs).toISOString(),
      },
    })
    return sumStepRecords(records)
  } catch {
    return 0
  }
}

export async function hcStepsToday() {
  const now = new Date()
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)

  return hcStepsBetween(start.getTime(), now.getTime())
}

export async function hcImportStepsHistory({ days = 14, now = new Date() } = {}) {
  const keys = lastDayKeys(days, { now })
  const pastKeys = keys.slice(0, -1)
  let updated = 0
  for (const key of pastKeys) {
    const start = dayKeyStartMs(key)
    if (start == null) continue
    const steps = await hcStepsBetween(start, start + DAY_MS)
    if (steps <= 0) continue
    const known = useHistoryStore.getState().days[key]?.steps || 0
    if (known >= steps) continue
    useHistoryStore.getState().record(key, { steps })
    updated += 1
  }
  return updated
}
