

import { getDailyTarget } from './goals'
import { macroNormsFor } from './bju'
import { tdeeMult } from './bmi'
import { kcalDelta } from '@/lib/goal'

const round1 = (v) => Math.round(v * 10) / 10

export const kgToLb = (kg) => round1(kg * 2.20462)
export const lbToKg = (lb) => round1(lb / 2.20462)
export const cmToIn = (cm) => round1(cm / 2.54)
export const inToCm = (inch) => round1(inch * 2.54)

export function calcBmr({ sex, weightKg, heightCm, age }) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return Math.round(sex === 'male' ? base + 5 : base - 161)
}

export function calcTdee(bmr, activityId, workouts) {

  return Math.round(bmr * tdeeMult(activityId, workouts))
}

export function calcPlan(answers) {
  const a = answers
  const noDeficit = a.special.includes('pregnant') || a.special.includes('lactating')

  const hasBio =
    (a.sex === 'female' || a.sex === 'male') &&
    a.age >= 10 && a.age <= 90 &&
    a.heightCm >= 120 && a.heightCm <= 230 &&
    a.weightKg >= 35 && a.weightKg <= 250

  if (!hasBio) {
    const targetKcal = getDailyTarget(a.goalId)
    const norms = macroNormsFor(targetKcal, a.goalId)
    return {
      bmr: null,
      tdee: null,
      targetKcal,
      protein: norms.p,
      fat: norms.f,
      carbs: norms.c,
      dailyDelta: 0,
      deltaLabel: a.goalId === 'gain' ? 'Профицит' : 'Дефицит',
      pace: a.pace,
      weeks: null,
      projection: null,
      preset: true,
    }
  }

  const bmr = calcBmr(a)
  const tdee = calcTdee(bmr, a.activity, a.workouts)

  const dailyDelta = noDeficit ? 0 : kcalDelta(a.goalId, a.pace, tdee)
  const raw = tdee + dailyDelta
  const floor = a.sex === 'female' ? 1200 : 1500
  const targetKcal = Math.max(Math.round(raw), floor)

  const norms = macroNormsFor(targetKcal, a.goalId, a.weightKg)

  const plan = {
    bmr,
    tdee,
    targetKcal,
    protein: norms.p,
    fat: norms.f,
    carbs: norms.c,
    dailyDelta: Math.round(dailyDelta),
    deltaLabel: a.goalId === 'gain' ? 'Профицит' : 'Дефицит',
    pace: a.pace,
  }

  const cur = a.weightKg
  const target = a.targetWeightKg || cur
  const diff = Math.abs(cur - target)
  plan.weeks = diff > 0.1 && a.goalId !== 'maintain' ? Math.ceil(diff / a.pace) : null
  if (plan.weeks) {
    const d = new Date(Date.now() + plan.weeks * 7 * 86400000)
    plan.goalDate = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
  }

  const months = plan.weeks ? Math.max(1, Math.min(12, Math.round(plan.weeks / 4.345))) : 2
  plan.projection = Array.from({ length: months + 1 }, (_, i) => ({
    label: i === 0 ? 'Сейчас' : `${i} мес`,
    kg: round1(cur + (target - cur) * (i / months)),
  }))
  return plan
}

export function planDoneText(plan) {
  if (plan.preset) {
    return 'Данные не заполнены — пока держим среднюю норму для вашей цели. Заполните профиль позже, и мишка посчитает точнее.'
  }
  if (plan.weeks && plan.goalDate) {
    return `При текущем темпе вы достигнете цели к ${plan.goalDate}`
  }
  return 'Ваш план поддерживает текущую форму — двигаемся вместе!'
}
