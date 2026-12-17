

import { useEffect, useMemo, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChartColumn } from 'lucide-react-native'
import { ReportsSection } from '@/components/activity/reports/ReportsSection'
import { SoftGlow } from '@/components/ui/SoftGlow'
import { BodyChip } from '@/components/ui/BodyChip'
import { useActivityStore, selectTotalSteps } from '@/store/useActivityStore'
import { useExerciseStore, totalBurned } from '@/store/useExerciseStore'
import { useHistoryStore, dayKeyOf } from '@/store/useHistoryStore'
import { useFoodStore } from '@/store/useFoodStore'
import { useThemeColors } from '@/lib/use-theme'
import { totalConsumed } from '@/lib/data/diary'
import { RANGES, xpForDay } from '@/lib/data/activity'
import { AiChat } from '@/components/home/AiChat'

export default function ActivityScreen() {
  const themeColors = useThemeColors()
  const insets = useSafeAreaInsets()

  const [rangeId, setRangeId] = useState('7d')
  const days = RANGES.find((r) => r.id === rangeId)?.days || 7

  const waterMl = useActivityStore((s) => s.waterMl)
  const extraSteps = useActivityStore(selectTotalSteps)
  const exLogs = useExerciseStore((s) => s.logs)
  const recordToday = useHistoryStore((s) => s.record)
  const entries = useFoodStore((s) => s.entries)

  const steps = extraSteps
  const kcal = totalConsumed(entries)

  const burned = totalBurned(exLogs, dayKeyOf(), steps)
  const mealCount = Object.values(entries).flat().length
  const xp = xpForDay({ steps, waterMl, mealCount, burned })

  useEffect(() => {
    recordToday(dayKeyOf(), { steps, kcal, waterMl, burned, xp })
  }, [steps, kcal, waterMl, burned, xp, recordToday])

  const today = useMemo(
    () => ({ steps, kcal, waterMl, burned, xp }),
    [steps, kcal, waterMl, burned, xp]
  )

  return (
    <View className="flex-1 bg-bear-bg">
      { }
      <SoftGlow id="glowDiaryTR" w={260} h={210} peak={0.32} color={themeColors.accent} style={{ top: -30, right: -60 }} />
      <SoftGlow id="glowDiaryL" w={190} h={210} peak={0.13} color={themeColors.link} style={{ top: 80, left: -56 }} />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          gap: 20,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        { }
        <View className="flex-row items-center gap-3">
          <BodyChip icon={<ChartColumn size={21} />} size={42} />
          <View className="min-w-0 flex-1">
            <Text className="font-extrabold text-[24px] tracking-tight text-bear-text">
              Отчёты
            </Text>
            <Text maxFontSizeMultiplier={1.25} className="font-sans text-[16px] text-bear-dim">
              Средние за период и дисциплина
            </Text>
          </View>
        </View>

        <ReportsSection
          today={today}
          days={days}
          rangeId={rangeId}
          onRangeChange={setRangeId}
        />
      </ScrollView>

      { }
      <AiChat />
    </View>
  )
}
