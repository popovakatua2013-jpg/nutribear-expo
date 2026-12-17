

export const DEFAULT_THEME_ID = 'classic'

export const THEME_ORDER = [
  'classic',
  'neonLime',
  'neonBlue',
  'neonPurple',
  'neonCyan',
  'cream',
]

export const THEME_TOKENS = [
  'bg', 'card', 'card2', 'deep', 'pop', 'line', 'bodyCard', 'bodyLine',
  'text', 'sub', 'sub2', 'dim', 'soft', 'bright', 'link',

  'accent', 'accentBright', 'accentSoft', 'accentOn',
  'accentFaint', 'accentFaint2', 'accentFaint3', 'accentStrong', 'accentBorder',

  'good', 'warn', 'bad',

  'nutP', 'nutF', 'nutC', 'nutFib', 'nutSug',

  'mSteps', 'mKcal', 'mWater', 'mBurned', 'mSleep', 'mWeight',

  'overlay', 'overlay2',
]

const OVERLAYS_DARK = { overlay: 'rgba(255,255,255,0.05)', overlay2: 'rgba(255,255,255,0.10)' }
const OVERLAYS_CREAM = { overlay: 'rgba(112,82,28,0.07)', overlay2: 'rgba(112,82,28,0.13)' }

function neonFamily(a) {
  return {
    good: a.accent,
    warn: '#FBBF24',
    bad: '#FB7185',
    nutP: a.accentBright,
    nutF: a.accent,
    nutC: a.accentSoft,
    nutFib: a.sub,
    nutSug: a.dim,
    mSteps: a.accentBright,
    mKcal: a.accent,
    mWater: a.accentSoft,
    mBurned: a.accentBright,
    mSleep: a.accentSoft,
    mWeight: a.accent,
  }
}

const CREAM_FAMILY = {
  good: '#A16207',
  warn: '#8A4B0F',
  bad: '#A93B2A',
  nutP: '#B45309',
  nutF: '#A93B2A',
  nutC: '#7C6A12',
  nutFib: '#5F7014',
  nutSug: '#9D3B5B',
  mSteps: '#5F7014',
  mKcal: '#A93B2A',
  mWater: '#3F6C8C',
  mBurned: '#A85412',
  mSleep: '#7A5C9E',
  mWeight: '#7A5C3E',
}

const PURPLE_ACCENTS = {
  accent: '#7B6CF6',
  accentBright: '#7B6CF6',
  accentSoft: '#C4B5FD',
  accentOn: '#FFFFFF',
  accentFaint: 'rgba(123,108,246,0.10)',
  accentFaint2: 'rgba(123,108,246,0.16)',
  accentFaint3: 'rgba(123,108,246,0.20)',
  accentStrong: 'rgba(123,108,246,0.80)',
  accentBorder: 'rgba(123,108,246,0.42)',
}

const CLASSIC_FAMILY = {
  good: '#4ade80',
  warn: '#FBBF24',
  bad: '#FB7185',
  nutP: '#A78BFA',
  nutF: '#FB923C',
  nutC: '#38BDF8',
  nutFib: '#34D399',
  nutSug: '#F472B6',
  mSteps: '#A78BFA',
  mKcal: '#A78BFA',
  mWater: '#C4B5FD',
  mBurned: '#A78BFA',
  mSleep: '#C4B5FD',
  mWeight: '#A78BFA',
}

