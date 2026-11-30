// Цвет уведомлений — по активной теме оформления (просьба Кати 30.11:
// «уведомления на лаймовой теме темно синие из темы классика, нужно
// сделать по темам»).
//
// Раньше акцентный цвет пушка был один на всё приложение — #7B6CF6
// (config-плагин expo-notifications в app.json), то есть всегда цвет
// «Классики», в какой бы теме приложение ни было. В SDK 58 API
// setNotificationColorAsync удалён, но нативный сборщик контента
// читает поле color из payload (ArgumentsNotificationContentBuilder
// → Color.parseColor) — поэтому reminders.js подставляет акцент
// активной темы в content каждого уведомления через обёртку
// schedulePush, а агент перепланирует пушки при смене темы.
//
// Тест — статический аудит исходников (компоненты и нативные модули
// в jsdom не рендерятся).

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('уведомления — цвет по активной теме', () => {
  const reminders = read('src/lib/reminders.js')

  test('все пушки планируются через обёртку schedulePush, прямых вызовов нет', () => {
    expect(reminders.match(/function schedulePush\(request\)/)).not.toBeNull()
    // Ни одного прямого вызова мимо обёртки (кроме самой обёртки)
    const direct = (reminders.match(/Notifications\.scheduleNotificationAsync\(/g) || []).length
    expect(direct).toBe(1) // только внутри schedulePush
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
    // Подписки снимаются в cleanup агента
    expect(reminders).toContain('themeUnsub()')
    expect(reminders).toContain('proUnsub()')
  })

  test('config-плагин остаётся как запасной цвет «Классики» по умолчанию', () => {
    const appCfg = read('app.json')
    expect(appCfg).toContain('"color": "#7B6CF6"')
  })

  test('акценты тем — валидные hex для Color.parseColor на Android', () => {
    const themes = read('src/lib/themes.js')
    // Все акценты всех тем — '#RRGGBB' (нативный Color.parseColor
    // принимает только этот формат из того, что мы используем)
    const accents = [...themes.matchAll(/accent: '(#[0-9A-Fa-f]{6})'/g)].map((m) => m[1])
    expect(accents.length).toBeGreaterThanOrEqual(6) // по одному на каждую тему
    for (const a of accents) {
      expect(a).toMatch(/^#[0-9A-Fa-f]{6}$/)
    }
  })
})
