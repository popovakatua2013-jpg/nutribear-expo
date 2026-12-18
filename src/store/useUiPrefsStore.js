

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { THEME_ORDER, DEFAULT_THEME_ID } from '@/lib/themes'

export const useUiPrefsStore = create(
  persist(
    (set) => ({
      expanded: {},
      haptics: true,

      themeId: DEFAULT_THEME_ID,
      weighNudgeDays: 7,

      weighNudgeOn: true,

      weighNudgeDismissedAt: null,

      weightGoalCelebrationDismissed: null,

      bmiAdviceHidden: false,

      orgHintDone: false,

      tipHiddenDay: null,

      insightHiddenDay: null,

      closedHints: {},

      photoGuideSeen: false,

      barcodeGuideSeen: false,
      labelGuideSeen: false,

      lastGrams: {},

      rateAsked: false,

      ratePostponedAt: null,

      setExpanded: (key, value) =>
        set((s) => ({ expanded: { ...s.expanded, [key]: !!value } })),

      setHaptics: (value) => set({ haptics: !!value }),

      setTheme: (id) => set({ themeId: THEME_ORDER.includes(id) ? id : DEFAULT_THEME_ID }),

      setWeighNudgeOn: (value) => set({ weighNudgeOn: !!value }),

      setWeighNudgeDays: (n) =>
        set({ weighNudgeDays: [5, 7, 10].includes(n) ? n : 7 }),

      dismissWeighNudge: (weightDate) => set({ weighNudgeDismissedAt: weightDate }),

      dismissWeightGoalCelebration: (key) =>
        set({ weightGoalCelebrationDismissed: key }),

      setBmiAdviceHidden: (value) => set({ bmiAdviceHidden: !!value }),

      setOrgHintDone: (value) => set({ orgHintDone: !!value }),

      dismissTipOfDay: (dayKey) => set({ tipHiddenDay: dayKey }),

      dismissInsight: (dayKey) => set({ insightHiddenDay: dayKey }),

      closeHint: (id) =>
        set((s) => ({ closedHints: { ...s.closedHints, [id]: true } })),

      setPhotoGuideSeen: (value) => set({ photoGuideSeen: !!value }),

      setBarcodeGuideSeen: (value) => set({ barcodeGuideSeen: !!value }),

      setLabelGuideSeen: (value) => set({ labelGuideSeen: !!value }),

      setLastGrams: (foodId, grams) => {
        const g = Math.round(Number(grams) || 0)
        if (!foodId || !(g > 0)) return
        set((s) => ({ lastGrams: { ...s.lastGrams, [foodId]: g } }))
      },

      setRateAsked: (value) => set({ rateAsked: !!value }),

      postponeRate: (dayKey) =>
        set({ ratePostponedAt: typeof dayKey === 'string' ? dayKey.slice(0, 10) : null }),
    }),
    {
      name: 'nutribear-ui-prefs-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)
