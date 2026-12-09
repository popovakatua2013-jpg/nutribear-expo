// Правки Кати 09.12 (скрины 17:40–19:17, сообщение «Много пустого места
// в блоках») — уплотнение вёрстки блоков. «Предложение делаем» (свои
// названия приёмов + запоминание последнего приёма) уже в коде с 08.12
// (коммит 90284c0) — здесь только аудит, что оно не потерялось.
//
// Уплотнение 10.12 (по скринам):
//  1) «Итоги недели» (WeeklyShareCard): паддинг 20 → 16, заголовок
//     mt-4 → mt-3, сетка показателей ближе, плашки сравнения/стрика/
//     записей ужаты, подвал mt-3, кнопка «Поделиться» py-3.
//  2) «План», карточка «Интервальное питание»: padding 14 → 12,
//     gap 12 → 10, легенда gap 8 → 6.
//  3) «План», «Прогресс»: ряд кольца marginTop 12 → 10, сегменты
//     marginTop 10 / marginBottom 6.
//  4) «План», «Список покупок»: пустое состояние — картинка 72 → 56,
//     без лишних вертикальных подушек; чек-лист — потолок 148,
//     колонка справа 96, minHeight 104.

jest.requireActual('./helpers/react-native-stub')
jest.requireActual('./helpers/async-storage-stub')

const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')

describe('Уплотнение «Итогов недели» (WeeklyShareCard)', () => {
  const src = read('src/components/activity/reports/WeeklyShareCard.jsx')

  test('паддинг карточки 16 вместо 20, кнопка «Поделиться» py-3', () => {
    expect(src).toContain('style={{ padding: 16 }}')
    expect(src).not.toContain('style={{ padding: 20 }}')
    expect(src).toContain('justify-center gap-2 py-3"')
    expect(src).not.toContain('py-3.5')
  })

  test('заголовок, сетка показателей и подвал подтянуты', () => {
    expect(src).toContain('mt-3 font-extrabold text-[25px]')
    expect(src).toContain('mt-3 flex-row gap-2.5')
    // первая строка сетки — mt-3, вторая — mt-2 (не mt-3.5/mt-2.5)
    expect(src).not.toContain('mt-3.5')
    expect(src).toContain('mt-2 rounded-2xl bg-white/5 px-3 py-2')
    expect(src).not.toContain('py-2.5">')
    expect(src).toContain('mt-3 font-sans text-[11.5px] text-white/40')
    expect(src).not.toContain('mt-4 font-sans')
  })

  test('чипы стрика и «дней недели с записями» ужаты, но сохранены', () => {
    expect(src).toContain('mt-2 flex-row items-center gap-1.5 self-start rounded-full bg-bear-accentFaint2 px-3 py-1.5">\n                <Flame')
    expect(src).toContain('mt-1.5 flex-row items-center gap-1.5 self-start rounded-full bg-bear-accentFaint2 px-3 py-1.5">\n                <BookOpen')
    // окно названо прямо (правка 09.12 не потерялась)
    expect(src).toContain("дней ${days === 7 ? 'недели' : 'периода'} с записями: ${recorded} из ${days}")
  })

  test('плитка Stat: py-2 вместо py-2.5', () => {
    expect(src).toContain('rounded-2xl bg-white/5 px-3 py-2">\n      <View className="flex-row items-center gap-1.5">')
  })
})

describe('Уплотнение карточек «Плана» (PlanScreen)', () => {
  const src = read('src/components/planner/PlanScreen.jsx')

  test('«Интервальное питание»: padding 12, gap 10, легенда gap 6', () => {
    expect(src).toContain('fastInner: { padding: 12, gap: 10 }')
    expect(src).not.toContain('fastInner: { padding: 14, gap: 12 }')
    expect(src).toContain('fastLegend: { flex: 1, minWidth: 0, gap: 6 }')
    expect(src).toContain("fastLegendRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 }")
  })

  test('«Прогресс»: ряд кольца marginTop 10, сегменты 10/6', () => {
    expect(src).toContain("progressRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 10 }")
    expect(src.match(/segRow: \{[\s\S]*?marginTop: 10,\s*\n\s*marginBottom: 6,\s*\n\s*\}/)).not.toBeNull()
    // прежние зазоры 12/8 ушли (в segRow нет spacing.*)
    expect(src).not.toContain('marginTop: spacing.m,\n    marginBottom: spacing.s,')
  })

  test('«Список покупок»: картинка 56, потолок 148, колонка 96, minHeight 104', () => {
    expect(src).toContain('shopArt: { width: 56, height: 56 }')
    expect(src).toContain('shopEmptyArt: { width: 56, height: 56 }')
    expect(src).toContain('shopListScroll: { flex: 1, minWidth: 0, maxHeight: 148 }')
    expect(src).toContain("shopSide: { width: 96, alignItems: 'center', justifyContent: 'space-between' }")
    expect(src).toContain("shopBody: { flexDirection: 'row', gap: 12, marginTop: 10, minHeight: 104, alignItems: 'stretch' }")
    // пустое состояние без вертикальной подушки
    expect(src.match(/shopEmptyWrap: \{[\s\S]*?gap: 10,\s*\n\s*marginTop: 8,\s*\n\s*\},/)).not.toBeNull()
    expect(src).not.toContain('width: 72, height: 72')
  })

  test('«Добавить рецепт» остался крупным (просьба 08.12 не откатилась)', () => {
    // плитка 44, паддинг 16 — крупный блок сохранён
    expect(src.match(/recipeTile: \{[\s\S]*?44/)).not.toBeNull()
    expect(src.match(/recipeInner: \{[\s\S]*?padding: 16/)).not.toBeNull()
  })
})

describe('«Предложение делаем» — свои приёмы и последний приём (аудит с 08.12)', () => {
  const storeSrc = read('src/store/useFoodStore.js')
  const planSrc = read('src/components/planner/PlanScreen.jsx')

  test('свои названия приёмов: renameMeal в сторе и окно переименования', () => {
    expect(storeSrc).toContain('renameCustomMeal')
    expect(fs.existsSync(path.join(root, 'src/components/food/RenameMealModal.jsx'))).toBe(true)
    expect(read('src/components/food/RenameMealModal.jsx')).toContain('Сохранить')
  })

  test('запоминание последнего приёма: lastMealId персистится, рецепты открываются в нём', () => {
    expect(storeSrc).toContain('lastMealId')
    expect(storeSrc).toContain('setLastMealId')
    expect(planSrc).toContain('lastMealId')
  })
})

describe('Меню на неделю — уплотнение 09.12 не потерялось', () => {
  const menuSrc = read('src/components/planner/MealPlanScreen.jsx')

  test('строки приёмов 36, плитка 30, «Все приёмы пищи» закрашена по теме', () => {
    expect(menuSrc).toContain("mealRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 }")
    expect(menuSrc.match(/mealTile: \{[\s\S]*?width: 30,\s*\n\s*height: 30/)).not.toBeNull()
    expect(menuSrc.match(/showAll: \{[\s\S]*?backgroundColor: P\.accent/)).not.toBeNull()
  })
})
