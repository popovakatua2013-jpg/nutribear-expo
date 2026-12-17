

import { AppState } from 'react-native'
import { dayKeyOf, useHistoryStore } from '@/store/useHistoryStore'
import { useFoodStore } from '@/store/useFoodStore'
import { useActivityStore, selectTotalSteps } from '@/store/useActivityStore'
import { useExerciseStore, totalBurned } from '@/store/useExerciseStore'
import { useProStore } from '@/store/useProStore'
import { totalConsumed } from '@/lib/data/diary'
import { xpForDay } from '@/lib/data/activity'

function archiveOutgoingDay(key, food, act) {
  try {
    const hist = useHistoryStore.getState().days[key] || {}
    const mealCount = Object.values(food.entries || {}).flat().length
    const kcal = totalConsumed(food.entries || {})

    const steps = selectTotalSteps(act)
    const waterMl = act.waterMl || 0
    const burned = totalBurned(useExerciseStore.getState().logs, key, steps)
    const xp = xpForDay({ steps, waterMl, mealCount, burned })

    const hasNewData = kcal > 0 || waterMl > 0 || steps > 0 || burned > 0 || xp > 0
    const hasOldData = hist && (hist.kcal > 0 || hist.waterMl > 0 || hist.steps > 0 || hist.burned > 0 || hist.xp > 0)
    if (!hasNewData && !hasOldData) return
    useHistoryStore.getState().record(key, {
      kcal: Math.max(hist.kcal || 0, kcal),
      waterMl: Math.max(hist.waterMl || 0, waterMl),
      steps: Math.max(hist.steps || 0, steps),
      burned: Math.max(hist.burned || 0, burned),
      xp: Math.max(hist.xp || 0, xp),
    })
  } catch {}
}

export function checkDayRollover() {

  if (!useFoodStore.persist.hasHydrated()) return false
  if (!useActivityStore.persist.hasHydrated()) return false
  if (!useHistoryStore.persist.hasHydrated()) return false
  if (!useExerciseStore.persist.hasHydrated()) return false

  const key = dayKeyOf()
  const food = useFoodStore.getState()
  const act = useActivityStore.getState()
  if (food.dayKey === key && act.dayKey === key) return false

  archiveOutgoingDay(act.dayKey || food.dayKey, food, act)

  useFoodStore.getState().rollDay(key)
  useActivityStore.getState().rollDay(key)
  return true
}

export function startRolloverWatcher() {

  checkDayRollover()

  const offFood = useFoodStore.persist.onFinishHydration(() => checkDayRollover())
  const offAct = useActivityStore.persist.onFinishHydration(() => checkDayRollover())
  const offHist = useHistoryStore.persist.onFinishHydration(() => checkDayRollover())
  const offEx = useExerciseStore.persist.onFinishHydration(() => checkDayRollover())

  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      checkDayRollover()

      try {
        useProStore.getState().refresh()
      } catch {}
    }
  })

  const timer = setInterval(() => {
    checkDayRollover()
    try {
      useProStore.getState().refresh()
    } catch {}
  }, 60 * 1000)

  return () => {
    offFood()
    offAct()
    offHist()
    offEx()
    sub.remove()
    clearInterval(timer)
  }
}