export const THEMES = {

  classic: {
    id: 'classic',
    title: 'Классика',
    premium: false,
    plain: true,
    colors: {
      bg: '#0A1020',
      card: '#121B33',
      card2: '#111C38',
      deep: '#0C1327',
      pop: '#131E3A',
      line: 'rgba(255,255,255,0.08)',
      bodyCard: 'rgba(29,18,64,0.82)',
      bodyLine: 'rgba(168,85,247,0.30)',
      text: '#EEF2FB',
      sub: '#A5AECB',
      sub2: '#98A2C2',
      dim: '#8B96B8',
      soft: '#AEB9D9',
      bright: '#C7D2F0',
      link: '#6C8CFF',
      ...PURPLE_ACCENTS,
      ...OVERLAYS_DARK,
    },
  },

  neonLime: {
    id: 'neonLime',
    title: 'Лайм',
    premium: true,
    colors: {
      bg: '#1C220A',
      card: '#252D0E',
      card2: '#22280D',
      deep: '#141807',
      pop: '#303913',
      line: 'rgba(190,218,98,0.14)',
      bodyCard: 'rgba(42,50,14,0.90)',
      bodyLine: 'rgba(190,218,98,0.42)',
      text: '#F2FADC',
      sub: '#B3BD93',
      sub2: '#A9B389',
      dim: '#A0AA80',
      soft: '#C7D1A9',
      bright: '#E7ECD5',
      link: '#BEDA62',
      accent: '#BEDA62',
      accentBright: '#D0E198',
      accentSoft: '#E0E9C4',
      accentOn: '#22280D',
      accentFaint: 'rgba(190,218,98,0.12)',
      accentFaint2: 'rgba(190,218,98,0.18)',
      accentFaint3: 'rgba(190,218,98,0.24)',
      accentStrong: 'rgba(190,218,98,0.85)',
      accentBorder: 'rgba(190,218,98,0.55)',
    },
  },

  neonBlue: {
    id: 'neonBlue',
    title: 'Лазурь',
    premium: true,
    colors: {
      bg: '#0A1622',
      card: '#0E1E2D',
      card2: '#0D1B28',
      deep: '#071018',
      pop: '#132839',
      line: 'rgba(98,162,218,0.14)',
      bodyCard: 'rgba(16,34,45,0.90)',
      bodyLine: 'rgba(98,162,218,0.42)',
      text: '#EAF4FD',
      sub: '#93AABD',
      sub2: '#89A0B3',
      dim: '#8097AA',
      soft: '#A9BED1',
      bright: '#D5E1EC',
      link: '#62A2DA',
      accent: '#62A2DA',
      accentBright: '#98BFE1',
      accentSoft: '#C4D7E9',
      accentOn: '#0D1B28',
      accentFaint: 'rgba(98,162,218,0.12)',
      accentFaint2: 'rgba(98,162,218,0.18)',
      accentFaint3: 'rgba(98,162,218,0.24)',
      accentStrong: 'rgba(98,162,218,0.85)',
      accentBorder: 'rgba(98,162,218,0.55)',
    },
  },

  neonPurple: {
    id: 'neonPurple',
    title: 'Орхидея',
    premium: true,
    colors: {
      bg: '#1C0A22',
      card: '#250E2D',
      card2: '#210D28',
      deep: '#140718',
      pop: '#301339',
      line: 'rgba(188,98,218,0.14)',
      bodyCard: 'rgba(42,16,45,0.90)',
      bodyLine: 'rgba(188,98,218,0.42)',
      text: '#F4EBFC',
      sub: '#B393BD',
      sub2: '#A989B3',
      dim: '#A080AA',
      soft: '#C7A9D1',
      bright: '#E6D5EC',
      link: '#BC62DA',
      accent: '#BC62DA',
      accentBright: '#CF98E1',
      accentSoft: '#DFC4E9',
      accentOn: '#210D28',
      accentFaint: 'rgba(188,98,218,0.12)',
      accentFaint2: 'rgba(188,98,218,0.18)',
      accentFaint3: 'rgba(188,98,218,0.24)',
      accentStrong: 'rgba(188,98,218,0.85)',
      accentBorder: 'rgba(188,98,218,0.55)',
    },
  },

  neonCyan: {
    id: 'neonCyan',
    title: 'Бирюза',
    premium: true,
    colors: {
      bg: '#0A221E',
      card: '#0E2D29',
      card2: '#0D2824',
      deep: '#071815',
      pop: '#133934',
      line: 'rgba(98,218,202,0.14)',
      bodyCard: 'rgba(16,50,41,0.90)',
      bodyLine: 'rgba(98,218,202,0.42)',
      text: '#E9FAF6',
      sub: '#93BDB8',
      sub2: '#89B3AE',
      dim: '#80AAA5',
      soft: '#A9D1CB',
      bright: '#D5ECE9',
      link: '#62DACA',
      accent: '#62DACA',
      accentBright: '#98E1D7',
      accentSoft: '#C4E9E4',
      accentOn: '#0D2824',
      accentFaint: 'rgba(98,218,202,0.12)',
      accentFaint2: 'rgba(98,218,202,0.18)',
      accentFaint3: 'rgba(98,218,202,0.24)',
      accentStrong: 'rgba(98,218,202,0.85)',
      accentBorder: 'rgba(98,218,202,0.55)',
    },
  },

  cream: {
    id: 'cream',
    title: 'Кремовая',
    premium: true,
    colors: {
      bg: '#E8D6AC',
      card: '#FFF6E4',
      card2: '#F0E1BC',
      deep: '#DEC794',
      pop: '#FFFBF0',
      line: 'rgba(112,82,28,0.26)',
      bodyCard: 'rgba(255,250,238,0.92)',
      bodyLine: 'rgba(217,142,26,0.46)',
      text: '#3B2F1A',
      sub: '#6E5C3C',
      sub2: '#675633',
      dim: '#6B5934',
      soft: '#5D4C2C',
      bright: '#241C0C',
      link: '#9A6108',
      accent: '#E29A2E',
      accentBright: '#B97A12',
      accentSoft: '#9A6B10',
      accentOn: '#3A2A08',
      accentFaint: 'rgba(226,154,46,0.16)',
      accentFaint2: 'rgba(226,154,46,0.22)',
      accentFaint3: 'rgba(226,154,46,0.28)',
      accentStrong: 'rgba(226,154,46,0.90)',
      accentBorder: 'rgba(217,142,26,0.52)',
    },
  },
}

