

jest.requireActual('./helpers/react-native-stub')
jest.requireActual('./helpers/async-storage-stub')

describe('nutritionRating: потолок балла по сахару', () => {
  let nutritionRating, ratingLabel, SUGAR_LIMIT

  beforeAll(() => {
    ;({ nutritionRating, ratingLabel, SUGAR_LIMIT } = require('@/lib/data/nutrition'))
  })

  const katyaDay = (sug) => ({
    kcal: 1424, p: 85, f: 38, c: 184, fib: 12.1, sug,
    fe: 5, ca: 300, k: 1200, mg: 150, vitc: 30, vita: 200,
    rows: 6, mk: 4,
  })

  test('128 г сахара (день Кати): балл 39 «Слабо», скор сахара 0', () => {
    const r = nutritionRating(katyaDay(128.4))
    expect(r.sugar.score).toBe(0)
    expect(r.overall).toBe(39)
    expect(ratingLabel(r.overall).label).toBe('Слабо')
  })

  test(`больше ${SUGAR_LIMIT} г (60 г): балл не выше 59 «Средне»`, () => {
    const r = nutritionRating(katyaDay(60))
    expect(r.overall).toBe(59)
    expect(ratingLabel(r.overall).label).toBe('Средне')
  })

  test('ровно 50 г (в пределах лимита) — потолка нет', () => {
    const r = nutritionRating(katyaDay(50))
    expect(r.overall).toBe(69)
    expect(ratingLabel(r.overall).label).toBe('Хорошо')
  })

  test('45 г — потолка нет, балл 70 «Хорошо»', () => {
    const r = nutritionRating(katyaDay(45))
    expect(r.sugar.score).toBe(84)
    expect(r.overall).toBe(70)
    expect(ratingLabel(r.overall).label).toBe('Хорошо')
  })

  test('потолок только понижает: слабый рацион не становится хуже или лучше', () => {

    const r = nutritionRating({ ...katyaDay(55), fib: 0 })
    expect(r.overall).toBe(54)
    expect(ratingLabel(r.overall).label).toBe('Средне')
  })

  test('месячный режим: средний сахар за день тоже ловится потолком', () => {

    const avgDay = { ...katyaDay(120), kcal: 1600, p: 90, f: 45, c: 200, fib: 18 }
    const r = nutritionRating(avgDay)
    expect(r.sugar.score).toBe(0)
    expect(r.overall).toBeLessThanOrEqual(39)
    expect(ratingLabel(r.overall).label).toBe('Слабо')
  })
})
