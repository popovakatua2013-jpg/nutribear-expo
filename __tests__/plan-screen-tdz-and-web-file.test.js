// Регрессия падения вкладки «План» на web («Cannot access 'Me' before
// initialization», найдено 03.12 при визуальном аудите): в PlanScreen
// useEffect с зависимостью [fastStartedAt] стоял ВЫШЕ объявления
// const fastStartedAt = useFastingStore(...) — массив зависимостей
// читал ещё не объявленную const. На Android Babel превращает const
// в var (loose), и ошибка была невидимой; на web (нативные ES-модули,
// честная TDZ) вкладка «План» падала целиком. Тест читает исходник и
// требует: объявление fastStartedAt стоит ВЫШЕ эффекта с [fastStartedAt].
//
// Там же — регрессия краша web-запуска целиком: food-ai.js создавал
// new File(...) из expo-file-system на уровне модуля; на web класс File
// без validatePath падает при любом обращении и ронял приложение до
// первого экрана. Требуем платформенную защиту в исходнике.

const fs = require('fs')
const path = require('path')

const read = (...p) =>
  fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8')

describe('PlanScreen: эффект голодания после объявления fastStartedAt (TDZ)', () => {
  const src = read('src', 'components', 'planner', 'PlanScreen.jsx')

  test('const fastStartedAt объявлен раньше useEffect с [fastStartedAt]', () => {
    const decl = src.indexOf('const fastStartedAt = useFastingStore')
    expect(decl).toBeGreaterThan(-1)
    // Эффект с живым тиком кольца голодания — по его зависимостям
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
