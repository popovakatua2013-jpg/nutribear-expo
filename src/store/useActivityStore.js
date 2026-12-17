

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { makeId } from '@/lib/format'
import { dayKeyOf } from './useHistoryStore'

export const DEFAULT_VESSELS = [
  { id: 'glass', label: 'Стакан', ml: 250 },
  { id: 'mug', label: 'Кружка', ml: 300 },
  { id: 'bottle', label: 'Бутылка', ml: 500 },
  { id: 'jug', label: 'Кувшин', ml: 700 },
]

const nowTime = () =>
  new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

const OLD_DEFAULT = DEFAULT_VESSELS.slice(0, 3)

export const selectTotalSteps = (s) =>
  Math.max(0, Math.round((s.pedometerSteps || 0) + (s.extraSteps || 0)))

export const useActivityStore = create(
  persist(
    (set) => ({
      waterMl: 0,
      extraSteps: 0,
      lastWaterAt: 0,

      waterLog: [],

      vessels: DEFAULT_VESSELS,

      reminder: {
        enabled: false,
        everyMin: 60,
        lastAt: 0,
        meals: { enabled: false, breakfast: '08:30', lunch: '13:00', dinner: '19:00', style: 'bear' },
        weigh: { enabled: false, weekday: 5, time: '09:00' },
        exercise: { enabled: false, time: '18:00' },
        sleep: { enabled: false, time: '22:30' },
      },

      pedometerEnabled: false,
      pedometerSteps: 0,

      healthConnectEnabled: false,

      dayKey: dayKeyOf(),

      setVessels: (vessels) => set({ vessels }),
      setReminder: (patch) => set((s) => ({ reminder: { ...s.reminder, ...patch } })),
      setPedometerEnabled: (v) => set({ pedometerEnabled: Boolean(v) }),
      setHealthConnectEnabled: (v) => set({ healthConnectEnabled: Boolean(v) }),

      addWater: (ml, time) => {
        const safeMl = Math.max(1, Math.round(Number(ml) || 0))
        const id = makeId()
        const at = Date.now()
        set((s) => ({
          waterMl: Math.min(6000, s.waterMl + safeMl),
          lastWaterAt: at,
          waterLog: [
            { id, ml: safeMl, time: time || nowTime(), at },
            ...s.waterLog,
          ].slice(0, 60),
        }))
        return id
      },

      removeWaterLog: (id) =>
        set((s) => {
          const gone = s.waterLog.find((w) => w.id === id)
          return {
            waterLog: s.waterLog.filter((w) => w.id !== id),
            waterMl: gone ? Math.max(0, s.waterMl - gone.ml) : s.waterMl,
          }
        }),

      editWaterLog: (id, patch) =>
        set((s) => {
          const old = s.waterLog.find((w) => w.id === id)
          if (!old) return {}
          const ml = Math.max(1, Math.round(Number(patch.ml) || old.ml))
          const time = patch.time || old.time
          const delta = ml - old.ml
          return {
            waterMl: Math.min(6000, Math.max(0, s.waterMl + delta)),
            waterLog: s.waterLog.map((w) => (w.id === id ? { ...w, ml, time } : w)),
          }
        }),

      addSteps: (n) => {

        const v = Number(n)
        const add = Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0
        set((s) => ({ extraSteps: Math.min(50000, s.extraSteps + add) }))
      },

      subtractSteps: (n) => {
        const v = Number(n)
        const sub = Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0
        set((s) => ({ extraSteps: Math.max(0, s.extraSteps - sub) }))
      },

      resetToday: () =>
        set({
          waterMl: 0,
          extraSteps: 0,
          lastWaterAt: Date.now(),
          waterLog: [],
          pedometerSteps: 0,
          dayKey: dayKeyOf(),
        }),

      rollDay: (key) =>
        set((s) => {
          if (s.dayKey === key) return {}
          if (!s.dayKey) return { dayKey: key }
          return {
            waterMl: 0,
            extraSteps: 0,
            waterLog: [],
            lastWaterAt: 0,
            pedometerSteps: 0,
            dayKey: key,
          }
        }),
    }),
    {
      name: 'nutribear-activity-v1',
      version: 6,
      storage: createJSONStorage(() => AsyncStorage),

      migrate: (state, version) => {
        if (version < 1 && state && Array.isArray(state.vessels)) {
          const isOld =
            state.vessels.length === OLD_DEFAULT.length &&
            state.vessels.every(
              (v, i) => v && v.id === OLD_DEFAULT[i].id && v.ml === OLD_DEFAULT[i].ml
            )
          if (isOld) state.vessels = DEFAULT_VESSELS
        }
        if (version < 2 && state && state.reminder && !state.reminder.meals) {
          state.reminder.meals = {
            enabled: false,
            breakfast: '08:30',
            lunch: '13:00',
            dinner: '19:00',
          }
        }
        if (version < 3 && state && state.reminder && !state.reminder.weigh) {
          state.reminder.weigh = { enabled: false, weekday: 5, time: '09:00' }
        }
        if (version < 4 && state && state.reminder?.meals && !state.reminder.meals.style) {

          state.reminder.meals.style = 'bear'
        }
        if (version < 5 && state && state.reminder && !state.reminder.exercise) {
          state.reminder.exercise = { enabled: false, time: '18:00' }
        }
        if (version < 6 && state && state.reminder && !state.reminder.sleep) {
          state.reminder.sleep = { enabled: false, time: '22:30' }
        }
        return state
      },
      partialize: (state) => ({
        waterMl: state.waterMl,
        waterLog: state.waterLog,
        extraSteps: state.extraSteps,
        lastWaterAt: state.lastWaterAt,
        vessels: state.vessels,
        reminder: state.reminder,
        pedometerEnabled: state.pedometerEnabled,
        pedometerSteps: state.pedometerSteps,
        healthConnectEnabled: state.healthConnectEnabled,
        dayKey: state.dayKey,
      }),
    }
  )
)
