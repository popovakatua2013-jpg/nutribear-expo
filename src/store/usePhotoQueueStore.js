

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export const MAX_ATTEMPTS = 3

export const RETRY_AFTER_MS = 90_000

export const usePhotoQueueStore = create(
  persist(
    (set, get) => ({

      items: [],

      add: (uri, hint = '') => {
        const u = String(uri || '')
        if (!u) return null

        if (get().items.some((it) => it.uri === u)) return null
        const item = {
          id: `pq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          uri: u,
          hint: String(hint || '').trim().slice(0, 200),
          createdAt: Date.now(),
          attempts: 0,
          nextAttemptAt: 0,
        }
        set((s) => ({ items: [...s.items, item] }))
        return item
      },

      remove: (id) => set((s) => ({ items: s.items.filter((it) => it.id !== id) })),

      markFailed: (id) =>
        set((s) => ({
          items: s.items.map((it) =>
            it.id === id
              ? {
                  ...it,
                  attempts: (it.attempts || 0) + 1,
                  nextAttemptAt: Date.now() + RETRY_AFTER_MS,
                }
              : it
          ),
        })),

      clear: () => set({ items: [] }),
    }),
    {
      name: 'nutribear-photo-queue-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)
