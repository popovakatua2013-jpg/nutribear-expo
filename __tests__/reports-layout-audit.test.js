

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('правки «Отчётов» 27.11: ряды не схлопываются, замки читаются', () => {
  const reportCards = read('src/components/activity/reports/ReportCards.jsx')

  test('внутренние View всех шести карточек — flexGrow вместо flex-1', () => {

    expect(reportCards.match(/<View style=\{\{ padding: s\.pad \}\} className="flex-1">/)).toBeNull()

    expect(reportCards.match(/<View style=\{\{ padding: s\.pad, flexGrow: 1 \}\}>/g).length).toBe(3)
  })

  test('плитки «Нутриентов» без flex-1 на внутреннем View', () => {
    const nutrients = read('src/components/activity/reports/NutrientsCard.jsx')

    const stat = nutrients.match(/<GradientTile[^\n]*/)[0]
    expect(stat).toContain('className="px-3 py-2.5"')
    expect(stat).not.toContain('flex')

    expect(nutrients).toContain('style={{ flex: 1, minWidth: 0 }}')
  })

  test('чипы «Графика веса» под замком видны: без opacity 0.5, с рамкой темы', () => {
    const weight = read('src/components/activity/reports/WeightTrendCard.jsx')

    expect(weight.match(/opacity: 0\.5/)).toBeNull()

    expect(weight.match(/locked && !active \? \{ borderWidth: 1, borderColor: themeColors\.accentBorder \}/)).not.toBeNull()

    expect(weight.match(/className=\{`font-semibold text-\[12\.5px\] \$\{active \? '' : 'text-bear-sub'\}`\}/)).not.toBeNull()
  })

  test('общие пилюли периодов под замком читаются: рамка вместо opacity', () => {
    const pills = read('src/components/ui/Pills.jsx')
    expect(pills.match(/opacity: 0\.5/)).toBeNull()
    expect(pills.match(/style=\{locked \? \{ borderWidth: 1, borderColor: themeColors\.accentBorder \} : null\}/)).not.toBeNull()
    expect(pills).toContain('text-bear-dim')
  })
})
