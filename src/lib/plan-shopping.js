

import { MEAL_IDS } from '@/store/useMealPlanStore'
import { guessCategory, normName } from '@/store/useShoppingStore'

export function planToShopping(plan) {
  const byName = new Map()
  for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
    const day = plan?.[dayIdx]
    if (!day) continue
    for (const mealId of MEAL_IDS) {
      for (const it of day[mealId] || []) {
        const key = normName(it.name)
        if (!key) continue
        const cur = byName.get(key)
        if (cur) cur.qty += 1
        else byName.set(key, { name: it.name, qty: 1 })
      }
    }
  }
  return [...byName.values()].map((x) => ({ ...x, category: guessCategory(x.name) }))
}
