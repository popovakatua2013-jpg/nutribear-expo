

const {
  RATE_MIN_DIARY_DAYS,
  RATE_REASK_DAYS,
  RATE_STORE_URL,
  rateTodayKey,
  rateReaskDate,
  rateDecision,
} = require('@/lib/rate-app')

describe('оценка приложения: окно после 3-го дня дневника', () => {
  const now = new Date('2026-12-18T12:00:00')

  test('константы и ссылка на RuStore', () => {
    expect(RATE_MIN_DIARY_DAYS).toBe(3)
    expect(RATE_REASK_DAYS).toBe(14)
    expect(RATE_STORE_URL).toBe('https://www.rustore.ru/catalog/app/com.nutribear.app')
  })

  test('раньше 3-го дня — не показываем', () => {
    for (const age of [0, 1, 2, undefined, null, NaN]) {
      expect(rateDecision({ diaryAge: age, now }).show).toBe(false)
    }
  })

  test('на 3-й день и позже — показываем', () => {
    for (const age of [3, 9, 30]) {
      expect(rateDecision({ diaryAge: age, now }).show).toBe(true)
    }
  })

  test('«Оценить» — больше не спрашиваем', () => {
    expect(rateDecision({ diaryAge: 10, asked: true, now }).show).toBe(false)
  })

  test('«Позже» — повторно через 14 дней', () => {
    const postponed = rateDecision({ diaryAge: 10, postponedAt: '2026-12-05', now }).show
    expect(postponed).toBe(false)

    const due = rateDecision({ diaryAge: 10, postponedAt: '2026-12-04', now }).show
    expect(due).toBe(true)

    expect(rateReaskDate('2026-12-05').toISOString().slice(0, 10)).toBe('2026-12-19')
  })

  test('битый postpone не ломает решение', () => {
    expect(rateDecision({ diaryAge: 10, postponedAt: 'мусор', now }).show).toBe(true)
    expect(rateDecision({ diaryAge: 10, postponedAt: null, now }).show).toBe(true)
  })

  test('rateTodayKey — формат YYYY-MM-DD', () => {
    expect(rateTodayKey(new Date('2026-12-18T09:30:00'))).toBe('2026-12-18')
  })
})
