// Просьбы Кати 08.12: «свои» названия приёмов («Полдник» вместо
// «Перекус 2») и «запоминать последний выбранный приём для рецептов,
// чтобы не переключать каждый раз».
//   1) renameCustomMeal в сторе: чистка имени (trim/пробелы/24 символа),
//      пустое имя и чужой id — молча игнорируются; имя сразу видят
//      дневник, история и повтор дня (читают customMeals).
//   2) lastMealId: только встроенные приёмы — свой перекус могут удалить,
//      и рецепт, записанный «в него» после удаления, потерялся бы из
//      дневника (entries в несуществующей секции не видны). partialize
//      сохраняет lastMealId в AsyncStorage — между сессиями.
//   3) Проводка: PlanScreen открывает рецепт в lastMealId (фолбэк snack)
//      и пишет выбор через setLastMealId; RenameMealModal подключён в
//      «Все приёмы пищи» и в секциях Главной; у своих перекусов появился
//      карандаш рядом с корзиной.

jest.requireActual('./helpers/react-native-stub')
jest.requireActual('./helpers/async-storage-stub')

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const read = (p) => readFileSync(resolve(__dirname, '..', p), 'utf8')

describe('стор: renameCustomMeal', () => {
  let useFoodStore, dayKeyOf

  beforeAll(() => {
    ;({ useFoodStore } = require('@/store/useFoodStore'))
    ;({ dayKeyOf } = require('@/store/useHistoryStore'))
  })

  beforeEach(() => {
    const empty = { breakfast: [], lunch: [], dinner: [], snack: [] }
    useFoodStore.setState({
      entries: { ...empty },
      history: [],
      customMeals: [],
      dayKey: dayKeyOf(),
      lastMealId: 'snack',
    })
  })

  test('переименование «Перекус 2» → «Полдник» сохраняется в customMeals', () => {
    const meal = useFoodStore.getState().addCustomMeal()
    useFoodStore.getState().renameCustomMeal(meal.id, '  Полдник  ')
    const m = useFoodStore.getState().customMeals.find((x) => x.id === meal.id)
    expect(m.name).toBe('Полдник')
  })

  test('двойные пробелы сжимаются, длина ограничена 24 символами', () => {
    const meal = useFoodStore.getState().addCustomMeal()
    useFoodStore.getState().renameCustomMeal(meal.id, 'Полдник  после    тренировки тут длинно')
    const m = useFoodStore.getState().customMeals.find((x) => x.id === meal.id)
    expect(m.name).toBe('Полдник после тренировки')
    expect(m.name.length).toBeLessThanOrEqual(24)
  })

  test('пустое имя и чужой/удалённый id — секция остаётся как была', () => {
    const meal = useFoodStore.getState().addCustomMeal()
    useFoodStore.getState().renameCustomMeal(meal.id, '   ')
    useFoodStore.getState().renameCustomMeal('custom-нет-такого', 'Полдник')
    expect(useFoodStore.getState().customMeals[0].name).toBe('Перекус 2')
    // удалённый перекус переименовать нельзя
    useFoodStore.getState().renameCustomMeal(meal.id, 'Полдник')
    useFoodStore.getState().removeCustomMeal(meal.id)
    useFoodStore.getState().renameCustomMeal(meal.id, 'Другое')
    expect(useFoodStore.getState().customMeals).toHaveLength(0)
  })
})

describe('стор: lastMealId — последний выбранный приём', () => {
  let useFoodStore, dayKeyOf

  beforeAll(() => {
    ;({ useFoodStore } = require('@/store/useFoodStore'))
    ;({ dayKeyOf } = require('@/store/useHistoryStore'))
  })

  beforeEach(() => {
    const empty = { breakfast: [], lunch: [], dinner: [], snack: [] }
    useFoodStore.setState({
      entries: { ...empty },
      history: [],
      customMeals: [],
      dayKey: dayKeyOf(),
      lastMealId: 'snack',
    })
  })

  test('по умолчанию перекус; выбор запоминается и читается', () => {
    expect(useFoodStore.getState().lastMealId).toBe('snack')
    useFoodStore.getState().setLastMealId('breakfast')
    expect(useFoodStore.getState().lastMealId).toBe('breakfast')
  })

  test('свои перекусы НЕ запоминаются (после удаления рецепт потерялся бы)', () => {
    const meal = useFoodStore.getState().addCustomMeal()
    useFoodStore.getState().setLastMealId(meal.id)
    expect(useFoodStore.getState().lastMealId).toBe('snack')
    useFoodStore.getState().setLastMealId('мусорный-id')
    expect(useFoodStore.getState().lastMealId).toBe('snack')
    useFoodStore.getState().setLastMealId('dinner')
    expect(useFoodStore.getState().lastMealId).toBe('dinner')
  })

  test('lastMealId сохраняется в AsyncStorage (partialize)', () => {
    const state = useFoodStore.getState()
    const partial = useFoodStore.persist.getOptions().partialize(state)
    expect(partial.lastMealId).toBe('snack')
    useFoodStore.getState().setLastMealId('lunch')
    expect(
      useFoodStore.persist.getOptions().partialize(useFoodStore.getState()).lastMealId
    ).toBe('lunch')
  })
})

describe('проводка: экраны и окно переименования', () => {
  test('RenameMealModal: чистка не нужна, сохранение через store, лимит 24', () => {
    const modal = read('src/components/food/RenameMealModal.jsx')
    expect(modal).toContain('renameCustomMeal(meal.id, clean)')
    expect(modal).toContain('MEAL_NAME_MAX = 24')
    // пустое имя не сохраняется — тост с просьбой ввести название
    expect(modal).toContain("title: '✏️ Введите название'")
    expect(modal).toContain('onSubmitEditing={save}')
  })

  test('«Все приёмы пищи»: карандаш у своих перекусов + окно RenameMealModal', () => {
    const modal = read('src/components/home/AllMealsModal.jsx')
    expect(modal).toContain('RenameMealModal')
    expect(modal).toContain('setRenaming(meal)')
    expect(modal).toContain('Переименовать «${meal.name}»')
  })

  test('Главная: карандаш в шапке секции своего перекуса + то же окно', () => {
    const card = read('src/components/home/MealPlanCard.jsx')
    expect(card).toContain('RenameMealModal')
    expect(card).toContain('onRename={meal.id.startsWith(')
    expect(card).toContain('Переименовать перекус «${meal.name}»')
  })

  test('PlanScreen: рецепт открывается в последнем приёме, выбор запоминается', () => {
    const plan = read('src/components/planner/PlanScreen.jsx')
    expect(plan).toContain('setAddMealId(lastMealId || ')
    expect(plan).toContain('setLastMealId(id)')
    // старого жёсткого дефолта больше нет
    expect(plan).not.toContain("setAddMealId('snack')")
  })
})
