

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('уведомления — цвет по активной теме', () => {
  const reminders = read('src/lib/reminders.js')

  test('все пушки планируются через обёртку schedulePush, прямых вызовов нет', () => {
    expect(reminders.match(/function schedulePush\(request\)/)).not.toBeNull()

    const direct = (reminders.match(/Notifications\.scheduleNotificationAsync\(/g) || []).length
    expect(direct).toBe(1)
    expect((reminders.match(/schedulePush\(\{/g) || []).length).toBeGreaterThan(5)
  })

  test('обёртка подставляет color в content каждого уведомления', () => {
    expect(reminders.match(/content: \{ \.\.\.request\.content, color: activeAccent\(\) \}/)).not.toBeNull()
  })

  test('activeAccent читает РЕАЛЬНУЮ тему (id + pro), а не зашитый цвет', () => {
    expect(reminders).toContain("useUiPrefsStore.getState().themeId")
    expect(reminders).toContain('useProStore.getState().pro')
    expect(reminders).toContain('resolveThemeId(themeId, pro)')
    expect(reminders).toContain("from '@/lib/themes'")
  })

  test('агент перепланирует уведомления при смене темы и Premium-статуса', () => {
    expect(reminders.match(/useUiPrefsStore\.subscribe\(\(s, prev\) => \{\s*\n\s*if \(s\.themeId !== prev\.themeId\) rescheduleReminders\(\)/)).not.toBeNull()
    expect(reminders.match(/useProStore\.subscribe\(\(s, prev\) => \{\s*\n\s*if \(s\.pro !== prev\.pro\) rescheduleReminders\(\)/)).not.toBeNull()

    expect(reminders).toContain('themeUnsub()')
    expect(reminders).toContain('proUnsub()')
  })

  test('config-плагин остаётся как запасной цвет «Классики» по умолчанию', () => {
    const appCfg = read('app.json')
    expect(appCfg).toContain('"color": "#7B6CF6"')
  })

  test('акценты тем — валидные hex для Color.parseColor на Android', () => {
    const themes = read('src/lib/themes.js')

    const accents = [...themes.matchAll(/accent: '(#[0-9A-Fa-f]{6})'/g)].map((m) => m[1])
    expect(accents.length).toBeGreaterThanOrEqual(6)
    for (const a of accents) {
      expect(a).toMatch(/^#[0-9A-Fa-f]{6}$/)
    }
  })
})
