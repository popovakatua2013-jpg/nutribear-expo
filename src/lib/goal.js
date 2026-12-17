

import { bmrMifflin, tdeeKcal, tdeeMult } from '@/lib/data/bmi'
import { getDailyTarget } from '@/lib/data/goals'

export const AT_GOAL_EPS = 0.05

export const WEIGH_NUDGE_DAYS = 7

const DAY_MS = 24 * 60 * 60 * 1000

export function isAtGoal(weightKg, goalKg) {
  return goalKg != null && Math.abs(weightKg - goalKg) < AT_GOAL_EPS
}

export function daysSince(iso, now = Date.now()) {
  const t = new Date(iso).getTime()
  if (!Number.isFinite(t)) return Infinity
  return Math.max(0, Math.floor((now - t) / DAY_MS))
}

export function goalRewardAfterSave({
  prevGoal,
  prevReachedAt,
  prevWeight,
  weight,
  weightChanged,
  goalKg,
}) {
  const goal = goalKg === undefined ? prevGoal : goalKg
  const wasReached = isAtGoal(prevWeight, prevGoal)

  if (goalKg !== undefined) {
    const reachedNow = isAtGoal(weight, goal)
    return {
      reachedAt: reachedNow ? new Date().toISOString() : null,
      celebrate: reachedNow && !wasReached,
    }
  }

  if (weightChanged && !wasReached && isAtGoal(weight, goal)) {
    return { reachedAt: new Date().toISOString(), celebrate: true }
  }

  return { reachedAt: undefined, celebrate: false }
}

export function recommendedKcal({
  sex,
  age,
  heightCm,
  weightKg,
  activityId,
  goalId,
  paceKgPerWeek = 0.5,
  workouts = null,
  noDeficit = false,
}) {
  const bmr = bmrMifflin(sex, age, heightCm, weightKg)
  const tdee = tdeeKcal(bmr, tdeeMult(activityId, workouts))
  const floor = sex === 'male' ? 1500 : 1200
  const delta = noDeficit ? 0 : kcalDelta(goalId, paceKgPerWeek, tdee)
  return Math.max(Math.round(tdee + delta), floor)
}

export function clampPace(pace) {
  return Math.max(0.1, Math.min(1.5, Number(pace) || 0.5))
}

export function kcalDelta(goalId, pace, tdee) {
  if (goalId !== 'lose' && goalId !== 'cut' && goalId !== 'gain') return 0
  const delta = Math.round((clampPace(pace) * 7700) / 7)
  if (goalId === 'gain') return Math.min(delta, Math.round(tdee * 0.15))
  return -delta
}

export function supportSwitchPlan({ goalId, hasBio, sex, age, heightCm, weightKg, activityId }) {
  if (goalId !== 'lose' && goalId !== 'cut' && goalId !== 'gain') return null
  if (hasBio) {
    return {
      kcal: recommendedKcal({ sex, age, heightCm, weightKg, activityId, goalId: 'maintain' }),
      personal: true,
    }
  }
  return { kcal: getDailyTarget('maintain'), personal: false }
}
