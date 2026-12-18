

const { foodMatchesQuery, foodMatchesQueryAnyAlias } = require('@/lib/food-search')
const { FOODS } = require('@/lib/data/foods')

const readSrc = (rel) =>
  require('fs').readFileSync(require('path').join(__dirname, '..', 'src', rel), 'utf8')

describe('формы слов — запрос длиннее слова максимум на 1 букву', () => {
  test('«яйца» находит «Яйцо» (5-я буква меняется — старый стем не брал)', () => {
    expect(foodMatchesQuery('Яйцо варёное', 'яйца')).toBe(true)
    expect(foodMatchesQuery('Яйцо жареное', 'яйца')).toBe(true)
  })

  test('«перцы» находит «Перец», «груши» — «Груша», «сливы» — «Слива»', () => {
    expect(foodMatchesQuery('Перец болгарский', 'перцы')).toBe(true)
    expect(foodMatchesQuery('Груша', 'груши')).toBe(true)
    expect(foodMatchesQuery('Слива', 'сливы')).toBe(true)
  })

  test('падежи: «масла», «молока», «мёду» находят свои продукты', () => {
    expect(foodMatchesQuery('Масло сливочное', 'масла')).toBe(true)
    expect(foodMatchesQuery('Молоко 3,2%', 'молока')).toBe(true)
    expect(foodMatchesQuery('Мёд', 'меду')).toBe(true)
  })

  test('чужие слова по-прежнему не находятся', () => {
    expect(foodMatchesQuery('Гречка отварная', 'рис')).toBe(false)
    expect(foodMatchesQuery('Банан', 'батон')).toBe(false)
    expect(foodMatchesQuery('Яблоко', 'йогурт')).toBe(false)
    expect(foodMatchesQuery('Тушёные овощи', 'вареные')).toBe(false)
    expect(foodMatchesQuery('Питьевой йогурт', 'йогурт земляничный')).toBe(false)
  })

  test('по реальной базе: «яйца», «перцы», «огурчики», «паприка» находят продукты', () => {
    const found = (q) => FOODS.filter((f) => foodMatchesQueryAnyAlias(f, q))
    expect(found('яйца').some((f) => f.name === 'Яйцо варёное')).toBe(true)
    expect(found('перцы').some((f) => f.name === 'Перец болгарский')).toBe(true)
    expect(found('огурчики').some((f) => f.name === 'Огурец')).toBe(true)
    expect(found('огурцы').some((f) => f.name === 'Огурец')).toBe(true)
    expect(found('паприка').some((f) => f.name === 'Перец болгарский')).toBe(true)
    expect(found('крольчатина').some((f) => f.name === 'Кролик тушёный')).toBe(true)
    expect(found('курятина').some((f) => f.name === 'Курица отварная')).toBe(true)
    expect(found('варёная курица').some((f) => f.name === 'Курица отварная')).toBe(true)
    expect(found('гречневая каша').some((f) => f.name === 'Гречка с молоком')).toBe(true)
    expect(found('гречневая каша с грибами').some((f) => f.name === 'Гречка с грибами и луком')).toBe(true)
  })

  test('новые алиасы уникальны и не совпадают с полным именем продукта', () => {
    const names = new Set(FOODS.map((f) => f.name.toLowerCase()))
    const mine = ['огурцы', 'огурчики', 'паприка', 'крольчатина', 'курятина', 'варёная курица', 'гречневая каша', 'гречневая каша с молоком', 'гречневая каша с грибами']
    const aliases = FOODS.flatMap((f) => f.al || []).map((a) => a.toLowerCase())
    for (const a of mine) {
      expect(aliases.filter((x) => x === a).length).toBe(1)
      expect(names.has(a)).toBe(false)
    }
  })

  test('поиск «Моих продуктов» и рецептов идёт через общий матчер с алиасами', () => {
    const addHub = readSrc('components/food/AddHub.jsx')
    expect(addHub).toMatch(/foodMatchesQueryAnyAlias\(r, q\)/)
    expect(addHub).toMatch(/foodMatchesQueryAnyAlias\(f, q\)/)
    expect(addHub).not.toMatch(/foodMatchesQuery\(/)
    const baseMode = readSrc('components/food/BaseMode.jsx')
    expect(baseMode).toMatch(/foodMatchesQueryAnyAlias\(f, q\)/)
    expect(baseMode).not.toMatch(/foodMatchesQuery\(f\.name/)
  })
})
