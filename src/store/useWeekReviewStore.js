

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

const MAX_WEEKS = 16

export const useWeekReviewStore = create(
  persist(
    (set, get) => ({
      reviews: {},

      setReview: (weekKey, text, source) =>
        set((state) => {
          const reviews = {
            ...state.reviews,
            [weekKey]: { text: String(text || ''), source, at: Date.now() },
          }

          const keys = Object.keys(reviews)
          if (keys.length > MAX_WEEKS) {
            keys
              .sort((a, b) => (reviews[a]?.at || 0) - (reviews[b]?.at || 0))
              .slice(0, keys.length - MAX_WEEKS)
              .forEach((k) => delete reviews[k])
          }
          return { reviews }
        }),

      removeReview: (weekKey) => {
        if (!get().reviews[weekKey]) return false
        set((state) => {
          const reviews = { ...state.reviews }
          delete reviews[weekKey]
          return { reviews }
        })
        return true
      },
    }),
    {
      name: 'nutribear-week-review',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
)
