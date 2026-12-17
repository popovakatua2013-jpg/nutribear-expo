

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export const FASTING_MIN_LAP_MS = 120000

export const WINDOW_HOURS_MIN = 1
export const WINDOW_HOURS_MAX = 23

export function clampWindowHours(h) {
  const n = Math.round(Number(h) || 0)
  return Math.min(WINDOW_HOURS_MAX, Math.max(WINDOW_HOURS_MIN, n))
}

export const useFastingStore = create(
  persist(
    (set, get) => ({
      windowStart: 10,
      windowHours: 8,
      fastHours: null,
      startedAt: null,
      laps: [],

      setWindowStart: (h) => set({ windowStart: h }),
      setWindowHours: (h) => set({ windowHours: h }),

      start: () =>
        set((s) => ({ startedAt: Date.now(), fastHours: 24 - s.windowHours })),

      completeAtGoal: () => {
        const s = get()
        if (!s.startedAt) return false
        const goal = (s.fastHours || 24 - s.windowHours) * 3600000
        if (goal <= 0 || Date.now() - s.startedAt < goal) return false
        const to = Date.now()

        const laps =
          to - s.startedAt >= FASTING_MIN_LAP_MS
            ? [{ from: s.startedAt, to }, ...s.laps].slice(0, 30)
            : s.laps
        set({ laps, startedAt: null, fastHours: null })
        return true
      },

      stop: () =>
        set((s) => {
          if (!s.startedAt) return { startedAt: null, fastHours: null }
          const to = Date.now()

          const laps =
            to - s.startedAt >= FASTING_MIN_LAP_MS
              ? [{ from: s.startedAt, to }, ...s.laps].slice(0, 30)
              : s.laps
          return { laps, startedAt: null, fastHours: null }
        }),
    }),
    {
      name: 'nutribear-fasting-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        windowStart: s.windowStart,
        windowHours: s.windowHours,
        fastHours: s.fastHours,
        startedAt: s.startedAt,
        laps: s.laps,
      }),
    }
  )
)
