

const fs = require('fs')
const path = require('path')

const { DAY_TYPES } = require('@/lib/data/dayContext')

const readSrc = (rel) =>
  fs.readFileSync(path.join(__dirname, '..', 'src', rel), 'utf8')

describe('особый день — все метки на токенах активной темы', () => {
  test('ни у одного типа дня нет фиксированного цвета', () => {
    for (const t of Object.keys(DAY_TYPES)) {
      expect(DAY_TYPES[t].color).toBeUndefined()
    }
    expect(DAY_TYPES.trip.label).toBe('Командировка')
    expect(DAY_TYPES.holiday.label).toBe('Праздник')
  })

  test('DailySummary без жёстких синего/янтарного — чип и строки выбора на акцентах темы', () => {
    const src = readSrc('components/home/DailySummary.jsx')
    expect(src).not.toMatch(/38BDF8/i)
    expect(src).not.toMatch(/FBBF24/i)
    expect(src).not.toMatch(/\.color\}/)
    expect(src).toMatch(/themeColors\.accentBorder/)
    expect(src).toMatch(/themeColors\.accentFaint/)
    expect(src).toMatch(/themeColors\.accentFaint2/)
    expect(src).toMatch(/themeColors\.accentBright/)
  })

  test('DiarySettingsCard не читает цвета типов дня (только эмодзи и названия)', () => {
    const src = readSrc('components/more/DiarySettingsCard.jsx')
    expect(src).not.toMatch(/meta\.color/)
  })
})
