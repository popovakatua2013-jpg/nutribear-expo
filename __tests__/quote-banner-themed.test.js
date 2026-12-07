// Аудит удаления цитаты «Шаги приводят…» (запрос Кати 07.12: «удали
// блоки маленькие Шаги приводят…»): мотивационный баннер «Отчётов»
// (MotivationBanner) и карточка-цитата «Главной» (QuoteCard) убраны
// с обеих вкладок, файлы компонентов удалены. Фраза осталась только
// в реплике мишки чата (chat.js) — это часть ответа собеседника,
// а не экранная карточка.
// Тест — статический аудит исходников (как reports-layout-audit.test.js).

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')
const exists = (p) => fs.existsSync(path.join(__dirname, '..', p))

function walkSources(dir) {
  const out = []
  const stack = [dir]
  while (stack.length) {
    const cur = stack.pop()
    for (const name of fs.readdirSync(cur)) {
      const p = path.join(cur, name)
      const st = fs.statSync(p)
      if (st.isDirectory()) stack.push(p)
      else if (/\.(js|jsx)$/.test(name)) out.push(p)
    }
  }
  return out
}

describe('цитата «Шаги приводят…» удалена с обеих вкладок', () => {
  const home = read('app/(tabs)/index.jsx')
  const activity = read('app/(tabs)/activity.jsx')

  test('файлы компонентов удалены', () => {
    expect(exists('src/components/activity/MotivationBanner.jsx')).toBe(false)
    expect(exists('src/components/home/QuoteCard.jsx')).toBe(false)
  })

  test('«Главная» больше не рендерит карточку-цитату', () => {
    expect(home).not.toContain('QuoteCard')
  })

  test('«Отчёты» больше не рендерят мотивационный баннер', () => {
    expect(activity).not.toContain('MotivationBanner')
  })

  test('ни один экран/компонент не импортирует удалённые файлы', () => {
    const sources = [...walkSources(path.join(__dirname, '..', 'src')), ...walkSources(path.join(__dirname, '..', 'app'))]
    const offenders = sources.filter((p) => {
      const t = fs.readFileSync(p, 'utf8')
      return /MotivationBanner|QuoteCard/.test(t)
    })
    expect(offenders).toEqual([])
  })

  test('фраза «маленькие шаги приводят» не осталась в экранных компонентах', () => {
    const sources = [
      ...walkSources(path.join(__dirname, '..', 'src')),
      ...walkSources(path.join(__dirname, '..', 'app')),
    ]
    const offenders = sources.filter((p) => {
      const t = fs.readFileSync(p, 'utf8')
      // chat.js — реплика мишки в чате, не экранная карточка: разрешаем
      return p.includes('chat.js') ? false : /Маленькие шаги приводят/i.test(t)
    })
    expect(offenders).toEqual([])
  })
})
