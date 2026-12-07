// Дисциплина периода — СТРОГИЙ зачёт (просьба Кати 08.12: «сделать
// строгое заполнение — сейчас если есть любая запись, это не правильно.
// Сделай выполнено/не выполнено на сколько процентов»): день считается
// выполненным, когда достигнуты все применимые цели (шаги, вода,
// калории в пределах нормы, сожжённые — dayGoalsMet), а не просто
// «что-то записано». Чип показывает «выполнено X/Y · Z%», полоса —
// процент выполненных дней; «заполнено» (recorded) остаётся в данных.
// Календарь под полосой (DisciplineCalendar): галочка — день выполнен,
// бледная клетка — записи были, но цели не достигнуты, прочерк —
// пропущен. Поверхность — NeonCard (градиентная кайма + ореолы свечения,
// как у всех блоков приложения — правка Кати 25.11), шапка — BodyChip.
// Правка 25.11: тон чипа и полосы — цвета ТЕМЫ: выполнено — ярчайший
// accentBright, больше половины — акцент, мало — полупрозрачный акцент

import { useState } from 'react'
import { Text, View } from 'react-native'
import { CalendarCheck } from 'lucide-react-native'
import { discipline } from '@/lib/data/reports'
import { useHistoryStore } from '@/store/useHistoryStore'
import { useProfileStore } from '@/store/useProfileStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { BodyChip } from '../../ui/BodyChip'
import { NeonCard } from '../../ui/NeonCard'
import { DisciplineCalendar } from './DisciplineCalendar'
import { DayDetailsModal } from '../../home/DayDetailsModal'
import { withAlpha } from '@/lib/themes'
import { useThemeColors } from '@/lib/use-theme'

export function DisciplineCard({ rows }) {
  const themeColors = useThemeColors()
  const goals = useGoalsStore((s) => s.goals)
  const { days, done } = discipline(rows, goals)
  // Процент ВЫПОЛНЕННЫХ дней (строгий зачёт) — чип и полоса считают его
  const pct = days > 0 ? Math.round((done / days) * 100) : 0

  // Тап по клетке календаря — сводка дня (предложение Кати 07.12):
  // данные берутся из тех же сторов, что и в окне истории показателя;
  // сводка живо видит новые записи — история подписана на стор
  const [dayKey, setDayKey] = useState(null)
  const savedDays = useHistoryStore((s) => s.days)
  const weights = useProfileStore((s) => s.weights)

  // Тон полосы и чипа — АКЦЕНТ ТЕМЫ (правка Кати 25.11: «полоска
  // оранжевая — сделать по темам»): выполнено — ярчайший акцент,
  // больше половины — акцент, мало — полупрозрачный акцент
  const tone =
    pct >= 100
      ? themeColors.accentBright
      : pct >= 34
        ? themeColors.accent
        : withAlpha(themeColors.accent, 0.55)
  const textTone = pct >= 100 ? themeColors.accentBright : themeColors.accent

  return (
    <NeonCard
      accessibilityLabel="Дисциплина периода"
      className="p-5"
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="min-w-0 flex-row items-center gap-2">
          <BodyChip icon={<CalendarCheck size={17} />} />
          <Text className="font-bold text-[20px] tracking-tight text-bear-text">
            Дисциплина
          </Text>
        </View>
        <View className="shrink-0 rounded-full bg-bear-accentFaint px-2.5 py-1.5">
          {/* Строгий зачёт (просьба Кати 08.12): «выполнено 5/7 · 71%» —
              день выполнен, когда цели достигнуты, а не просто «что-то
              записано». Полная форма «5 из 7 дней» обрезалась на узких
              экранах (отзыв Кати) — краткая форма без «дней» */}
          <Text className="font-semibold text-[15px]" style={{ color: textTone }}>
            {`выполнено ${done}/${days} · ${pct}%`}
          </Text>
        </View>
      </View>

      {/* Полоса выполнения: доля дней с достигнутыми целями. Трек —
          line темы (белое 6% на светлой «Кремовой» не было видно) */}
      <View className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-bear-line">
        <View className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: tone }} />
      </View>

      {/* Календарь периода: галочка — день выполнен, бледная клетка —
          записи были без целей, прочерк — пропущен; тап — сводка дня.
          Цели передаются — строгий зачёт считается одной формулой с чипом */}
      <DisciplineCalendar rows={rows} goals={goals} onPickDay={setDayKey} />

      <Text className="mt-3 font-sans text-[15px] leading-snug text-bear-dim">
        {days === 0
          ? 'Записей за период пока нет — добавьте шаги, воду или еду, и здесь появится статистика'
          : 'День выполнен, когда цели достигнуты: шаги, вода, калории в пределах нормы, тренировочные калории. Процент — выполненные дни из всех'}
      </Text>

      {/* Сводка дня поверх карточки: тот же экран, что у окна истории
          показателя — вес, калории к цели, шаги, вода, тренировки, сон */}
      <DayDetailsModal
        open={Boolean(dayKey)}
        onClose={() => setDayKey(null)}
        dayKey={dayKey}
        history={savedDays}
        goals={goals}
        weights={weights}
      />
    </NeonCard>
  )
}
