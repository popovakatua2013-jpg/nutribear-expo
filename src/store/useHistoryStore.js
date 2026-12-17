

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export function dayKeyOf(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const EMPTY_DAY = { steps: 0, kcal: 0, waterMl: 0, burned: 0, xp: 0, sleepMin: 0 }

const MAX_DAYS = 210

export const useHistoryStore = create(
  persist(
    (set) => ({
      days: {},

      record: (key, patch) =>
        set((s) => {
          const next = { ...(s.days[key] || EMPTY_DAY) }
          Object.keys(patch || {}).forEach((f) => {
            const v = Math.round(Number(patch[f]))

            if (Number.isFinite(v)) next[f] = Math.max(0, v)
          })
          const days = { ...s.days, [key]: next }

          const keys = Object.keys(days).sort()
          while (keys.length > MAX_DAYS) delete days[keys.shift()]
          return { days }
        }),
    }),
    {
      name: 'nutribear-history-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ days: s.days }),
    }
  )
)
