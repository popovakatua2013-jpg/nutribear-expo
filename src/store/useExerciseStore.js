

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { makeId } from '@/lib/format'
import { dayKeyOf, useHistoryStore } from './useHistoryStore'
import { KCAL_PER_STEP } from '@/lib/data/activity'
import { metFromKcal } from '@/lib/data/exercises'

export const todayKey = dayKeyOf

const MAX_LOG_DAYS = 210

function pruneLogs(logs) {
  const keys = Object.keys(logs).sort()
  if (keys.length <= MAX_LOG_DAYS) return logs
  const next = { ...logs }
  for (const k of keys.slice(0, keys.length - MAX_LOG_DAYS)) delete next[k]
  return next
}

export const useExerciseStore = create(
  persist(
    (set) => ({

      logs: {},

      custom: [],

      addLog: (dayKey, entry) =>
        set((s) => ({
          logs: pruneLogs({
            ...s.logs,
            [dayKey]: [
              { id: makeId(), ...entry },
              ...(s.logs[dayKey] || []),
            ],
          }),
        })),

      updateLog: (dayKey, id, patch) =>
        set((s) => ({
          logs: {
            ...s.logs,
            [dayKey]: (s.logs[dayKey] || []).map((e) =>
              e.id === id ? { ...e, ...patch } : e
            ),
          },
        })),

      removeLog: (dayKey, id) =>
        set((s) => ({
          logs: {
            ...s.logs,
            [dayKey]: (s.logs[dayKey] || []).filter((e) => e.id !== id),
          },
        })),

      addCustom: (ex) =>
        set((s) => ({ custom: [...s.custom.filter((c) => c.id !== ex.id), ex] })),

      updateCustom: (id, patch) =>
        set((s) => ({
          custom: s.custom.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),

      removeCustom: (id) =>
        set((s) => ({ custom: s.custom.filter((c) => c.id !== id) })),
    }),
    {
      name: 'nutribear-exercise-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ logs: s.logs, custom: s.custom }),

      onRehydrateStorage: () => (state) => {
        if (state && state.logs) useExerciseStore.setState({ logs: pruneLogs(state.logs) })
      },
    }
  )
)

export function dayBurned(logs, key) {

  const list = (logs && logs[key]) || []
  return list.reduce((sum, e) => sum + (Number(e.kcal) || 0), 0)
}

export function totalBurned(logs, key, steps) {
  return dayBurned(logs, key) + Math.round((steps || 0) * KCAL_PER_STEP)
}

export function syncHistoryBurned(dayKey) {
  try {
    const logs = useExerciseStore.getState().logs
    const hist = useHistoryStore.getState().days[dayKey] || {}
    const burned = totalBurned(logs, dayKey, hist.steps || 0)

    if (!useHistoryStore.getState().days[dayKey] && !burned) return
    useHistoryStore.getState().record(dayKey, {
      burned: Math.max(hist.burned || 0, Math.round(burned)),
    })
  } catch {}
}

export function calibrateCustomFromKcal(exId, kcal, minutes, weightKg) {
  const ex = useExerciseStore.getState().custom.find((c) => c.id === exId)
  if (!ex) return null
  const met = metFromKcal(kcal, weightKg, minutes)
  if (met === null || met < 1 || met > 25) return null
  const rounded = Math.round(met * 100) / 100
  const old = Number(ex.met) || 0
  if (old > 0 && Math.abs(rounded - old) / old < 0.02) return null
  useExerciseStore.setState({
    custom: useExerciseStore
      .getState()
      .custom.map((c) => (c.id === exId ? { ...c, met: rounded } : c)),
  })
  return rounded
}
