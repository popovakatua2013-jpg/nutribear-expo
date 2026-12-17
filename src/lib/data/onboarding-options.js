

export const PACE_OPTIONS = [
  { value: 0.25, label: '0.25 кг/нед', hint: 'мягко' },
  { value: 0.5, label: '0.5 кг/нед', hint: 'рекомендуется' },
  { value: 1, label: '1 кг/нед', hint: 'быстро' },
]

export const ACTIVITY_LEVELS = [
  { id: 'sedentary', mult: 1.2, label: 'Сидячая работа или учёба', hint: 'мало движения, нет тренировок' },
  { id: 'light', mult: 1.375, label: 'Лёгкая активность', hint: 'прогулки, 1–3 тренировки в неделю' },
  { id: 'moderate', mult: 1.55, label: 'Средняя', hint: '3–5 тренировок в неделю' },
  { id: 'high', mult: 1.725, label: 'Высокая', hint: '6–7 тренировок в неделю' },
  { id: 'athlete', mult: 1.9, label: 'Тяжёлая физическая работа', hint: 'спорт + физический труд' },
]

export const WORKOUT_OPTIONS = [
  { value: '0', label: 'Не тренируюсь' },
  { value: '1-2', label: '1–2 р/нед' },
  { value: '3-4', label: '3–4 р/нед' },
  { value: '4+', label: '5+ р/нед' },
]

export const WATER_BY_ANSWER = { lt4: 1500, '4-6': 1800, '6-8': 2000, gt8: 2500 }
export const STEPS_BY_ANSWER = { lt3: 3000, '3-5': 5000, '5-8': 7000, '8-12': 10000, gt12: 13000 }

export const SPECIAL_OPTIONS = [
  { id: 'pregnant', label: 'Беременность' },
  { id: 'lactating', label: 'Грудное вскармливание' },
  { id: 'diabetes', label: 'Диабет' },
  { id: 'pcos', label: 'СПКЯ' },
  { id: 'pressure', label: 'Повышенное давление' },
  { id: 'glp1', label: 'Принимаю GLP-1 (Оземпик и аналоги)' },
]
