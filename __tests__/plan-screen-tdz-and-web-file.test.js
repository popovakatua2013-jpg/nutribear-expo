

const fs = require('fs')
const path = require('path')

const read = (...p) =>
  fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8')

describe('PlanScreen: эффект голодания после объявления fastStartedAt (TDZ)', () => {
  const src = read('src', 'components', 'planner', 'PlanScreen.jsx')

  test('const fastStartedAt объявлен раньше useEffect с [fastStartedAt]', () => {
    const decl = src.indexOf('const fastStartedAt = useFastingStore')
    expect(decl).toBeGreaterThan(-1)

    const effect = src.indexOf('}, [fastStartedAt])')
    expect(effect).toBeGreaterThan(-1)
    expect(effect).toBeGreaterThan(decl)
  })
})

describe('food-ai: кэш ИИ не создаёт File на web (краш запуска на web)', () => {
  const src = read('src', 'lib', 'food-ai.js')

  test('CACHE_FILE защищён проверкой Platform.OS', () => {
    expect(src).toMatch(
      /CACHE_FILE\s*=\s*\n?\s*Platform\.OS\s*===\s*'web'\s*\?\s*null\s*:\s*new File\(/
    )
  })

  test('чтение и запись кэша не обращаются к File без защиты', () => {
    expect(src).not.toMatch(/if \((?!\s*CACHE_FILE &&)CACHE_FILE\.exists\)/)
    expect(src).not.toMatch(/(?<!if \(CACHE_FILE\) )CACHE_FILE\.write\(/)
    expect(src).toMatch(/CACHE_FILE && CACHE_FILE\.exists/)
    expect(src).toMatch(/if \(CACHE_FILE\) CACHE_FILE\.write/)
  })
})
