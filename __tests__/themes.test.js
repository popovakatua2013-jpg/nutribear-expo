

const fs = require('fs')
const path = require('path')

const {
  DEFAULT_THEME_ID,
  THEME_ORDER,
  THEME_TOKENS,
  THEMES,
  THEME_ROLL_FORWARD,
  resolveThemeId,
  themeToCssVars,
  withAlpha,
  blendHex,
  bmiTones,
} = require('@/lib/themes')

function luminance(hex) {
  const m = hex.match(/^#([0-9A-Fa-f]{6})$/)
  if (!m) throw new Error(`не hex-цвет: ${hex}`)
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255)
  const lin = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

describe('THEMES: структура палитры', () => {
  test('шесть тем: бесплатная navy-«Классика» + пять Premium (правка 27.11: «Приглушённая» удалена)', () => {
    expect(THEME_ORDER).toEqual([
      'classic',
      'neonLime',
      'neonBlue',
      'neonPurple',
      'neonCyan',
      'cream',
    ])
    expect(THEMES.classic).toBeDefined()

    expect(THEMES.mono).toBeUndefined()

    expect(THEMES.muted).toBeUndefined()
    expect(DEFAULT_THEME_ID).toBe('classic')

    expect(THEMES.lemon).toBeUndefined()
    expect(THEMES.graphite).toBeUndefined()
    expect(THEMES.forest).toBeUndefined()
    expect(THEMES.ocean).toBeUndefined()
    expect(THEMES.plum).toBeUndefined()

    for (const id of ['neonLime', 'neonBlue', 'neonPurple', 'neonCyan', 'cream']) {
      expect(THEMES[id].premium).toBe(true)
    }
  })

  test('«Классика» — прежняя navy, ОДНОТОННАЯ: plain без эффектов и свечения (правка Кати 28.11)', () => {
    const classic = THEMES.classic
    expect(classic.title).toBe('Классика')
    expect(classic.premium).toBe(false)

    expect(classic.plain).toBe(true)
    for (const id of THEME_ORDER.filter((x) => x !== 'classic')) {
      expect(THEMES[id].plain).toBeFalsy()
    }

    expect(classic.colors.accent).toBe(classic.colors.accentBright)
    const lum = (hex) => luminance(hex)

    expect(classic.colors.bg).toBe('#0A1020')
    expect(classic.colors.card).toBe('#121B33')
    expect(classic.colors.accent).toBe('#7B6CF6')
    expect(classic.colors.text).toBe('#EEF2FB')
    expect(lum(classic.colors.bg)).toBeLessThan(0.03)

    expect(lum(classic.colors.bg)).toBeLessThan(lum(classic.colors.deep))
    expect(lum(classic.colors.deep)).toBeLessThan(lum(classic.colors.card))
    expect(lum(classic.colors.card)).toBeLessThan(lum(classic.colors.pop))

    const CLASSIC_FAMILY = {
      good: '#4ade80', warn: '#FBBF24', bad: '#FB7185',
      nutP: '#A78BFA', nutF: '#FB923C', nutC: '#38BDF8',
      nutFib: '#34D399', nutSug: '#F472B6',
      mSteps: '#A78BFA', mKcal: '#A78BFA', mWater: '#C4B5FD',
      mBurned: '#A78BFA', mSleep: '#C4B5FD', mWeight: '#A78BFA',
    }
    for (const [token, color] of Object.entries(CLASSIC_FAMILY)) {
      expect(classic.colors[token]).toBe(color)
    }

    expect(classic.colors.overlay).toContain('255,255,255')
    expect(classic.colors.overlay2).toContain('255,255,255')
  })

  test('подложки overlay/overlay2 у всех тем, у светлых — тёмные тинты (аудит 27.11)', () => {
    for (const id of THEME_ORDER) {
      const c = THEMES[id].colors
      expect(typeof c.overlay).toBe('string')
      expect(typeof c.overlay2).toBe('string')
    }

    for (const id of ['classic', 'neonLime', 'neonBlue', 'neonPurple', 'neonCyan']) {
      expect(THEMES[id].colors.overlay).toContain('255,255,255')
      expect(THEMES[id].colors.overlay2).toContain('255,255,255')
    }

    expect(THEMES.cream.colors.overlay).not.toContain('255,255,255')
  })

  test('семья «Классики» — прежние фирменные цвета — читаются на тёмной card по WCAG AA', () => {
    const c = THEMES.classic.colors
    for (const token of ['good', 'warn', 'bad', 'nutP', 'nutF', 'nutC', 'nutFib', 'nutSug', 'mSteps', 'mKcal', 'mWater', 'mBurned', 'mSleep', 'mWeight']) {
      expect(contrast(c.card, c[token])).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('названия тем (правка 27.11: «менее кричащими» — без «Неон-» в названиях)', () => {
    expect(THEMES.classic.title).toBe('Классика')
    expect(THEMES.neonLime.title).toBe('Лайм')
    expect(THEMES.neonBlue.title).toBe('Лазурь')
    expect(THEMES.neonPurple.title).toBe('Орхидея')
    expect(THEMES.neonCyan.title).toBe('Бирюза')

    expect(THEMES.muted).toBeUndefined()
    expect(THEMES.cream.title).toBe('Кремовая')
  })

  test('пять Premium-тем помечены premium, бесплатная одна — «Классика» (правка 27.11)', () => {
    expect(THEMES.classic.premium).toBe(false)
    for (const id of ['neonLime', 'neonBlue', 'neonPurple', 'neonCyan', 'cream']) {
      expect(THEMES[id].premium).toBe(true)
    }
  })

  test('у каждой темы полный набор токенов (ровно как в tailwind bear.*)', () => {
    for (const id of THEME_ORDER) {
      const theme = THEMES[id]
      expect(theme.id).toBe(id)

      expect(theme.title).toMatch(/^[А-ЯЁ][а-яёА-ЯЁ-]+$/)
      for (const token of THEME_TOKENS) {
        expect(typeof theme.colors[token]).toBe('string')
        expect(theme.colors[token].length).toBeGreaterThan(0)
      }
    }
  })

  test('названия тем уникальны', () => {
    const titles = THEME_ORDER.map((id) => THEMES[id].title)
    expect(new Set(titles).size).toBe(titles.length)
  })

  test('семейства темы: нутриенты/метрики — оттенки неона, точки БЖУ по темам (правка Кати 25.11)', () => {

    const lime = THEMES.neonLime.colors
    expect(lime.nutP).toBe(lime.accentBright)
    expect(lime.nutF).toBe(lime.accent)
    expect(lime.nutC).toBe(lime.accentSoft)
    expect(lime.mWeight).toBe(lime.accent)
    expect(lime.good).toBe(lime.accent)

    expect(lime.bad).toBe('#FB7185')
    expect(lime.warn).toBe('#FBBF24')

    expect(THEMES.neonCyan.colors.nutP).toBe(THEMES.neonCyan.colors.accentBright)
    expect(THEMES.neonCyan.colors.nutP).not.toBe(lime.nutP)
  })

  test('цвета семейств «Кремовой» читаются на бежевом по WCAG AA', () => {
    const c = THEMES.cream.colors
    for (const token of ['good', 'warn', 'bad', 'nutP', 'nutF', 'nutC', 'nutFib', 'nutSug', 'mSteps', 'mKcal', 'mWater', 'mBurned', 'mSleep', 'mWeight']) {
      expect(contrast(c.card, c[token])).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('«Кремовая» — тёплая семья и разведённые слои (правка Кати 25.11)', () => {
    const c = THEMES.cream.colors
    expect(c.good).not.toBe('#166534')
    expect(c.nutC).not.toBe('#0369A1')
    expect(c.mWater).not.toBe('#38bdf8')
    expect(c.mWeight).not.toBe('#4F46E5')
    const L = (hex) => luminance(hex)
    expect(L(c.bg)).toBeLessThan(L(c.card))
    expect(L(c.card2)).toBeLessThan(L(c.card))
    expect(L(c.deep)).toBeLessThan(L(c.card2))
    expect(L(c.pop)).toBeGreaterThan(L(c.card))
    const lm = c.line.match(/rgba\((\d+),(\d+),(\d+),([\d.]+)\)/)
    expect(Number(lm[4])).toBeGreaterThanOrEqual(0.2)
  })

  test('тёмные цветные темы: мягкий акцент референса 28.11 у каждой (правка 28.11: «глазам больно» — фон приглушён, акцент смягчён)', () => {

    const accents = {
      neonLime: '#BEDA62',
      neonBlue: '#62A2DA',
      neonPurple: '#BC62DA',
      neonCyan: '#62DACA',
    }
    for (const [id, accent] of Object.entries(accents)) {
      const c = THEMES[id].colors
      expect(c.accent).toBe(accent)
      expect(c.link).toBe(accent)
      const m = c.bodyLine.match(/rgba\((\d+),(\d+),(\d+),([\d.]+)\)/)
      expect(m).not.toBeNull()
      expect(Number(m[4])).toBeGreaterThanOrEqual(0.4)
      expect(c.accentFaint).toContain(m.slice(1, 4).join(','))

      expect(luminance(c.bg)).toBeGreaterThan(luminance('#040602'))
    }
  })

  test('правка 28.11 «глазам больно»: акценты смягчены до s≈62%, оттенок сохранён (урок 27.11: hue не трогаем)', () => {

    const sat = (hex) => {
      const h = hex.replace('#', '')
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      return (max - min) / (1 - Math.abs(2 * (max + min) / 2 - 1) || 1) / 1
    }
    const hueOf = (hex) => {
      const h = hex.replace('#', '')
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const d = max - min
      if (d === 0) return 0
      if (max === r) return ((60 * (g - b)) / d + 360) % 360
      if (max === g) return (60 * (b - r)) / d + 120
      return (60 * (r - g)) / d + 240
    }
    const macroHue = {
      neonLime: 72,
      neonBlue: 208,
      neonPurple: 282,
      neonCyan: 171,
    }
    for (const [id, oldHue] of Object.entries(macroHue)) {
      const accent = THEMES[id].colors.accent

      expect(sat(accent)).toBeGreaterThanOrEqual(0.5)
      expect(sat(accent)).toBeLessThanOrEqual(0.72)

      expect(Math.abs(hueOf(accent) - oldHue)).toBeLessThanOrEqual(3)
    }
    expect(THEMES.muted).toBeUndefined()
  })

  test('текст НА акценте: тёмный у всех неонов (акценты смягчены 28.11 — стали светлыми) и «Кремовой», белый у «Классики»', () => {

    const darkInk = ['neonLime', 'neonBlue', 'neonPurple', 'neonCyan', 'cream']
    for (const id of darkInk) {
      const on = THEMES[id].colors.accentOn
      expect(on).toMatch(/^#[0-9A-Fa-f]{6}$/)
      expect(luminance(on)).toBeLessThan(0.1)

      expect(contrast(THEMES[id].colors.accent, on)).toBeGreaterThanOrEqual(3)
    }

    expect(THEMES.classic.colors.accentOn).toBe('#FFFFFF')
    expect(contrast(THEMES.classic.colors.accent, '#FFFFFF')).toBeGreaterThan(3)
  })

  test('«Кремовая» — светлая тема: тёмные тексты читаются по WCAG AA', () => {
    const c = THEMES.cream.colors
    expect(contrast(c.bg, '#000000')).toBeGreaterThan(6)
    expect(contrast(c.card, c.text)).toBeGreaterThan(9)
    expect(contrast(c.card, c.sub)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c.card, c.sub2)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c.card, c.dim)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c.card, c.link)).toBeGreaterThanOrEqual(4.5)
  })

  test('«Классика» — тёмная navy: тексты читаются по WCAG AA', () => {
    const c = THEMES.classic.colors
    expect(contrast(c.bg, c.text)).toBeGreaterThan(12)
    expect(contrast(c.card, c.text)).toBeGreaterThan(9)
    expect(contrast(c.card, c.sub)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c.card, c.sub2)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c.card, c.dim)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c.card, c.link)).toBeGreaterThanOrEqual(4.5)

    expect(contrast(c.accent, c.accentOn)).toBeGreaterThan(3)
  })

  test('тёмные неоновые темы: вторичные тексты читаются по WCAG AA', () => {
    for (const id of ['neonLime', 'neonBlue', 'neonPurple', 'neonCyan']) {
      const c = THEMES[id].colors
      expect(luminance(c.bg)).toBeLessThan(0.03)
      expect(contrast(c.card, c.text)).toBeGreaterThan(9)
      expect(contrast(c.card, c.sub)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(c.card, c.sub2)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(c.card, c.dim)).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('resolveThemeId: гейтинг по подписке и переезд старых выборов', () => {
  test('премиум-тема без подписки → «Классика»; бесплатная доступна всем (удалённая «Приглушённая» — тоже дефолт)', () => {
    for (const id of ['neonLime', 'neonBlue', 'neonPurple', 'neonCyan', 'cream']) {
      expect(resolveThemeId(id, false)).toBe('classic')
    }

    expect(resolveThemeId('classic', false)).toBe('classic')
    expect(resolveThemeId('classic', true)).toBe('classic')

    expect(resolveThemeId('muted', true)).toBe('classic')
    expect(resolveThemeId('muted', false)).toBe('classic')
  })

  test('премиум-тема с подпиской → сама тема', () => {
    for (const id of ['neonLime', 'neonBlue', 'neonPurple', 'neonCyan', 'cream']) {
      expect(resolveThemeId(id, true)).toBe(id)
    }
  })

  test('старые выборы переезжают: чёрно-белая (mono) и «графит» → «Классика» (правка Кати 28.11)', () => {
    expect(THEME_ROLL_FORWARD).toEqual({
      lemon: 'neonLime',
      ocean: 'neonBlue',
      plum: 'neonPurple',
      forest: 'neonCyan',
      graphite: 'classic',
      mono: 'classic',
    })
    expect(resolveThemeId('lemon', true)).toBe('neonLime')
    expect(resolveThemeId('ocean', true)).toBe('neonBlue')
    expect(resolveThemeId('plum', true)).toBe('neonPurple')
    expect(resolveThemeId('forest', true)).toBe('neonCyan')

    expect(resolveThemeId('mono', true)).toBe('classic')
    expect(resolveThemeId('mono', false)).toBe('classic')
    expect(resolveThemeId('graphite', true)).toBe('classic')

    expect(resolveThemeId('lemon', false)).toBe('classic')
  })

  test('неизвестный/битый id → «Классика» (безопасный дефолт)', () => {
    expect(resolveThemeId('nope', true)).toBe('classic')
    expect(resolveThemeId(null, true)).toBe('classic')
    expect(resolveThemeId(undefined, false)).toBe('classic')
  })
})

describe('themeToCssVars: карта CSS-переменных', () => {
  test('ключи --nb-* на все токены, значения — цвета темы', () => {
    const vars = themeToCssVars(THEMES.neonCyan)
    expect(Object.keys(vars)).toHaveLength(THEME_TOKENS.length)
    for (const token of THEME_TOKENS) {
      expect(vars[`--nb-${token}`]).toBe(THEMES.neonCyan.colors[token])
    }
  })
})

describe('страховка: fallback-значения tailwind.config.js = «Классика»', () => {

  const config = fs.readFileSync(
    path.join(__dirname, '../tailwind.config.js'),
    'utf8'
  )
  const calls = [...config.matchAll(/bearVar\('([A-Za-z0-9]+)', '([^']+)'\)/g)].map(
    ([, token, fallback]) => ({ token, fallback })
  )

  test('в конфиге заданы все токены темы', () => {
    expect(calls.map((c) => c.token).sort()).toEqual([...THEME_TOKENS].sort())
  })

  test('каждый fallback дословно равен цвету «Классики» (темы по умолчанию)', () => {
    const def = THEMES[DEFAULT_THEME_ID].colors
    for (const { token, fallback } of calls) {
      expect(fallback).toBe(def[token])
    }
  })
})

describe('помощники цвета: withAlpha / blendHex / bmiTones (правка Кати 25.11)', () => {
  test('withAlpha: hex → rgba с нужной альфой (ореолы свечения NeonCard)', () => {
    expect(withAlpha('#C9F31D', 0.5)).toBe('rgba(201, 243, 29, 0.5)')
    expect(withAlpha('#0A1020', 0.16)).toBe('rgba(10, 16, 32, 0.16)')
  })

  test('withAlpha: не-hex (rgba/undefined) возвращается как есть', () => {
    const rgba = 'rgba(255,255,255,0.08)'
    expect(withAlpha(rgba, 0.5)).toBe(rgba)
    expect(withAlpha(undefined, 0.5)).toBeUndefined()
    expect(withAlpha('#F3F', 0.5)).toBe('#F3F')
  })

  test('blendHex: края и середина', () => {
    expect(blendHex('#000000', '#FFFFFF', 0)).toBe('#000000')
    expect(blendHex('#000000', '#FFFFFF', 1)).toBe('#ffffff')
    expect(blendHex('#000000', '#FFFFFF', 0.5)).toBe('#808080')
    expect(blendHex('#FBBF24', '#FB7185', 0.5)).toBe('#fb9855')
    expect(blendHex('rgba(1,2,3,1)', '#FFFFFF', 0.2)).toBe('rgba(1,2,3,1)')
  })

  test('bmiTones: все категории ИМТ имеют тон из семьи темы', () => {
    for (const id of THEME_ORDER) {
      const tones = bmiTones(THEMES[id].colors)
      for (const cat of ['low', 'norm', 'over', 'obese1', 'obese2']) {
        expect(typeof tones[cat]).toBe('string')
        expect(tones[cat].length).toBeGreaterThan(0)
      }

      expect(tones.norm).not.toBe(tones.over)
      expect(tones.over).not.toBe(tones.obese1)
    }
  })

  test('bmiTones: тона привязаны к теме (правка Кати 27.11: «кольцо по цветам темы»)', () => {
    const classic = THEMES.classic.colors
    const tClassic = bmiTones(classic)
    expect(tClassic.norm).toBe(classic.good)
    expect(tClassic.obese1).toBe(classic.bad)
    expect(tClassic.low).toBe(classic.dim)
    expect(tClassic.over).toBe(classic.sub)

    const cream = THEMES.cream.colors
    expect(bmiTones(cream).norm).toBe(cream.good)
    expect(bmiTones(cream).norm).toBe('#A16207')

    const lime = THEMES.neonLime.colors
    expect(bmiTones(lime).norm).toBe(lime.accent)
    expect(bmiTones(lime).obese1).toBe(lime.bad)

    const azure = THEMES.neonBlue.colors
    expect(bmiTones(azure).low).not.toBe(azure.warn)
  })
})
