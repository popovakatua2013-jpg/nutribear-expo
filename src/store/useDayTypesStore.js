

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export const DAY_TYPE_IDS = ['cycle', 'trip', 'holiday']

export const DEFAULT_DELTAS = { cycle: 100, trip: 250, holiday: 350 }

export const DELTA_MIN = 0
export const DELTA_MAX = 1000
export const DELTA_STEP = 50

const clampDelta = (n) => Math.max(DELTA_MIN, Math.min(DELTA_MAX, Math.round(Number(n) || 0)))

export const useDayTypesStore = create(
  persist(
    (set) => ({

      marks: {},

      deltas: { ...DEFAULT_DELTAS },

      setMark: (dayKey, type) =>
        set((s) => {
          const marks = { ...s.marks }
          if (!dayKey || !DAY_TYPE_IDS.includes(type)) delete marks[dayKey]
          else marks[dayKey] = type
          return { marks }
        }),

      setDelta: (type, kcal) =>
        set((s) => {
          if (!DAY_TYPE_IDS.includes(type)) return {}
          return { deltas: { ...s.deltas, [type]: clampDelta(kcal) } }
        }),

      resetAll: () => set({ marks: {}, deltas: { ...DEFAULT_DELTAS } }),
    }),
    {
      name: 'nutribear-daytypes-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ marks: s.marks, deltas: s.deltas }),
    }
  )
)
