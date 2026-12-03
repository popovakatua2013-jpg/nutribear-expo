// Регрессия краша v34 (versionCode 34, отзыв Кати 03.12: «Мишка
// споткнулся — Property 'pluralRu' doesn't exist»): шторка «Повторить
// день» использовала pluralRu() и MAX_SHOWN БЕЗ импорта/определения.
// В дев-режиме Metro это ReferenceError, а в релизном Hermes — краш
// приложения на старте («Property 'X' doesn't exist»). Тест читает
// исходник и требует: каждая функция, используемая в файле, импортирована,
// а константы — определены. Проверяем оба имени прямо.

jest.requireActual('./helpers/react-native-stub')
jest.requireActual('./helpers/async-storage-stub')

const fs = require('fs')
const path = require('path')

const read = (...p) =>
  fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8')

describe('RepeatDayModal: нет голых идентификаторов (краш v34)', () => {
  const src = read('src', 'components', 'home', 'RepeatDayModal.jsx')

  test('pluralRu импортирован из bearPhrases', () => {
    expect(src).toMatch(/import\s*\{\s*pluralRu\s*\}\s*from\s*'@\/lib\/bearPhrases'/)
    // использование есть — значит и импорт обязан быть
    expect(src).toContain('pluralRu(')
  })

  test('MAX_SHOWN определён в файле', () => {
    expect(src).toMatch(/const\s+MAX_SHOWN\s*=/)
    expect(src).toContain('MAX_SHOWN')
  })

  test('нет других неимпортированных вызовов известных lib-хелперов', () => {
    // Хелперы, которые исторически забывали импортировать в компонентах:
    // формат/склонения. Каждый ДОЛЖЕН появиться в import-строках файла,
    // если его вызов есть в теле.
    const helpers = [
      'pluralRu',
      'formatNum',
      'portionLabel',
      'dishesWord',
      'pluralDays',
      'mealPokeMessage',
      'waterPokeMessage',
      'pickTone',
    ]
    const imports = (src.match(/^import[\s\S]*?from\s+'[^']+'/gm) || []).join('\n')
    for (const h of helpers) {
      const used = new RegExp(`[^\\w.](${h}\\s*\\()`).test(src)
      if (used) {
        expect({ helper: h, imported: imports.includes(h) }).toEqual({
          helper: h,
          imported: true,
        })
      }
    }
  })
})
