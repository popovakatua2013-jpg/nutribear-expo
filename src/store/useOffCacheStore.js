

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

const MAX_ENTRIES = 100

export const useOffCacheStore = create(
  persist(
    (set, get) => ({

      cache: {},

      get: (key) => {
        const entry = get().cache[key]
        if (!entry) return null

        set({ cache: { ...get().cache, [key]: { ...entry, ts: Date.now() } } })
        return entry.items
      },

      set: (key, items) => {
        const cache = { ...get().cache }
        cache[key] = { items, ts: Date.now() }
        const keys = Object.keys(cache)
        if (keys.length > MAX_ENTRIES) {

          keys
            .sort((a, b) => cache[a].ts - cache[b].ts)
            .slice(0, keys.length - MAX_ENTRIES)
            .forEach((k) => delete cache[k])
        }
        set({ cache })
      },

      clear: () => set({ cache: {} }),
    }),
    {
      name: 'nutribear-off-cache-v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ cache: s.cache }),
    }
  )
)

import { searchOpenFoodFacts, getFoodByBarcode } from '@/lib/off-search'

export async function searchOFFCached(query, opts) {
  const key = `q:${(query || '').trim().toLowerCase()}`
  const cached = useOffCacheStore.getState().get(key)
  if (cached) return cached
  const items = await searchOpenFoodFacts(query, opts)
  if (items.length > 0) {
    useOffCacheStore.getState().set(key, items)
  }
  return items
}

export async function getBarcodeCached(code, opts) {
  const key = `b:${String(code).replace(/\D/g, '')}`
  const cached = useOffCacheStore.getState().get(key)
  if (cached) return cached
  const item = await getFoodByBarcode(code, opts)
  if (item) {
    useOffCacheStore.getState().set(key, item)
  }
  return item
}
