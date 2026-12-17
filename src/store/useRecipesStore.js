

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { makeId } from '@/lib/format'

const per100 = (total, grams) => {
  const g = Number(grams)

  if (!(g > 0)) return 0
  return Math.round(((Number(total) || 0) / g) * 1000) / 10
}

const servingsOf = (v) => {
  const n = Math.round(Number(v) || 1)
  return Math.max(1, Math.min(24, n))
}

export function gramsPerServing(r) {
  const servings = servingsOf(r && r.servings)
  if (!r || !r.grams) return 0
  return Math.max(1, Math.round(r.grams / servings))
}

export const useRecipesStore = create(
  persist(
    (set) => ({

      items: [],

      add: ({ name, grams, totalKcal, totalP, totalF, totalC, servings, photo }) =>
        set((state) => ({
          items: [
            {
              id: `recipe-${makeId()}`,
              name,
              grams,
              servings: servingsOf(servings),
              photo: photo || undefined,
              kcal100: Math.max(1, per100(totalKcal, grams)),
              p100: totalP ? per100(totalP, grams) : undefined,
              f100: totalF ? per100(totalF, grams) : undefined,
              c100: totalC ? per100(totalC, grams) : undefined,
              createdAt: Date.now(),
            },
            ...state.items,
          ],
        })),

      remove: (id) =>
        set((state) => ({ items: state.items.filter((r) => r.id !== id) })),

      update: (id, data) =>
        set((state) => ({
          items: state.items.map((r) =>
            r.id === id
              ? {
                  ...r,
                  name: data.name,
                  grams: data.grams,
                  servings: servingsOf(data.servings),
                  photo: data.photo === undefined ? r.photo : data.photo || undefined,
                  kcal100: Math.max(1, per100(data.totalKcal, data.grams)),
                  p100: data.totalP ? per100(data.totalP, data.grams) : undefined,
                  f100: data.totalF ? per100(data.totalF, data.grams) : undefined,
                  c100: data.totalC ? per100(data.totalC, data.grams) : undefined,
                }
              : r
          ),
        })),
    }),
    {
      name: 'nutribear-recipes-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ items: s.items }),
    }
  )
)
