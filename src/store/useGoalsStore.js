

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { GOALS } from '@/lib/data/goals'

export const DEFAULT_GOALS = {
  kcal: 2180,
  waterMl: 2000,
  steps: 7000,
  minutes: 60,
  burnKcal: 300,
  sleepMin: 420,

  countBurned: false,

  macroNorms: { p: 0, f: 0, c: 0, fib: 0 },
}

export const useGoalsStore = create(
  persist(
    (set) => ({
      goals: DEFAULT_GOALS,

      setGoals: (patch) =>
        set((state) => ({ goals: { ...state.goals, ...patch } })),

      applyPreset: (goalId) => {
        const preset = GOALS.find((g) => g.id === goalId) || GOALS[1]
        const kcal = Object.values(preset.targets).reduce((s, n) => s + n, 0)
        set((state) => ({ goals: { ...state.goals, kcal } }))
      },

      reset: () => set({ goals: DEFAULT_GOALS }),
    }),
    {
      name: 'nutribear-goals-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ goals: state.goals }),

      merge: (persisted, current) => ({
        ...current,
        ...persisted,
        goals: { ...current.goals, ...(persisted?.goals || {}) },
      }),
    }
  )
)
