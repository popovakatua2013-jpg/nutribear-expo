

import { useFoodStore } from '@/store/useFoodStore'
import { useActivityStore, DEFAULT_VESSELS } from '@/store/useActivityStore'
import { useProfileStore } from '@/store/useProfileStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useExerciseStore } from '@/store/useExerciseStore'
import { useFastingStore } from '@/store/useFastingStore'
import { useRecipesStore } from '@/store/useRecipesStore'
import { useUserFoodsStore } from '@/store/useUserFoodsStore'
import { useCombosStore } from '@/store/useCombosStore'
import { useHistoryStore, dayKeyOf } from '@/store/useHistoryStore'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { useCycleStore, normLength, normBleed } from '@/store/useCycleStore'
import { useMealPlanStore } from '@/store/useMealPlanStore'
import { useShoppingStore } from '@/store/useShoppingStore'
import { restorePhotos } from '@/lib/photos'

const MEAL_KEYS = { breakfast: [], lunch: [], dinner: [], snack: [] }
const MEALS_DEFAULT = { enabled: false, breakfast: '08:30', lunch: '13:00', dinner: '19:00' }
const WEIGH_DEFAULT = { enabled: false, weekday: 5, time: '09:00' }

const EXERCISE_DEFAULT = { enabled: false, time: '18:00' }

const BMI_CATS = new Set(['low', 'norm', 'over', 'obese1', 'obese2'])

const ACTIVITY_IDS = new Set(['sedentary', 'light', 'moderate', 'high', 'athlete'])

const obj = (v, fb = {}) => (v && typeof v === 'object' && !Array.isArray(v) ? v : fb)

const arr = (v, fb = []) => (Array.isArray(v) ? v : fb)

const num = (v, fb = 0) => (Number.isFinite(Number(v)) ? Number(v) : fb)

