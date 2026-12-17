

import { useFoodStore } from '@/store/useFoodStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { getDailyTarget } from './goals'

export function applyGoalChoice(goalId, kcalOverride) {
  const kcal =
    kcalOverride != null && Number.isFinite(Number(kcalOverride))
      ? Math.round(Number(kcalOverride))
      : getDailyTarget(goalId)
  useFoodStore.getState().setGoal(goalId)
  useGoalsStore.getState().setGoals({ kcal })
}
