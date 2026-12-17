

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { makeId } from '@/lib/format'

export const useProgressPhotosStore = create(
  persist(
    (set) => ({
      items: [],

      addPhoto: (uri) =>
        set((s) => ({
          items: [
            { id: makeId(), date: new Date().toISOString(), uri },
            ...s.items,
          ],
        })),

      removePhoto: (id) =>
        set((s) => ({ items: s.items.filter((p) => p.id !== id) })),

      clearPhotos: () => set({ items: [] }),
    }),
    {
      name: 'nutribear-photos-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ items: s.items }),
    }
  )
)
