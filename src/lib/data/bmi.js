

import { ACTIVITY_LEVELS } from './onboarding-options'

import { shortWeekday } from './activity'

export const BMI_CATEGORIES = [
  { id: 'low', min: 0, max: 18.5, range: '< 18.5', label: 'Недостаток веса', color: '#facc15' },
  { id: 'norm', min: 18.5, max: 25, range: '18.5 – 24.9', label: 'Норма', color: '#4ade80' },
  { id: 'over', min: 25, max: 30, range: '25 – 29.9', label: 'Лишний вес', color: '#fb923c' },
  { id: 'obese1', min: 30, max: 35, range: '30 – 34.9', label: 'Ожирение I ст.', color: '#f87171' },
  { id: 'obese2', min: 35, max: Infinity, range: '35+', label: 'Ожирение II–III ст.', color: '#ef4444' },
]

export function calcBmi(weightKg, heightCm) {
  if (!weightKg || !heightCm) return 0
  const h = heightCm / 100
  return Math.round((weightKg / (h * h)) * 10) / 10
}

export function bmiCategory(bmi) {
  return BMI_CATEGORIES.find((c) => bmi >= c.min && bmi < c.max) || BMI_CATEGORIES[0]
}

export function healthyRange(heightCm) {
  const h = (heightCm / 100) ** 2
  return { min: Math.round(18.5 * h), max: Math.round(24.9 * h) }
}

export function gaugeFill(bmi) {
  return Math.min(100, Math.max(8, Math.round((bmi / 40) * 100)))
}

export const RECOMMENDATIONS = {
  low: {
    main: 'Твой вес ниже нормы. Добавь калорий: орехи, творог, бананы — и больше белка в рационе.',
    tips: [
      'Ешь 5–6 раз в день небольшими порциями',
      'Добавь калорий за счёт орехов, бананов и творога',
      'Силовые тренировки помогут набрать мышцы, а не жир',
    ],
  },
  norm: {
    main: 'Твой ИМТ в пределах нормы! Продолжай поддерживать активный образ жизни и сбалансированное питание.',
    tips: [
      'Держи норму калорий каждый день — цели уже настроены',
      'Пей достаточно воды — около 2 литров в день',
      'Ходи не меньше 7 000 шагов в день',
    ],
  },
  over: {
    main: 'Ты немного выше нормы. Небольшой дефицит калорий и прогулки быстро выровняют результат.',
    tips: [
      'Создай дефицит 300–500 ккал в день',
      'Замени сладости на фрукты и ягоды',
      'Добавь 2 000 шагов к своей дневной цели',
    ],
  },
  obese1: {
    main: 'Главное — постепенность. Считай калории, ходи больше и не пропускай приёмы пищи.',
    tips: [
      'Ставь реальную цель: минус 0,5 кг в неделю',
      'Больше белка и овощей — меньше сахара',
      'Отмечай воду и шаги в приложении каждый день',
    ],
  },
  obese2: {
    main: 'Каждый маленький шаг — уже победа. Начни с прогулок, воды и мягкого дефицита калорий.',
    tips: [
      'Начни с ежедневных прогулок по 30 минут',
      'Снижай калории плавно — без резких ограничений',
      'Обсуди план снижения веса с врачом',
    ],
  },
}

const ACTIVITY_SHORT = {
  sedentary: 'Минимальная',
  light: 'Лёгкая',
  moderate: 'Средняя',
  high: 'Высокая',
  athlete: 'Спорт / труд',
}

export const TDEE_LEVELS = ACTIVITY_LEVELS.map((l) => ({
  ...l,
  label: ACTIVITY_SHORT[l.id] || l.label,
}))

export function tdeeMult(id, workouts) {
  const base = TDEE_LEVELS.find((l) => l.id === id)?.mult || 1.375
  if (workouts === '4+' && (id === 'sedentary' || id === 'light')) return 1.55
  return base
}

export function bmrMifflin(sex, age, heightCm, weightKg) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return Math.round(sex === 'male' ? base + 5 : base - 161)
}

export function tdeeKcal(bmr, mult) {
  return Math.round(bmr * mult)
}

export function tdeeExplainer(sex, bmr, mult, tdee) {
  const m = String(Math.round(mult * 1000) / 1000).replace('.', ',')
  const floor = sex === 'male' ? 1500 : 1200
  return (
    `Суточная норма — это базовый обмен, умноженный на коэффициент активности: ` +
    `${bmr} × ${m} ≈ ${tdee} ккал. Выберешь активность выше — норма станет больше. ` +
    `От этой нормы считается цель в «Моей цели» (раздел «Ещё»): дефицит/профицит — ` +
    `по выбранному темпу (0,5 кг/нед — это ±550 ккал в день), но не ниже ${floor} ккал.`
  )
}

export function idealWeightDevine(sex, heightCm) {
  const inchesOver5ft = Math.max(0, (heightCm - 152.4) / 2.54)
  const base = sex === 'male' ? 50 : 45.5
  return Math.round((base + 2.3 * inchesOver5ft) * 10) / 10
}

