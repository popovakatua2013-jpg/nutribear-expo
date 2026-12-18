

const { parseMinutesInput, formatMinutes } = require('@/lib/format')

const readSrc = (rel) =>
  require('fs').readFileSync(require('path').join(__dirname, '..', 'src', rel), 'utf8')

describe('время тренировки мм:сс', () => {
  test('parseMinutesInput — целые минуты и запятая', () => {
    expect(parseMinutesInput('30')).toBe(30)
    expect(parseMinutesInput('42')).toBe(42)
    expect(parseMinutesInput('42,5')).toBe(42.5)
    expect(parseMinutesInput('42.5')).toBe(42.5)
    expect(parseMinutesInput('')).toBe(0)
    expect(parseMinutesInput('abc')).toBe(0)
    expect(parseMinutesInput('-5')).toBe(0)
  })

  test('parseMinutesInput — мм:сс и чч:мм:сс', () => {
    expect(parseMinutesInput('42:18')).toBe(42.3)
    expect(parseMinutesInput('0:30')).toBe(0.5)
    expect(parseMinutesInput('1:05')).toBe(1.08)
    expect(parseMinutesInput('1:05:30')).toBe(65.5)
    expect(parseMinutesInput(':30')).toBe(0.5)
    expect(parseMinutesInput('10:00')).toBe(10)
  })

  test('formatMinutes — круглая поездка туда-обратно', () => {
    expect(formatMinutes(42)).toBe('42')
    expect(formatMinutes(42.3)).toBe('42:18')
    expect(formatMinutes(65.5)).toBe('65:30')
    expect(formatMinutes(0.5)).toBe('0:30')
    expect(formatMinutes(0)).toBe('0')
    expect(formatMinutes(undefined)).toBe('0')
    for (const m of [42.3, 65.5, 1.08, 0.5, 30]) {
      expect(parseMinutesInput(formatMinutes(m))).toBe(m)
    }
  })

  test('42:18 с браслета больше не обрезается до 42 (кейс Кати)', () => {
    const m = parseMinutesInput('42:18')
    expect(m).toBeGreaterThan(42)
    const kcal42 = Math.round(((5.5 * 3.5 * 83) / 200) * 42)
    const kcal42_18 = Math.round(((5.5 * 3.5 * 83) / 200) * m)
    expect(kcal42_18).toBeGreaterThan(kcal42)
  })

  test('поле формы работает через parseMinutesInput, а не Math.round(Number())', () => {
    const src = readSrc('components/activity/ExerciseSection.jsx')
    expect(src).toMatch(/parseMinutesInput\(minutesStr\)/)
    expect(src).not.toMatch(/Number\(minutesStr\)/)
    expect(src).not.toMatch(/String\(editing\.minutes\)/)
    expect(src).toMatch(/formatMinutes\(editing\.minutes\)/)
    expect(src).toMatch(/formatMinutes\(e\.minutes\)/)
    expect(src).toMatch(/42:18/)
  })

  test('колесо времени — барабан секунд и дробные минуты в apply', () => {
    const src = readSrc('components/activity/WheelTimeModal.jsx')
    expect(src).toMatch(/Секунды/)
    expect(src).toMatch(/totalMinutes = minutes \+ seconds \/ 60/)
    expect(src).toMatch(/onApply\(\{ minutes: Math\.round\(totalMinutes \* 100\) \/ 100/)
    expect(src).not.toMatch(/kcalBurned\(intensityMet\(level\), w, minutes\)/)
  })

  test('страница-исходник format.js — экспорты на месте для imports.test', () => {
    const src = readSrc('lib/format.js')
    expect(src).toMatch(/export function parseMinutesInput/)
    expect(src).toMatch(/export function formatMinutes/)
  })
})
