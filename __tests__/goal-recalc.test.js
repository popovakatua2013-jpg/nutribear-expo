

import { recommendedKcal, kcalDelta, supportSwitchPlan } from '@/lib/goal'
import { calcPlan, calcBmr, calcTdee } from '@/lib/data/onboarding'
import { macroNormsFor, nutrientStatus } from '@/lib/data/bju'
import { getDailyTarget } from '@/lib/data/goals'

const BIO = { sex: 'female', age: 30, heightCm: 165, weightKg: 70, activity: 'light' }

describe('аудит БЖУ: план регистрации и пересчёт цели совпадают (правка Кати 27.11)', () => {
  test.each([0.25, 0.5, 1])('темп %s кг/нед: recommendedKcal == calcPlan.targetKcal (lose)', (pace) => {
    const plan = calcPlan({ ...BIO, goalId: 'lose', pace, special: [], workouts: '0' })
    const recalc = recommendedKcal({
      sex: BIO.sex,
      age: BIO.age,
      heightCm: BIO.heightCm,
      weightKg: BIO.weightKg,
      activityId: BIO.activity,
      goalId: 'lose',
      paceKgPerWeek: pace,
    })
    expect(recalc).toBe(plan.targetKcal)
  })

  test('темп влияет на норму: 0,25 и 1 кг/нед дают разные дефициты', () => {

    const base = { sex: 'male', age: 25, heightCm: 180, weightKg: 85, activityId: 'moderate' }
    const soft = recommendedKcal({ ...base, goalId: 'lose', paceKgPerWeek: 0.25 })
    const fast = recommendedKcal({ ...base, goalId: 'lose', paceKgPerWeek: 1 })

    expect(soft - fast).toBe(825)
  })

  test('дефицит считается от темпа, а не фиксированными −500 ккал', () => {
    const bmr = calcBmr(BIO)
    const tdee = calcTdee(bmr, BIO.activity, '0')

    const target = recommendedKcal({ ...BIO, goalId: 'lose', paceKgPerWeek: 0.25 })
    expect(tdee - target).toBe(275)
  })

  test('БЖУ плана сходится в норму калорий (30/30/40, у «Сушки» 35/25/40)', () => {
    for (const goalId of ['lose', 'cut', 'maintain', 'gain']) {
      const plan = calcPlan({ ...BIO, goalId, pace: 0.5, special: [], workouts: '0' })

      const norms = macroNormsFor(plan.targetKcal, goalId, BIO.weightKg)
      expect(plan.protein).toBe(norms.p)
      expect(plan.fat).toBe(norms.f)
      expect(plan.carbs).toBe(norms.c)
      const kcalFromMacros = plan.protein * 4 + plan.fat * 9 + plan.carbs * 4

      expect(Math.abs(kcalFromMacros - plan.targetKcal)).toBeLessThanOrEqual(12)
    }
  })

  test('поддержка — TDEE как есть; безопасный пол 1200/1500 соблюдён', () => {
    const bmr = calcBmr(BIO)
    const tdee = calcTdee(bmr, BIO.activity, '0')
    expect(recommendedKcal({ ...BIO, goalId: 'keep' })).toBe(tdee)
    const tiny = recommendedKcal({
      sex: 'female', age: 30, heightCm: 150, weightKg: 40,
      activityId: 'sedentary', goalId: 'lose', paceKgPerWeek: 1,
    })
    expect(tiny).toBeGreaterThanOrEqual(1200)
    const tinyMale = recommendedKcal({
      sex: 'male', age: 30, heightCm: 150, weightKg: 40,
      activityId: 'sedentary', goalId: 'lose', paceKgPerWeek: 1,
    })
    expect(tinyMale).toBeGreaterThanOrEqual(1500)
  })
})

