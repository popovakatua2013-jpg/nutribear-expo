

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { FREE_LIMITS } from '@/lib/entitlements'

export function todayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`
}

export function aiRemaining(state, kind, pro) {
  if (pro) return Infinity
  if (!FREE_LIMITS[kind]) return Infinity
  const day = todayKey()
  const used = state && state.day === day ? state[kind] || 0 : 0
  return Math.max(0, FREE_LIMITS[kind] - used)
}

const ZERO = { chat: 0, photo: 0, voice: 0 }

export const useAiUsageStore = create(
  persist(
    (set, get) => ({
      day: todayKey(),
      chat: 0,
      photo: 0,
      voice: 0,

      rollIfNeeded: () =>
        set((s) =>
          s.day === todayKey()
            ? s
            : { day: todayKey(), chat: 0, photo: 0, voice: 0 }
        ),

      canUse: (kind, pro) => {
        get().rollIfNeeded()
        return aiRemaining(get(), kind, pro) > 0
      },

      record: (kind) =>
        set((s) => {
          const day = todayKey()
          const cur = s.day === day ? { chat: s.chat || 0, photo: s.photo || 0, voice: s.voice || 0 } : { ...ZERO }
          cur[kind] = (cur[kind] || 0) + 1
          return { day, ...cur }
        }),
    }),
    {
      name: 'nutribear-ai-usage-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),

      onRehydrateStorage: () => (state) => {
        try {
          state?.rollIfNeeded?.()
        } catch {}
      },
    }
  )
)
