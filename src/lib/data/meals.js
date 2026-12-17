

export const MEALS = [
  {
    id: 'breakfast',
    name: 'Завтрак',
    image: require('../../../assets/images/breakfast.webp'),
    alt: 'Овсяная каша с ягодами',
  },
  {
    id: 'lunch',
    name: 'Обед',
    image: require('../../../assets/images/lunch.webp'),
    alt: 'Куриная грудка с овощами и рисом',
  },
  {
    id: 'dinner',
    name: 'Ужин',
    image: require('../../../assets/images/dinner.webp'),
    alt: 'Лосось с зелёной фасолью и овощами',
  },
  {
    id: 'snack',
    name: 'Перекус/Полдник',

    short: 'Перекус',
    image: require('../../../assets/images/snack.webp'),
    alt: 'Йогурт с ягодами и орехами',
  },
]

export const MEAL_IDS = MEALS.map((m) => m.id)

export function customMealCard(m) {
  return {
    id: m.id,
    name: m.name,
    short: m.name,
    image: require('../../../assets/images/snack.webp'),
  }
}

export function getMeal(mealId, customMeals = []) {
  const base = MEALS.find((m) => m.id === mealId)
  if (base) return base
  const custom = customMeals.find((m) => m.id === mealId)
  if (custom) return customMealCard(custom)
  return MEALS[0]
}
