

import { Droplets, Flame, Footprints, MoonStar, Scale, Sparkles } from 'lucide-react-native'
import { formatNum } from '@/lib/format'
import { formatLiters } from '@/lib/data/reports'
import { fmtSleep } from '@/lib/data/sleep'

export const METRICS = [
  {
    key: 'steps',
    label: 'Шаги',
    gen: 'шагов',
    Icon: Footprints,
    color: '#4ade80',
    invert: false,
    yFmt: (v) => (v >= 1000 ? `${Math.round(v / 1000)}к` : `${Math.round(v)}`),
    fmt: (v) => formatNum(v),
  },
  {
    key: 'kcal',
    label: 'Калории',
    gen: 'калорий',
    Icon: Flame,
    color: '#f87171',
    invert: true,
    yFmt: (v) => `${Math.round(v)}`,
    fmt: (v) => formatNum(v),
  },
  {
    key: 'waterMl',
    label: 'Вода',
    gen: 'воды',
    Icon: Droplets,
    color: '#38bdf8',
    invert: false,
    yFmt: (v) => (v >= 1000 ? `${Math.round(v / 1000)}л` : `${Math.round(v)}`),
    fmt: (v) => formatLiters(v),
  },
  {
    key: 'burned',
    label: 'Сожжено',
    gen: 'сожжённых калорий',
    Icon: Sparkles,
    color: '#fb923c',
    invert: false,
    yFmt: (v) => `${Math.round(v)}`,
    fmt: (v) => formatNum(v),
  },
  {
    key: 'sleepMin',
    label: 'Сон',
    gen: 'сна',
    Icon: MoonStar,
    color: '#c084fc',
    invert: false,
    yFmt: (v) => `${Math.round(v / 60)}ч`,
    fmt: (v) => fmtSleep(v),
  },
]

export const WEIGHT_METRIC = {
  key: 'weight',
  label: 'Вес',
  gen: 'веса',
  Icon: Scale,
  color: '#a78bfa',
  invert: false,
  yFmt: (v) => `${Math.round(v)}`,
  fmt: (v) => `${(Math.round((v || 0) * 10) / 10).toFixed(1).replace('.', ',')} кг`,
}
