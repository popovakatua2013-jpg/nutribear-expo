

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

  const pct = days > 0 ? Math.round((done / days) * 100) : 0

  const [dayKey, setDayKey] = useState(null)
  const savedDays = useHistoryStore((s) => s.days)
  const weights = useProfileStore((s) => s.weights)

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
          { }
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            className="font-semibold text-[15px]"
            style={{ color: textTone }}
          >
            {`выполнено ${done}/${days} · ${pct}%`}
          </Text>
        </View>
      </View>

      { }
      <View className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-bear-line">
        <View className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: tone }} />
      </View>

      { }
      <DisciplineCalendar rows={rows} goals={goals} onPickDay={setDayKey} />

      { }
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
