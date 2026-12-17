

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

const ringBlock = (src, anchor) => {
  const at = src.indexOf(anchor)
  expect(at).toBeGreaterThan(-1)
  const end = src.indexOf('/>', at)
  return src.slice(at, end)
}

describe('кольцо голодания — по теме, без оранжевого сверх цели', () => {
  const plan = read('src/components/planner/PlanScreen.jsx')

  test('трек кольца виден на всех темах (просьба Кати 30.11: кольцо сливалось с карточкой)', () => {

    expect(plan).toContain('stroke={withAlpha(P.text, 0.14)}')
    expect(plan.match(/stroke=\{P\.tile\} strokeWidth=\{stroke\} fill="none"/)).toBeNull()
  })

  test('Ring умеет toneOver; по умолчанию (кольцо «Прогресса») сигнал перебора сохранён', () => {
    expect(plan.match(/function Ring\(\{[^}]*toneOver = true/)).not.toBeNull()

    expect(plan.match(/stroke=\{over && toneOver \? P\.orange/)).not.toBeNull()

    const progressRing = ringBlock(plan, plan.match(/<Ring\n\s+pct=\{kcalGoal/)[0])
    expect(progressRing).toContain('size={64}')
    expect(progressRing).not.toContain('toneOver')
  })

  test('кольцу голодания передан toneOver={false} — сверх цели цвет темы', () => {

    const fastingRing = ringBlock(plan, plan.match(/<Ring\n\s+pct=\{fastPct\}/)[0])

    expect(fastingRing).toContain('size={72}')
    expect(fastingRing).toContain('toneOver={false}')
  })

  test('свечение под дугой не рисуется в plain-темах («Классика»)', () => {
    expect(plan.match(/pct > 0 && !plain && \(\n\s*<AnimatedCircle/)).not.toBeNull()
    expect(plan.match(/useThemePlain\(\)/)).not.toBeNull()
  })

  test('экран голодания: таймер и полоса сверх цели — акцент темы, не оранжевый', () => {
    const fast = read('src/components/planner/FastingScreen.jsx')
    expect(fast.match(/bigTimer,\s*overGoal && \{ color: colors\.orange \}/)).toBeNull()
    expect(fast.match(/backgroundColor: colors\.accent \}\]\} \/>/)).not.toBeNull()
    expect(fast.match(/overGoal \? colors\.orange : colors\.accent/)).toBeNull()

    expect(fast).toContain('Цель превышена на')
  })

  test('colors.orange на экране голодания остался только у кнопки «Завершить»', () => {
    const fast = read('src/components/planner/FastingScreen.jsx')
    const lines = fast.split('\n')
    const hits = lines
      .map((l, i) => ({ l: l.trim(), n: i + 1 }))
      .filter(({ l }) => l.includes('colors.orange'))
    expect(hits.length).toBeGreaterThan(0)
    for (const { l } of hits) {
      expect(
        l.includes('stopBtn') ||
        l.includes('stopText') ||
        l.includes('<Square') ||
        l.includes('borderColor: colors.orange')
      ).toBe(true)
    }
  })
})
