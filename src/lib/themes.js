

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
  good: '#F2C14E',
  warn: '#FFA42C',
  bad: '#FF6F61',
  nutP: '#FFD37E',
  nutF: '#FF9E42',
  nutC: '#E8C86E',
  nutFib: '#C9D45E',
  nutSug: '#FF7BA9',
  mSteps: '#C9D45E',
  mKcal: '#FF9E42',
  mWater: '#52C7E8',
  mBurned: '#FFB740',
  mSleep: '#C79BFF',
  mWeight: '#FFD37E',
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
      bg: '#0B0E08',
      card: '#161D11',
      card2: '#12160D',
      deep: '#0D110B',
      pop: '#1D2613',
      line: 'rgba(153,255,20,0.20)',
      bodyCard: 'rgba(22,29,17,0.92)',
      bodyLine: 'rgba(153,255,20,0.46)',
      text: '#F3FADC',
      sub: '#B6C29A',
      sub2: '#A9B88B',
      dim: '#96A67E',
      soft: '#C9D5AD',
      bright: '#E9EFDB',
      link: '#99FF14',
      accent: '#99FF14',
      accentBright: '#BFFF45',
      accentSoft: '#DEFFA1',
      accentOn: '#0B1104',
      accentFaint: 'rgba(153,255,20,0.14)',
      accentFaint2: 'rgba(153,255,20,0.20)',
      accentFaint3: 'rgba(153,255,20,0.26)',
      accentStrong: 'rgba(153,255,20,0.88)',
      accentBorder: 'rgba(153,255,20,0.45)',
    },
  },

  neonBlue: {
    id: 'neonBlue',
    title: 'Лазурь',
    premium: true,
    colors: {
      bg: '#090D15',
      card: '#131D2D',
      card2: '#101724',
      deep: '#0B101B',
      pop: '#1A283D',
      line: 'rgba(63,169,255,0.20)',
      bodyCard: 'rgba(17,26,41,0.92)',
      bodyLine: 'rgba(63,169,255,0.44)',
      text: '#EAF4FD',
      sub: '#9DB2C6',
      sub2: '#92A8BD',
      dim: '#869DB2',
      soft: '#B2C7D9',
      bright: '#DCE7F1',
      link: '#3FA9FF',
      accent: '#3FA9FF',
      accentBright: '#7CC3FF',
      accentSoft: '#B6E4FF',
      accentOn: '#04101C',
      accentFaint: 'rgba(63,169,255,0.14)',
      accentFaint2: 'rgba(63,169,255,0.20)',
      accentFaint3: 'rgba(63,169,255,0.26)',
      accentStrong: 'rgba(63,169,255,0.88)',
      accentBorder: 'rgba(63,169,255,0.45)',
    },
  },

  neonPurple: {
    id: 'neonPurple',
    title: 'Орхидея',
    premium: true,
    colors: {
      bg: '#0E0817',
      card: '#1E142F',
      card2: '#180F28',
      deep: '#120A1D',
      pop: '#281B3D',
      line: 'rgba(208,107,255,0.20)',
      bodyCard: 'rgba(28,18,45,0.92)',
      bodyLine: 'rgba(208,107,255,0.44)',
      text: '#F4EBFC',
      sub: '#B49CC4',
      sub2: '#A88FB9',
      dim: '#9981A9',
      soft: '#CBB0D8',
      bright: '#EADCF3',
      link: '#D06BFF',
      accent: '#D06BFF',
      accentBright: '#E19AFF',
      accentSoft: '#F0C7FF',
      accentOn: '#120620',
      accentFaint: 'rgba(208,107,255,0.14)',
      accentFaint2: 'rgba(208,107,255,0.20)',
      accentFaint3: 'rgba(208,107,255,0.26)',
      accentStrong: 'rgba(208,107,255,0.88)',
      accentBorder: 'rgba(208,107,255,0.45)',
    },
  },

  neonCyan: {
    id: 'neonCyan',
    title: 'Бирюза',
    premium: true,
    colors: {
      bg: '#071310',
      card: '#112521',
      card2: '#0D1E19',
      deep: '#091713',
      pop: '#172E29',
      line: 'rgba(47,240,207,0.20)',
      bodyCard: 'rgba(15,34,30,0.92)',
      bodyLine: 'rgba(47,240,207,0.44)',
      text: '#E9FAF6',
      sub: '#9DC4BD',
      sub2: '#90B8B1',
      dim: '#82AAA3',
      soft: '#B3D3CC',
      bright: '#DBEFEA',
      link: '#2FF0CF',
      accent: '#2FF0CF',
      accentBright: '#74F3DC',
      accentSoft: '#BDFBF0',
      accentOn: '#04110D',
      accentFaint: 'rgba(47,240,207,0.14)',
      accentFaint2: 'rgba(47,240,207,0.20)',
      accentFaint3: 'rgba(47,240,207,0.26)',
      accentStrong: 'rgba(47,240,207,0.88)',
      accentBorder: 'rgba(47,240,207,0.44)',
    },
  },

  cream: {
    id: 'cream',
    title: 'Кремовая',
    premium: true,
    colors: {
      bg: '#120D07',
      card: '#231A0E',
      card2: '#1D150B',
      deep: '#161009',
      pop: '#2C2112',
      line: 'rgba(255,183,64,0.20)',
      bodyCard: 'rgba(33,25,13,0.92)',
      bodyLine: 'rgba(255,183,64,0.44)',
      text: '#FBF3E4',
      sub: '#BAAE97',
      sub2: '#B0A288',
      dim: '#A09479',
      soft: '#CFC2AB',
      bright: '#F1E3CD',
      link: '#FFB740',
      accent: '#FFB740',
      accentBright: '#FFCC6B',
      accentSoft: '#FFE3AC',
      accentOn: '#1C1204',
      accentFaint: 'rgba(255,183,64,0.14)',
      accentFaint2: 'rgba(255,183,64,0.20)',
      accentFaint3: 'rgba(255,183,64,0.26)',
      accentStrong: 'rgba(255,183,64,0.88)',
      accentBorder: 'rgba(255,183,64,0.45)',
    },
  },
}

for (const id of ['neonLime', 'neonBlue', 'neonPurple', 'neonCyan']) {
  THEMES[id].colors = { ...THEMES[id].colors, ...neonFamily(THEMES[id].colors), ...OVERLAYS_DARK }
}
THEMES.cream.colors = { ...THEMES.cream.colors, ...CREAM_FAMILY, ...OVERLAYS_DARK }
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
