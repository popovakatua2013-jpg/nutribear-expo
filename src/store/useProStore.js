

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCompanionStore } from '@/store/useCompanionStore'

const TRIAL_MS = 3 * 24 * 60 * 60 * 1000
const MONTH_MS = 31 * 24 * 60 * 60 * 1000
const YEAR_MS = 366 * 24 * 60 * 60 * 1000

const PLAN_MS = { trial: TRIAL_MS, month: MONTH_MS, year: YEAR_MS, promo: YEAR_MS }

export const PRO_PLANS = [
  { id: 'trial', title: 'Триал 3 дня', price: 'Бесплатно', note: 'все функции Premium' },
  { id: 'month', title: 'Месяц', price: '299 ₽', note: '' },
  { id: 'year', title: 'Год', price: '1 490 ₽', note: 'скидка 50%', best: true },
]

export const useProStore = create(
  persist(
    (set) => ({
      pro: false,
      plan: null,
      activatedAt: null,

      trialUsedAt: null,

      activate: (plan) =>
        set((s) => {
          if (plan === 'trial') {
            const now = Date.now()
            if (!s.trialUsedAt) return { pro: true, plan: 'trial', activatedAt: now, trialUsedAt: now }
            if (now - s.trialUsedAt <= TRIAL_MS) return { pro: true, plan: 'trial', activatedAt: s.trialUsedAt }
            return {}
          }
          return { pro: true, plan, activatedAt: Date.now() }
        }),
      deactivate: () => set({ pro: false, plan: null, activatedAt: null }),

      refresh: () =>
        set((s) => {
          if (!s.pro || !s.activatedAt) return {}
          const ms = PLAN_MS[s.plan]
          if (!ms) return {}
          if (Date.now() - s.activatedAt <= ms) return {}
          try {
            useCompanionStore.getState().enforceTier(false, false)
          } catch {}
          return { pro: false, plan: null, activatedAt: null }
        }),
    }),
    {
      name: 'nutribear-pro-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),

      onRehydrateStorage: () => (state) => {
        try {
          state?.refresh?.()
        } catch {}
      },
    }
  )
)