export async function applyBackup(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Это не файл копии')
  }
  if (data.app !== 'NutriBear') {
    throw new Error('Это копия другого приложения или повреждённый файл')
  }

  await restorePhotos(data.photos)

  const food = obj(data.food)
  useFoodStore.setState({
    goal: food.goal || 'maintain',
    entries: obj(food.entries, MEAL_KEYS),
    customMeals: arr(food.customMeals),
    history: arr(food.history),
    dayKey: food.dayKey || dayKeyOf(),
  })

  const act = obj(data.activity)
  const rem = obj(act.reminder)
  useActivityStore.setState({
    waterMl: Math.min(6000, Math.max(0, num(act.waterMl))),
    extraSteps: Math.min(50000, Math.max(0, num(act.extraSteps))),
    lastWaterAt: num(act.lastWaterAt),
    waterLog: arr(act.waterLog),
    vessels: arr(act.vessels).length ? act.vessels : DEFAULT_VESSELS,
    reminder: {
      enabled: Boolean(rem.enabled),
      everyMin: Math.min(720, Math.max(5, num(rem.everyMin, 60))),
      lastAt: 0,
      meals: { ...MEALS_DEFAULT, ...obj(rem.meals) },
      weigh: { ...WEIGH_DEFAULT, ...obj(rem.weigh) },

      exercise: {
        enabled: Boolean(rem.exercise?.enabled),
        time: /^\d{1,2}:\d{2}$/.test(String(rem.exercise?.time || ''))
          ? String(rem.exercise.time)
          : EXERCISE_DEFAULT.time,
      },
    },

    pedometerEnabled: Boolean(act.pedometerEnabled),
    healthConnectEnabled: Boolean(act.healthConnectEnabled),
    dayKey: act.dayKey || dayKeyOf(),
  })

  const prof = obj(data.profile)
  useProfileStore.setState({
    name: typeof prof.name === 'string' ? prof.name.slice(0, 24) : '',
    sex: prof.sex === 'male' ? 'male' : 'female',
    age: Math.min(90, Math.max(10, Math.round(num(prof.age, 30)))),
    heightCm: Math.min(250, Math.max(80, num(prof.heightCm, 175))),
    weightKg: Math.min(300, Math.max(25, num(prof.weightKg, 75))),
    activityId: ACTIVITY_IDS.has(prof.activityId) ? prof.activityId : 'light',
    hasBio: Boolean(prof.hasBio),
    goalWeightKg:
      prof.goalWeightKg == null
        ? null
        : Math.min(300, Math.max(25, Math.round(num(prof.goalWeightKg) * 10) / 10)),
    goalReachedAt:
      typeof prof.goalReachedAt === 'string' && prof.goalReachedAt ? prof.goalReachedAt : null,
    weights: arr(prof.weights),

    measurements: obj(prof.measurements),
    customMeasurements: arr(prof.customMeasurements),

    hiddenMeasurements: arr(prof.hiddenMeasurements).filter((k) => typeof k === 'string'),
    lastBmiCat: BMI_CATS.has(prof.lastBmiCat) ? prof.lastBmiCat : null,
  })

  const goals = obj(data.goals)
  if (goals.goals && typeof goals.goals === 'object') {
    useGoalsStore.setState({
      goals: { ...useGoalsStore.getState().goals, ...goals.goals },
    })
  }

  const ex = obj(data.exercise)
  const exClean = { logs: {} }
  if (ex.logs && typeof ex.logs === 'object' && !Array.isArray(ex.logs)) {
    const dayKeys = Object.keys(ex.logs)
      .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
      .sort()
      .slice(-210)
    for (const k of dayKeys) {
      const arr = Array.isArray(ex.logs[k]) ? ex.logs[k] : []
      const cleanArr = arr
        .filter((e) => e && typeof e === 'object')
        .slice(0, 50)
        .map((e) => ({
          id: typeof e.id === 'string' && e.id ? e.id : `r${Math.random().toString(36).slice(2, 10)}`,
          exId: typeof e.exId === 'string' ? e.exId : 'unknown',
          name: typeof e.name === 'string' ? e.name.slice(0, 60) : 'Тренировка',
          emoji: typeof e.emoji === 'string' ? e.emoji.slice(0, 4) : '🏋️',
          minutes: Math.min(600, Math.max(0, Math.round(Number(e.minutes) || 0))),
          kcal: Math.min(5000, Math.max(0, Math.round(Number(e.kcal) || 0))),
          ...(e.manual ? { manual: true } : {}),
        }))
      if (cleanArr.length) exClean.logs[k] = cleanArr
    }
  }
  if (Array.isArray(ex.custom)) {
    exClean.custom = ex.custom
      .filter((c) => c && typeof c === 'object' && typeof c.id === 'string')
      .slice(0, 100)
      .map((c) => ({
        id: c.id,
        name: typeof c.name === 'string' ? c.name.slice(0, 60) : 'Моя тренировка',
        emoji: typeof c.emoji === 'string' ? c.emoji.slice(0, 4) : '💪',
        met: Math.min(25, Math.max(1, Math.round(Number(c.met) * 100) / 100 || 5)),
      }))
  }

  if (Object.keys(exClean.logs).length || exClean.custom !== undefined) {
    const patch = {}
    if (Object.keys(exClean.logs).length) patch.logs = exClean.logs
    if (exClean.custom !== undefined) patch.custom = exClean.custom
    useExerciseStore.setState(patch)
  }

  const simple = [
    [useFastingStore, data.fasting],
    [useRecipesStore, data.recipes],
    [useUserFoodsStore, data.userFoods],
    [useCombosStore, data.combos],
    [useHistoryStore, data.history],
  ]
  for (const [store, payload] of simple) {
    const src = obj(payload)
    const clean = {}
    for (const [k, v] of Object.entries(src)) {
      if (typeof v !== 'function') clean[k] = v
    }
    if (Object.keys(clean).length) store.setState(clean)
  }

  const ui = obj(data.uiPrefs)
  useUiPrefsStore.setState({
    expanded: obj(ui.expanded),
    haptics: ui.haptics === undefined ? true : Boolean(ui.haptics),
    weighNudgeDays: [5, 7, 10].includes(ui.weighNudgeDays) ? ui.weighNudgeDays : 7,
  })

  const cy = obj(data.cycle)
  const cyStart =
    typeof cy.lastStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(cy.lastStart)
      ? cy.lastStart
      : null
  const cyHistory = arr(cy.history)
    .filter((r) => r && typeof r.start === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.start))
    .slice(0, 12)
  useCycleStore.setState({
    enabled: Boolean(cy.enabled) && Boolean(cyStart),
    lastStart: cyStart,
    length: normLength(cy.length),
    bleed: normBleed(cy.bleed),
    history: cyHistory,
  })

  const mp = obj(data.mealPlan)
  if (mp.plans && typeof mp.plans === 'object' && !Array.isArray(mp.plans)) {
    const cleanPlans = {}
    for (const [wk, week] of Object.entries(mp.plans)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(wk)) continue
      if (!week || typeof week !== 'object' || Array.isArray(week)) continue
      cleanPlans[wk] = week
    }
    useMealPlanStore.setState({ plans: cleanPlans })
  }
  const sh = obj(data.shopping)
  if (Array.isArray(sh.items)) {
    const mkId = () => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
    const items = sh.items
      .filter((it) => it && typeof it === 'object' && typeof it.name === 'string' && it.name.trim())
      .slice(0, 200)
      .map((it) => ({
        id: typeof it.id === 'string' && it.id ? it.id : mkId(),
        name: it.name.slice(0, 80),
        done: Boolean(it.done),
        qty: Math.min(99, Math.max(1, Math.round(Number(it.qty) || 1))),
        category: typeof it.category === 'string' && it.category ? it.category : null,
        createdAt: Number(it.createdAt) || Date.now(),
      }))
    useShoppingStore.setState({ items })
  }

  return true
}
