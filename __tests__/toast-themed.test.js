// Аудит правки Кати 03.12 («на лаймовой теме уведомление чужой темы,
// исправить везде согласно темам»): слой тостов (ToastLayer) рендерился
// в ToastProvider СНАРУЖИ обёртки Shell, которая задаёт CSS-переменные
// темы (--nb-*), поэтому класс bg-bear-pop резолвился в fallback
// «Классики» — тост оставался тёмно-синим на любой теме. Теперь:
// 1) ToastProvider стоит ВНУТРИ Shell во всех трёх ветках _layout;
// 2) тост красится токенами useThemeColors (значения из стора темы,
//    работают в любом поддереве) — двойная страховка.
// Тест — статический аудит исходников (как reports-layout-audit.test.js).

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('тосты в цвете активной темы (аудит 03.12)', () => {
  const layout = read('app/_layout.jsx')
  const toast = read('src/components/ui/Toast.jsx')

  test('ToastProvider стоит ВНУТРИ Shell — слой тостов наследует переменные темы', () => {
    // старый сломанный паттерн: провайдер оборачивал Shell снаружи
    expect(layout).not.toMatch(/<ToastProvider>\s*<Shell>/)
    // 4 обёртки Shell: заставка + 3 ветки (онбординг, согласие, приложение)
    expect(layout.match(/<Shell>/g).length).toBe(4)
    // 3 провайдера — все внутри Shell: закрываются ДО закрытия обёртки
    expect(layout.match(/<\/ToastProvider>\s*<\/Shell>/g).length).toBe(3)
  })

  test('тост красится токенами useThemeColors, без классов bear-* на фоне', () => {
    expect(toast).toContain('backgroundColor: themeColors.pop')
    expect(toast).toContain('borderColor: themeColors.line')
    expect(toast).toContain('color: themeColors.text')
    // ловим ИСПОЛЬЗОВАНИЕ классов в className, а не упоминания в комментариях
    expect(toast).not.toMatch(/className="[^"]*bg-bear-pop/)
    expect(toast).not.toMatch(/className="[^"]*text-bear-text/)
  })

  test('fallback-«Классика» в tailwind.config осталась дословно для поддеревьев без переменных', () => {
    const tw = read('tailwind.config.js')
    expect(tw).toContain("pop: bearVar('pop', '#131E3A')")
  })
})