for (const id of ['neonLime', 'neonBlue', 'neonPurple', 'neonCyan']) {
  THEMES[id].colors = { ...THEMES[id].colors, ...neonFamily(THEMES[id].colors), ...OVERLAYS_DARK }
}
THEMES.cream.colors = { ...THEMES.cream.colors, ...CREAM_FAMILY, ...OVERLAYS_CREAM }
THEMES.classic.colors = { ...THEMES.classic.colors, ...CLASSIC_FAMILY }

export const METRIC_TOKENS = {
  steps: 'mSteps',
  kcal: 'mKcal',
  waterMl: 'mWater',
  burned: 'mBurned',
  sleepMin: 'mSleep',
  weight: 'mWeight',
}

export const THEME_ROLL_FORWARD = {
  lemon: 'neonLime',
  ocean: 'neonBlue',
  plum: 'neonPurple',
  forest: 'neonCyan',
  graphite: 'classic',
  mono: 'classic',
}

export function resolveThemeId(themeId, pro) {
  const id = THEME_ROLL_FORWARD[themeId] || themeId
  const theme = THEMES[id]
  if (!theme) return DEFAULT_THEME_ID
  if (theme.premium && !pro) return DEFAULT_THEME_ID
  return id
}

export function themeToCssVars(theme) {
  const out = {}
  for (const key of THEME_TOKENS) {
    out[`--nb-${key}`] = theme.colors[key]
  }
  return out
}

export function withAlpha(color, alpha) {
  if (typeof color !== 'string') return color
  const m = /^#([0-9A-Fa-f]{6})$/.exec(color.trim())
  if (!m) return color
  const n = parseInt(m[1], 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

export function blendHex(a, b, t) {
  const pa = /^#([0-9A-Fa-f]{6})$/.exec(String(a || '').trim())
  const pb = /^#([0-9A-Fa-f]{6})$/.exec(String(b || '').trim())
  if (!pa || !pb) return t < 0.5 ? a : b
  const na = parseInt(pa[1], 16)
  const nb = parseInt(pb[1], 16)
  const mix = (sa, sb) => Math.round(sa + (sb - sa) * t)
  const hex = (v) => v.toString(16).padStart(2, '0')
  return `#${hex(mix((na >> 16) & 255, (nb >> 16) & 255))}${hex(
    mix((na >> 8) & 255, (nb >> 8) & 255)
  )}${hex(mix(na & 255, nb & 255))}`
}

export function bmiTones(colors) {
  return {
    low: colors.dim,
    norm: colors.good,
    over: colors.sub,
    obese1: colors.bad,
    obese2: colors.bad,
  }
}