export function bodyFatPercent(bmi, age, sex) {
  const raw = 1.2 * bmi + 0.23 * age - 10.8 * (sex === 'male' ? 1 : 0) - 5.4
  return Math.round(Math.min(60, Math.max(5, raw)) * 10) / 10
}

export function bodyFatLevel(fatPct, sex) {
  const normMax = sex === 'male' ? 25 : 32
  const obeseMin = sex === 'male' ? 30 : 35
  if (fatPct >= obeseMin) return { id: 'obese', label: 'ожирение', color: '#f87171' }
  if (fatPct >= normMax) return { id: 'pred', label: 'предожирение', color: '#fb923c' }
  return { id: 'norm', label: 'норма', color: '#4ade80' }
}

export function fmtDecimal(n) {
  return (Math.round((n || 0) * 10) / 10).toFixed(1).replace('.', ',')
}

export function weekWeights(weightKg, records) {
  const byDay = {}
  for (const r of records || []) {
    const d = new Date(r.date)
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    if (!(key in byDay)) byDay[key] = r.kg
  }
  const out = []
  const today = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    out.push({
      label: shortWeekday(d),
      kg: Math.round(((key in byDay ? byDay[key] : weightKg) || 0) * 10) / 10,
    })
  }
  return out
}

const dayNum = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()

export function shortDateNum(date) {
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit' }).format(date)
}

export function monthWeights(weightKg, records) {
  const asc = (records || [])
    .map((r) => ({ t: dayNum(new Date(r.date)), kg: r.kg }))
    .sort((a, b) => a.t - b.t)
  const out = []
  const today = new Date()
  for (let i = 27; i >= 0; i -= 3) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const t = dayNum(d)
    let kg = null
    for (const r of asc) {
      if (r.t <= t) kg = r.kg
      else break
    }
    out.push({
      label: shortDateNum(d),
      kg: Math.round(((kg ?? asc[0]?.kg ?? weightKg) || 0) * 10) / 10,
    })
  }
  return out
}

export function allWeights(records) {
  const byDay = new Map()
  for (const r of records || []) {
    const d = new Date(r.date)
    byDay.set(dayNum(d), { d, kg: r.kg })
  }
  return [...byDay.values()]
    .sort((a, b) => a.d - b.d)
    .slice(-24)
    .map(({ d, kg }) => ({ label: shortDateNum(d), kg: Math.round(kg * 10) / 10 }))
}

export function kgToNextCategory(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null
  const h2 = (heightCm / 100) ** 2
  const bmi = weightKg / h2
  const cat = bmiCategory(bmi)
  const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',')

  if (cat.id === 'norm') {
    const { min, max } = healthyRange(heightCm)
    return {
      tone: 'ok',
      text: `Ты уже в лучшей категории! Держи вес в диапазоне ${min}–${max} кг`,
    }
  }

  const GENITIVE = {
    norm: 'Нормы',
    over: 'Лишнего веса',
    obese1: 'Ожирения I ст.',
    obese2: 'Ожирения II–III ст.',
  }
  const idx = BMI_CATEGORIES.findIndex((c) => c.id === cat.id)
  const next = cat.id === 'low' ? BMI_CATEGORIES[1] : BMI_CATEGORIES[idx - 1]
  const bound = cat.id === 'low' ? 18.5 * h2 : (next.max - 0.1) * h2
  const diff = Math.round(Math.abs(weightKg - bound) * 10) / 10
  const sign = cat.id === 'low' ? '+' : '−'
  if (diff < 0.1) return { tone: 'ok', text: 'Совсем чуть-чуть — и следующая категория!' }
  return {
    tone: 'info',
    text: `До «${GENITIVE[next.id] || next.label}» осталось ${sign}${fmt(diff)} кг`,
  }
}

export function weightStrip({
  delta = 0,
  towardGoal = null,
  towardNorm = null,
  goalReached = false,
  goalPendingKg = null,
  gaining = false,
}) {
  if (goalReached) {
    return {
      tone: 'good',
      title: 'Цель достигнута!',
      text: 'Удерживайте результат — взвешивайтесь раз в неделю.',
    }
  }
  if (delta == null) {

    return {
      tone: 'info',
      title: 'Данных пока мало',
      text: 'Запишите вес ещё раз — появится динамика и подсказки.',
    }
  }
  if (delta === 0) {

    if (goalPendingKg != null) {
      return {
        tone: 'push',
        title: 'Вес стоит на месте',
        text: gaining
          ? `До цели ещё ${fmtDecimal(goalPendingKg)} кг. Добавьте калорий — и вес снова сдвинется!`
          : `До цели ещё ${fmtDecimal(goalPendingKg)} кг. Чуть снизьте калорийность — и вес снова сдвинется!`,
      }
    }
    return {
      tone: 'stable',
      title: 'Ваш вес стабилен',
      text: 'Отличная работа! Продолжайте в том же духе.',
    }
  }
  if (towardGoal === true) {
    return {
      tone: 'good',
      title: 'Вес движется к цели',
      text: 'Отличный темп — продолжайте в том же духе!',
    }
  }
  if (towardGoal === false) {
    return {
      tone: 'bad',
      title: 'Вес уходит от цели',
      text: 'Не сдавайтесь — регулярность важнее скорости!',
    }
  }

  if (towardNorm === true) {
    return {
      tone: 'good',
      title: 'Вес движется к норме',
      text: 'Отличный темп — продолжайте в том же духе!',
    }
  }
  if (towardNorm === false) {
    return {
      tone: 'bad',
      title: 'Вес уходит от нормы',
      text: 'Не сдавайтесь — регулярность важнее скорости!',
    }
  }

  if (delta < 0) {
    return {
      tone: 'good',
      title: 'Вес пошёл вниз',
      text: 'Отличный сдвиг — продолжайте в том же духе!',
    }
  }
  return {
    tone: 'stable',
    title: 'Вес пошёл вверх',
    text: 'Следите за динамикой — записи еды и замеры помогут.',
  }
}

