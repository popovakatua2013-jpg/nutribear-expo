// Помощники календаря-статистики: показатели дня из истории и статус дня
// по калориям (окно «День» на вкладке «Тело»). Все данные уже собираются
// useHistoryStore / useProfileStore / useExerciseStore / useFoodStore —
// здесь только чтение, новые сторы не нужны.
//
// Аудит мёртвого кода 03.12 (запрос Кати): маркеры привычек (dayMarkers),
// серии дней (calcStreak/bestStreak), firstActiveKey и monthSummary
// остались от старого календаря-heatmap и нигде не использовались —
// удалены вместе с приватным isActive и cellKey.

import { dayKeyOf, EMPTY_DAY } from '@/store/useHistoryStore'

// Показатели дня: история + «живое сегодня» поверх (если это сегодня)
export function dayData(history, key, todayLive) {
  const row = { ...EMPTY_DAY, ...(history[key] || {}) }
  if (todayLive && key === dayKeyOf()) {
    Object.keys(todayLive).forEach((f) => {
      if (todayLive[f] != null) row[f] = todayLive[f]
    })
  }
  return row
}

// Статус дня по калориям: 'ok' | 'over' | null
// ok — в пределах 50–110% цели, over — больше 110%, null — нет данных
export function dayStatus(d, goalKcal) {
  if (!d || (!d.kcal && !d.steps && !d.waterMl)) return null
  const target = Math.round(goalKcal || 0)
  if (!target) return null
  if (d.kcal > target * 1.1) return 'over'
  if (d.kcal >= target * 0.5) return 'ok'
  return null
}
