

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export const DEFAULT_ANSWERS = {
  units: 'metric',
  sex: 'female',
  age: '',
  heightCm: '',
  weightKg: '',
  goalId: null,
  targetWeightKg: '',
  pace: 0.5,
  why: [],
  activity: null,
  stepsDay: '5-8',
  workouts: '0',
  dietType: 'classic',
  allergies: [],
  mealsDay: '3+2',
  cooking: 'home',
  night: 'no',
  stress: 'no',
  waterDay: '6-8',
  alcohol: 'no',
  dietsTried: 'no',
  sleep: 'good',
  special: [],
}

const DEFAULT_STATE = {
  status: 'idle',
  step: 0,
  answers: DEFAULT_ANSWERS,
  plan: null,
  account: { email: '', provider: '' },
  permissions: { push: 'unknown', health: false, camera: 'unknown' },
  sync: { gfit: false, ahealth: false, pedometer: true },

  consent: { pd: false, health: false, crossBorder: false, policy: false },
}

export const useOnboardingStore = create(
  persist(
    (set) => ({
      ...DEFAULT_STATE,

      patchAnswers: (patch) =>
        set((s) => ({ answers: { ...s.answers, ...patch } })),

      setStep: (step) => set({ step }),

      savePlan: (plan) => set({ plan }),

      setAccount: (patch) =>
        set((s) => ({ account: { ...s.account, ...patch } })),

      setPermission: (key, value) =>
        set((s) => ({ permissions: { ...s.permissions, [key]: value } })),

      toggleSync: (key) =>
        set((s) => ({ sync: { ...s.sync, [key]: !s.sync[key] } })),

      toggleConsent: (key) =>
        set((s) => ({
          consent: { ...s.consent, [key]: !s.consent?.[key] },
        })),

      finish: (patch = {}) => set({ status: 'done', ...patch }),

      reset: () => set({ ...DEFAULT_STATE }),
    }),
    {
      name: 'nutribear-onboarding-v1',
      version: 2,

      migrate: (state, fromVersion) => {
        if (!state) return state
        const next = { ...state }
        if (!next.consent) {
          next.consent = {
            pd: false,
            health: false,
            crossBorder: false,
            policy: false,
          }
        }
        return next
      },
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        status: s.status,
        step: s.step,
        answers: s.answers,
        plan: s.plan,
        account: s.account,
        permissions: s.permissions,
        sync: s.sync,
        consent: s.consent,
      }),
    }
  )
)