export function bodyProgressScore({
  weightKg = 0,
  weights = [],
  goalWeightKg = null,
  heightCm = 0,
  measurements = {},
  now = new Date(),
}) {
  const clamp01 = (x) => Math.min(1, Math.max(0, x))

  const oldest = weights.length ? weights[weights.length - 1] : null
  const atGoal = goalWeightKg != null && Math.abs(weightKg - goalWeightKg) < 0.05
  const hasPath =
    goalWeightKg != null &&
    oldest &&
    weights.length >= 2 &&
    Math.abs(oldest.kg - goalWeightKg) > 0.05
  let weightPart
  if (atGoal) {
    weightPart = 60
  } else if (hasPath) {
    weightPart = clamp01((oldest.kg - weightKg) / (oldest.kg - goalWeightKg)) * 60
  } else if (goalWeightKg != null) {
    weightPart = 24
  } else {
    weightPart =
      { norm: 60, low: 36, over: 32, obese1: 20, obese2: 12 }[
        bmiCategory(calcBmi(weightKg, heightCm)).id
      ] ?? 24
  }

  let measurePart = 0
  for (const key of ['waist', 'belly']) {
    const list = measurements[key] || []
    if (list.length >= 2) {
      const d = Math.round((list[0].cm - list[list.length - 1].cm) * 10) / 10
      measurePart += d <= -1 ? 12.5 : d < 0 ? 9 : d === 0 ? 6 : 3
    } else {
      measurePart += 4
    }
  }

  const withData = Object.keys(measurements).filter(
    (k) => (measurements[k] || []).length > 0
  )
  let regularity = Math.min(3, withData.length) * 4
  if (weights[0]?.date && now - new Date(weights[0].date) <= 7 * 86400000) {
    regularity += 3
  }

  const score = Math.round(
    Math.min(100, Math.max(0, weightPart + measurePart + regularity))
  )
  return { score, caption: scoreCaption(score), stars: scoreStars(score) }
}

export function scoreCaption(score) {
  if (score >= 85) return 'Отличный прогресс!'
  if (score >= 65) return 'Хороший результат!'
  if (score >= 40) return 'Есть движение!'
  return 'Начало положено!'
}

export function scoreStars(score) {
  return Math.round((Math.min(100, Math.max(0, score)) / 20) * 2) / 2
}

export const TIPS_OF_DAY = [
  'Регулярные измерения помогают лучше отслеживать прогресс.',
  'Взвешивайтесь утром натощак — так цифры честнее.',
  'Талия уменьшается даже тогда, когда вес стоит: замеры не врут.',
  'Один сантиметр с талии — это примерно минус килограмм жира.',
  'Стакан воды перед едой — проще держать норму калорий.',
  'Прогулка после ужина помогает и весам, и сну.',
  'Фото-прогресс раз в месяц видит то, что цифры скрывают.',
  'Ставьте цель по весу — путь короче, а мотивация крепче.',
]

export function tipOfDay(now = new Date()) {
  const start = new Date(now.getFullYear(), 0, 0)
  const doy = Math.floor((now.getTime() - start.getTime()) / 86400000)
  return TIPS_OF_DAY[doy % TIPS_OF_DAY.length]
}

export function normStreakWeeks(weightKg, records, heightCm) {
  if (!weightKg || !heightCm) return 0
  const h2 = (heightCm / 100) ** 2
  const inNorm = (kg) => {
    const b = kg / h2
    return b >= 18.5 && b < 25
  }
  if (!inNorm(weightKg)) return 0

  const midnight = (d) => {
    const x = new Date(d)
    x.setHours(0, 0, 0, 0)
    return x.getTime()
  }
  const days = (records || [])
    .map((r) => ({ t: midnight(new Date(r.date)), kg: r.kg }))
    .sort((a, b) => b.t - a.t)
  if (!days.length) return 0

  const lastBad = days.find((d) => !inNorm(d.kg))
  const start = lastBad ? lastBad.t : days[days.length - 1].t
  const today = midnight(new Date())
  const daysIn = Math.floor((today - start) / 86400000)
  return Math.max(0, Math.floor(daysIn / 7))
}
