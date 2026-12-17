

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { secureStorage } from '@/lib/secure-storage'
import { makeId } from '@/lib/format'

export const BASE_MEASUREMENTS = [
  { key: 'chest', label: 'Грудь', color: '#A78BFA' },
  { key: 'waist', label: 'Талия', color: '#F87171', slimGood: true },
  { key: 'belly', label: 'Живот', color: '#FB923C', slimGood: true },
  { key: 'glutes', label: 'Попа', color: '#F472B6' },
  { key: 'hips', label: 'Бёдра', color: '#38BDF8' },
]

export const useProfileStore = create(
  persist(
    (set) => ({
      name: '',
      sex: 'female',
      age: 30,
      heightCm: 175,
      weightKg: 75,
      activityId: 'light',
      hasBio: false,
      goalWeightKg: null,
      goalReachedAt: null,
      weights: [],

      measurements: {},

      customMeasurements: [],

      hiddenMeasurements: [],
      lastBmiCat: null,

      setProfile: (patch) =>
        set((s) => ({
          ...s,
          ...patch,
        })),

      setLastBmiCat: (cat) => set({ lastBmiCat: cat }),

      addWeight: (kg) => {
        const safe = Math.round(Number(kg) * 10) / 10
        if (!Number.isFinite(safe) || safe < 25 || safe > 300) return
        set((s) => ({
          weightKg: safe,
          weights: [
            { id: makeId(), date: new Date().toISOString(), kg: safe },
            ...s.weights,
          ],
        }))
      },

      updateWeight: (id, kg) =>
        set((s) => {
          const safe = Math.round(Number(kg) * 10) / 10
          if (!Number.isFinite(safe) || safe < 25 || safe > 300) return {}
          if (!s.weights.some((w) => w.id === id)) return {}
          const weights = s.weights.map((w) => (w.id === id ? { ...w, kg: safe } : w))
          const isTop = s.weights[0] && s.weights[0].id === id
          return { weights, weightKg: isTop ? safe : s.weightKg }
        }),

      removeWeight: (id) =>
        set((s) => {
          const wasTop = s.weights[0] && s.weights[0].id === id
          const weights = s.weights.filter((w) => w.id !== id)
          return {
            weights,
            weightKg: wasTop && weights[0] ? weights[0].kg : s.weightKg,
          }
        }),

      addMeasurement: (key, cm) => {
        const safe = Math.round(Number(cm) * 10) / 10
        if (!key || !Number.isFinite(safe) || safe < 20 || safe > 300) return null
        const entry = { id: makeId(), date: new Date().toISOString(), cm: safe }
        set((s) => ({
          measurements: { ...s.measurements, [key]: [entry, ...(s.measurements[key] || [])] },
        }))
        return entry
      },

      updateMeasurement: (key, id, cm) => {
        const safe = Math.round(Number(cm) * 10) / 10
        if (!key || !Number.isFinite(safe) || safe < 20 || safe > 300) return false
        let found = false
        set((s) => ({
          measurements: {
            ...s.measurements,
            [key]: (s.measurements[key] || []).map((m) => {
              if (m.id !== id) return m
              found = true
              return { ...m, cm: safe }
            }),
          },
        }))
        return found
      },

      removeMeasurement: (key, id) => {
        let removed = false
        set((s) => {
          const list = s.measurements[key] || []
          if (!list.some((m) => m.id === id)) return {}
          removed = true
          const next = list.filter((m) => m.id !== id)
          const measurements = { ...s.measurements }
          if (next.length) measurements[key] = next
          else delete measurements[key]
          return { measurements }
        })
        return removed
      },

      addCustomMeasurement: (name) => {
        const clean = String(name || '').trim().slice(0, 24)
        if (!clean) return null
        const s = useProfileStore.getState()
        const taken = [
          ...BASE_MEASUREMENTS.map((m) => m.label),
          ...s.customMeasurements.map((m) => m.name),
        ].some((n) => n.toLowerCase() === clean.toLowerCase())
        if (taken || s.customMeasurements.length >= 10) return null
        const item = { id: makeId(), name: clean }
        set((st) => ({ customMeasurements: [...st.customMeasurements, item] }))
        return item
      },

      removeCustomMeasurement: (id) => {
        let removed = false
        set((s) => {
          if (!s.customMeasurements.some((m) => m.id === id)) return {}
          removed = true
          const customMeasurements = s.customMeasurements.filter((m) => m.id !== id)
          const measurements = { ...s.measurements }
          delete measurements[id]
          return { customMeasurements, measurements }
        })
        return removed
      },

      setMeasurementHidden: (keys) =>
        set({
          hiddenMeasurements: Array.isArray(keys)
            ? keys.filter((k) => typeof k === 'string')
            : [],
        }),
    }),
    {
      name: 'nutribear-profile-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => secureStorage),
      partialize: (s) => ({
        name: s.name,
        sex: s.sex,
        age: s.age,
        heightCm: s.heightCm,
        weightKg: s.weightKg,
        activityId: s.activityId,
        hasBio: s.hasBio,
        goalWeightKg: s.goalWeightKg,
        goalReachedAt: s.goalReachedAt,
        weights: s.weights,
        measurements: s.measurements,
        customMeasurements: s.customMeasurements,
        hiddenMeasurements: s.hiddenMeasurements,
        lastBmiCat: s.lastBmiCat,
      }),
    }
  )
)