describe('аудит калорий 03.12: набор, беременность, тренировки, потолок белка', () => {

  const base = { sex: 'female', age: 30, heightCm: 165, weightKg: 67, activityId: 'light' }
  const TDEE = 1911

  test('дефицит похудения НЕ ограничен потолком 15% — темп честно переносится в дефицит', () => {

    const male = { sex: 'male', age: 25, heightCm: 180, weightKg: 85, activityId: 'moderate' }
    expect(recommendedKcal({ ...male, goalId: 'lose', paceKgPerWeek: 1 })).toBe(1775)
  })

  test('профицит набора ограничен ~15% TDEE: темп «1 кг/нед» не давит +1100 ккал', () => {

    expect(kcalDelta('gain', 1, TDEE)).toBe(287)
    expect(recommendedKcal({ ...base, goalId: 'gain', paceKgPerWeek: 1 })).toBe(TDEE + 287)

    expect(kcalDelta('gain', 0.25, TDEE)).toBe(275)
    expect(recommendedKcal({ ...base, goalId: 'gain', paceKgPerWeek: 0.25 })).toBe(TDEE + 275)
  })

  test('план онбординга и пересчёт нормы совпадают и на наборе (общий потолок)', () => {
    const plan = calcPlan({ ...base, goalId: 'gain', pace: 1, special: [], workouts: '0' })
    const recalc = recommendedKcal({ ...base, goalId: 'gain', paceKgPerWeek: 1, workouts: '0' })
    expect(recalc).toBe(plan.targetKcal)
    expect(plan.dailyDelta).toBe(287)
  })

  test('беременность/ГВ: норма = TDEE без дефицита и профицита', () => {
    expect(recommendedKcal({ ...base, goalId: 'lose', paceKgPerWeek: 1, noDeficit: true })).toBe(TDEE)
    expect(recommendedKcal({ ...base, goalId: 'gain', paceKgPerWeek: 1, noDeficit: true })).toBe(TDEE)
    const plan = calcPlan({ ...base, goalId: 'lose', pace: 1, special: ['pregnant'], workouts: '0' })
    expect(plan.targetKcal).toBe(TDEE)
    expect(plan.dailyDelta).toBe(0)
  })

  test('тренировки «4+» поднимают лёгкую активность до средней — план и пересчёт совпадают', () => {
    const bio = { sex: 'female', age: 30, heightCm: 165, weightKg: 67 }
    const bmr = calcBmr(bio)

    expect(calcTdee(bmr, 'light', '4+')).toBe(Math.round(bmr * 1.55))
    const plan = calcPlan({ ...bio, goalId: 'maintain', pace: 0.5, special: [], workouts: '4+', activity: 'light' })
    const recalc = recommendedKcal({ ...base, goalId: 'keep', workouts: '4+' })
    expect(recalc).toBe(plan.targetKcal)
  })

  test('потолок белка 2,2 г/кг: излишек уходит в углеводы, калории БЖУ сходятся', () => {

    const norms = macroNormsFor(2800, 'gain', 67)
    expect(norms.p).toBe(147)
    const kcalFromMacros = norms.p * 4 + norms.f * 9 + norms.c * 4
    expect(Math.abs(kcalFromMacros - 2800)).toBeLessThanOrEqual(12)

    expect(macroNormsFor(2800, 'gain').p).toBe(210)
  })

  test('supportSwitchPlan: поддержка в любом варианте написания — null', () => {
    expect(supportSwitchPlan({ goalId: 'maintain', hasBio: false })).toBeNull()
    expect(supportSwitchPlan({ goalId: 'keep', hasBio: false })).toBeNull()
    expect(supportSwitchPlan({ goalId: undefined, hasBio: false })).toBeNull()
    expect(supportSwitchPlan({ goalId: 'lose', hasBio: false }).kcal).toBe(getDailyTarget('maintain'))
  })

  test('nutrientStatus: не хватает / в норме / перебор (запрос Кати 03.12)', () => {

    expect(nutrientStatus(28, 135)).toEqual({ tone: 'warn', title: 'Не хватает 107 г', sub: '21% от нормы' })

    expect(nutrientStatus(0, 25)).toEqual({ tone: 'warn', title: 'Не хватает 25 г', sub: '0% от нормы' })

    expect(nutrientStatus(140, 135)).toEqual({ tone: 'good', title: 'В норме', sub: '100% от нормы' })

    expect(nutrientStatus(150, 135)).toEqual({ tone: 'bad', title: 'Перебор +15 г', sub: 'выше нормы' })

    expect(nutrientStatus(300, 100)).toEqual({ tone: 'bad', title: 'Перебор +200 г', sub: 'выше нормы' })

    expect(nutrientStatus(100, 0)).toBeNull()
    expect(nutrientStatus(100, null)).toBeNull()
  })
})
