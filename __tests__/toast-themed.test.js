

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('тосты в цвете активной темы (аудит 03.12)', () => {
  const layout = read('app/_layout.jsx')
  const toast = read('src/components/ui/Toast.jsx')

  test('ToastProvider стоит ВНУТРИ Shell — слой тостов наследует переменные темы', () => {

    expect(layout).not.toMatch(/<ToastProvider>\s*<Shell>/)

    expect(layout.match(/<Shell>/g).length).toBe(4)

    expect(layout.match(/<\/ToastProvider>\s*<\/Shell>/g).length).toBe(3)
  })

  test('тост красится токенами useThemeColors, без классов bear-* на фоне', () => {
    expect(toast).toContain('backgroundColor: themeColors.pop')
    expect(toast).toContain('borderColor: themeColors.line')
    expect(toast).toContain('color: themeColors.text')

    expect(toast).not.toMatch(/className="[^"]*bg-bear-pop/)
    expect(toast).not.toMatch(/className="[^"]*text-bear-text/)
  })

  test('fallback-«Классика» в tailwind.config осталась дословно для поддеревьев без переменных', () => {
    const tw = read('tailwind.config.js')
    expect(tw).toContain("pop: bearVar('pop', '#131E3A')")
  })
})
