

import { AppState, Platform } from 'react-native'
import { Pedometer } from 'expo-sensors'
import { useActivityStore } from '@/store/useActivityStore'
import { dayKeyOf } from '@/store/useHistoryStore'
import { hcStepsToday, hcImportStepsHistory } from '@/lib/healthConnect'
import { checkDayRollover } from '@/lib/rollover'

const MAX_STEPS = 200000
const POLL_MS = 60000

let started = false
let timer = null
let subscription = null
let hcTimer = null
let hcHistoryDone = false
let shownDayKey = null
let shownSteps = 0
let subBase = 0

const clampSteps = (n) => Math.min(MAX_STEPS, Math.max(0, Math.round(n || 0)))

const anySource = (s) => Boolean(s.pedometerEnabled || s.healthConnectEnabled)

function publish(rawSteps) {
  const dayKey = useActivityStore.getState().dayKey
  if (shownDayKey !== dayKey) {
    shownDayKey = dayKey
    shownSteps = 0
  }
  shownSteps = Math.max(shownSteps, clampSteps(rawSteps))
  useActivityStore.setState({ pedometerSteps: shownSteps })
}

async function pollToday() {
  try {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    const res = await Pedometer.getStepCountAsync(start, new Date())
    publish(Math.max(0, Math.round(res?.steps || 0)))
  } catch {

  }
}

async function pollHealthConnect() {
  try {
    const steps = await hcStepsToday()
    if (steps > 0) publish(steps)
  } catch {

  }
}

function subscribeLive() {
  try {
    subscription?.remove()
  } catch {}
  subscription = null
  if (Platform.OS === 'web') return
  try {
    subBase = shownSteps
    subscription = Pedometer.watchStepCount((ev) => {
      publish(subBase + Math.max(0, Math.round(ev?.steps || 0)))
    })
  } catch {
    subscription = null
  }
}

function syncShownFromStore() {
  const s = useActivityStore.getState()
  shownDayKey = s.dayKey
  shownSteps = clampSteps(s.pedometerSteps || 0)
}

async function startSensor() {
  if (Platform.OS === 'web') return
  syncShownFromStore()
  try {
    const perm = await Pedometer.requestPermissionsAsync()
    if (perm && perm.granted === false) return
  } catch {}
  if (timer || subscription) return
  if (Platform.OS === 'ios') {
    pollToday()
    timer = setInterval(pollToday, POLL_MS)
  } else {
    subscribeLive()
  }
}

function stopSensor() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  try {
    subscription?.remove()
  } catch {}
  subscription = null

}

function startHealthConnect() {
  if (Platform.OS !== 'android') return
  syncShownFromStore()
  if (hcTimer) return
  pollHealthConnect()
  hcTimer = setInterval(pollHealthConnect, POLL_MS)

  if (!hcHistoryDone) {
    hcHistoryDone = true
    hcImportStepsHistory({ days: 3 }).catch(() => {})
  }
}

function stopHealthConnect() {
  if (hcTimer) {
    clearInterval(hcTimer)
    hcTimer = null
  }
}

export function kickPedometerSync() {
  try {
    const s = useActivityStore.getState()
    if (s.pedometerEnabled) {
      if (Platform.OS === 'ios') {
        pollToday()
      } else if (timer || subscription) {
        subscribeLive()
      } else {
        startSensor()
      }
    }
    if (s.healthConnectEnabled && Platform.OS === 'android') {
      if (hcTimer) pollHealthConnect()
      else startHealthConnect()
    }
  } catch {

  }
}

export function startPedometerAgent() {

  if (started) return () => {}
  started = true
  const appSub = AppState.addEventListener('change', (st) => {
    if (st !== 'active') return
    const s = useActivityStore.getState()
    if (s.pedometerEnabled) {
      if (Platform.OS === 'ios') {
        pollToday()
      } else if (timer || subscription) {
        subscribeLive()
      } else {
        startSensor()
      }
    }
    if (s.healthConnectEnabled && Platform.OS === 'android') {
      if (hcTimer) pollHealthConnect()
      else startHealthConnect()
    }
  })

  const selfCheck = setInterval(() => {
    try {
      if (useActivityStore.getState().dayKey !== dayKeyOf()) checkDayRollover()
    } catch {}
  }, POLL_MS)
  useActivityStore.subscribe((s, prev) => {
    if (s.pedometerEnabled !== prev.pedometerEnabled) {
      if (s.pedometerEnabled) startSensor()
      else stopSensor()
    }
    if (s.healthConnectEnabled !== prev.healthConnectEnabled) {
      if (s.healthConnectEnabled) startHealthConnect()
      else stopHealthConnect()
    }
    if (anySource(s) && s.dayKey !== prev.dayKey) {
      shownDayKey = s.dayKey
      shownSteps = 0
      subBase = 0
      useActivityStore.setState({ pedometerSteps: 0 })
      if (Platform.OS === 'ios') pollToday()
      else if (subscription) subscribeLive()
      if (s.healthConnectEnabled && Platform.OS === 'android') {
        pollHealthConnect()

        hcImportStepsHistory({ days: 2 }).catch(() => {})
      }
    }
  })
  const s = useActivityStore.getState()
  if (s.pedometerEnabled) startSensor()
  if (s.healthConnectEnabled) startHealthConnect()

  try {
    if (useActivityStore.persist?.hasHydrated()) {
      kickPedometerSync()
    } else {
      useActivityStore.persist?.onFinishHydration?.(() => kickPedometerSync())
    }
  } catch {}
  return () => {
    try {
      appSub.remove()
    } catch {}
    clearInterval(selfCheck)
  }
}
