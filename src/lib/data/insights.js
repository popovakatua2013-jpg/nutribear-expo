

import { macroNormsFor } from './bju'
import { SLEEP_NORM_MIN } from './sleep'

export function insightNorms(goals, goalId, weightKg = null) {
  const g = goals || {}
  const auto = macroNormsFor(g.kcal || 0, goalId, weightKg)
  const norms = g.macroNorms || {}
  return {
    kcal: g.kcal > 0 ? g.kcal : 0,
    waterMl: g.waterMl > 0 ? g.waterMl : 0,
    p: norms.p > 0 ? norms.p : auto.p,
    fib: norms.fib > 0 ? norms.fib : auto.fib,
  }
}

export function weightStands(weights, now = Date.now()) {
  const list = Array.isArray(weights) ? weights.filter((w) => w && Number.isFinite(w.kg)) : []
  if (list.length < 2) return false
  const [a, b] = list
  if (Math.abs(a.kg - b.kg) > 0.3) return false
  const fresh = Math.abs(a.date ? now - new Date(a.date).getTime() : Infinity) <= 14 * 86400000
  return fresh
}

const THREE_DAYS_WORD = 'дня'

export function foodInsight({ rows = [], goals = null, weights = [], goalId = null, weightKg = null }) {
  const norms = insightNorms(goals, goalId, weightKg)

  const nights = rows.filter((r) => r && Number(r.sleepMin) > 0).slice(-3)
  const sleepGoalMin =
    goals && Number(goals.sleepMin) > 0 ? Number(goals.sleepMin) : SLEEP_NORM_MIN
  const sleepLow = nights.length >= 3 && nights.every((r) => Number(r.sleepMin) < sleepGoalMin)

  const led = rows.filter((r) => r && (Number(r.kcal) > 0 || Number(r.waterMl) > 0))

  if (led.length < 3 && nights.length < 3) return null
  const last3 = led.slice(-3)

  const enoughFood = led.length >= 3
  const pLow =
    enoughFood &&
    norms.p > 0 && last3.every((r) => Number(r.p) < norms.p * 0.8)
  const kcalOver =
    enoughFood && norms.kcal > 0 && last3.every((r) => Number(r.kcal) > norms.kcal * 1.15)
  const waterLow =
    enoughFood &&
    norms.waterMl > 0 && last3.every((r) => Number(r.waterMl) < norms.waterMl * 0.5)
  const kcalLow =
    enoughFood &&
    norms.kcal > 0 && last3.every((r) => Number(r.kcal) > 0 && Number(r.kcal) < norms.kcal * 0.7)
  const fibLow =
    enoughFood &&
    norms.fib > 0 && last3.every((r) => Number(r.fib) < norms.fib * 0.6)

  const avgKcal = last3.reduce((s, r) => s + (Number(r.kcal) || 0), 0) / last3.length
  const goalBelowHabit =
    enoughFood &&
    norms.kcal > 0 &&
    last3.every((r) => Number(r.kcal) > norms.kcal) &&
    avgKcal >= norms.kcal * 1.25

  if (pLow) {
    return weightStands(weights)
      ? {
          id: 'protein-low-stall',
          title: 'Мало белка — и вес стоит',
          text: `Уже 3 ${THREE_DAYS_WORD} белка меньше нормы, а вес не двигается. Белок держит сытость и мышцы: добавьте творог, яйца, рыбу или курицу — и вес снова сдвинется.`,
        }
      : {
          id: 'protein-low',
          title: 'Мало белка',
          text: `Белка ниже нормы 3 ${THREE_DAYS_WORD} подряд. Добавьте творог, яйца, рыбу или бобовые — белок держит сытость и помогает весу уходить.`,
        }
  }
  if (sleepLow) {
    const goalH = Math.round((sleepGoalMin / 60) * 10) / 10
    return weightStands(weights)
      ? {
          id: 'sleep-low-stall',
          title: 'Мало сна — и вес стоит',
          text: `3 ночи подряд короче ${goalH} ч, а вес не двигается. Недосып усиливает аппетит и тормозит вес: сегодня лечь пораньше — и организм скажет спасибо.`,
        }
      : {
          id: 'sleep-low',
          title: 'Мало сна',
          text: `3 ночи подряд короче ${goalH} ч. Недосып усиливает голод и подтачивает силы: попробуйте сегодня лечь на час раньше — цель 7–8 часов.`,
        }
  }
  if (goalBelowHabit) {

    return {
      id: 'goal-below-habit',
      title: 'Может, цель слишком низкая?',
      text: `Уже 3 ${THREE_DAYS_WORD} подряд съедено заметно больше цели — похоже, цель ниже вашей обычной калорийности. Пересоберите её в калькуляторе на вкладке «Тело»: честная цель полезнее ежедневного красного перебора.`,
    }
  }
  if (kcalOver) {
    return {
      id: 'kcal-over',
      title: 'Калории выше цели',
      text: `3 ${THREE_DAYS_WORD} подряд выше цели больше чем на 15%. Сегодня сделайте легче: овощи и белок вместо сладкого — и снова влезете в цель.`,
    }
  }
  if (waterLow) {
    return {
      id: 'water-low',
      title: 'Мало воды',
      text: `Воды меньше половины нормы уже 3 ${THREE_DAYS_WORD}. Стакан воды перед каждым приёмом пищи — и норма наберётся незаметно.`,
    }
  }
  if (kcalLow) {
    return {
      id: 'kcal-low',
      title: 'Слишком мало калорий',
      text: `Калории сильно ниже цели 3 ${THREE_DAYS_WORD} подряд. На голодном пайке вес останавливается: добавьте сытный завтрак и не урезайте белок.`,
    }
  }
  if (fibLow) {
    return {
      id: 'fib-low',
      title: 'Мало клетчатки',
      text: `Клетчатки ниже нормы 3 ${THREE_DAYS_WORD} подряд. Овощи, ягоды и цельнозерновое — и пищеварение скажет спасибо.`,
    }
  }
  return null
}
