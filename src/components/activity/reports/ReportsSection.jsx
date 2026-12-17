

import { useEffect, useMemo, useRef, useState } from 'react'
import { DeviceEventEmitter, Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Share2 } from 'lucide-react-native'
import { GoalCelebration } from './GoalCelebration'
import { ReportCards } from './ReportCards'
import { WeightTrendCard } from './WeightTrendCard'
import { DisciplineCard } from './DisciplineCard'
import { MetricHistoryModal } from './MetricHistoryModal'
import { NutrientsCard } from './NutrientsCard'
import { ReportExportCard } from './ReportExportCard'
import { SleepModal } from './SleepModal'
import { WeeklyShareCard } from './WeeklyShareCard'
import { DayShareCard } from './DayShareCard'
import { Pills } from '../../ui/Pills'
import { periodTotals, diaryAgeDays, periodLocked } from '@/lib/data/reports'
import { history, RANGES } from '@/lib/data/activity'
import { consumeOpenSleepModal, requestScrollToWeight } from '@/lib/navEvents'
import { useHistoryStore } from '@/store/useHistoryStore'
import { streakOf } from '@/lib/streak'
import { useThemeColors } from '@/lib/use-theme'

export function ReportsSection({
  today,
  days,
  rangeId = '7d',
  onRangeChange = () => {},
}) {
  const themeColors = useThemeColors()
  const [shareOpen, setShareOpen] = useState(false)
  const [dayShareOpen, setDayShareOpen] = useState(false)

  const [sleepOpen, setSleepOpen] = useState(false)

  const [historyMetric, setHistoryMetric] = useState(null)
  const savedDays = useHistoryStore((s) => s.days)
  const streak = streakOf(savedDays)

  const diaryAge = useMemo(() => diaryAgeDays(savedDays), [savedDays])

  const [lockHint, setLockHint] = useState(null)
  const hintTimer = useRef(null)
  useEffect(() => () => clearTimeout(hintTimer.current), [])
  const showLockHint = (days) => {
    setLockHint(
      days === 30
        ? 'Период 30 дней откроется на 30-й день с записями'
        : `Период ${days} дней откроется на ${days}-й день с записями`
    )
    clearTimeout(hintTimer.current)
    hintTimer.current = setTimeout(() => setLockHint(null), 4000)
  }
  const rangeItems = useMemo(
    () => RANGES.map((r) => ({ id: r.id, label: r.label, disabled: periodLocked(r.days, diaryAge) })),
    [diaryAge]
  )
  const changeRange = (id) => {
    const r = RANGES.find((x) => x.id === id)
    if (r && periodLocked(r.days, diaryAge)) {
      showLockHint(r.days)
      return
    }
    setLockHint(null)
    onRangeChange(id)
  }

  useEffect(() => {
    const cur = RANGES.find((r) => r.id === rangeId)
    if (cur && periodLocked(cur.days, diaryAge)) onRangeChange('7d')
  }, [diaryAge, rangeId, onRangeChange])

  useEffect(() => {
    if (consumeOpenSleepModal()) setSleepOpen(true)
    const sub = DeviceEventEmitter.addListener('nutribear/open-sleep', () => setSleepOpen(true))
    return () => sub.remove()
  }, [])

  const rows = useMemo(() => history(days, today), [days, today])

  const totals = useMemo(() => periodTotals(days, 0, today), [days, today])
  const prev = useMemo(() => periodTotals(days, days), [days])

  const recorded = rows.filter((r) => r.steps || r.kcal || r.waterMl || r.burned || r.sleepMin).length

  function handleSelectMetric(id) {
    setHistoryMetric(id)
  }

  function openWeightScreen() {
    router.navigate('/bmi')
    requestScrollToWeight()
  }

  return (
    <View accessibilityLabel="Отчёты" className="gap-3">
      { }
      <View className="flex-row items-center justify-end gap-2">
        <Pressable
          onPress={() => setShareOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Поделиться итогами периода"
          className="shrink-0 flex-row items-center gap-1.5 rounded-full bg-bear-accentFaint px-3 py-1.5 active:opacity-70"
        >
          <Share2 size={15} color={themeColors.link} />
          <Text className="font-semibold text-[16px] text-bear-link">Итоги</Text>
        </Pressable>
        { }
        <Pressable
          onPress={() => setDayShareOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Поделиться итогами дня"
          className="shrink-0 flex-row items-center gap-1.5 rounded-full bg-bear-accentFaint px-3 py-1.5 active:opacity-70"
        >
          <Share2 size={15} color={themeColors.accentBright} />
          <Text className="font-semibold text-[16px]" style={{ color: themeColors.accentBright }}>
            День
          </Text>
        </Pressable>
      </View>

      { }
      <View>
        <Pills
          items={rangeItems}
          value={rangeId}
          onChange={changeRange}
          accessibilityLabel="Период"
        />
        {lockHint && (
          <Text
            maxFontSizeMultiplier={1.2}
            accessibilityLiveRegion="polite"
            className="mt-1.5 font-sans text-[13px] leading-snug text-bear-dim"
          >
            🔒 {lockHint}
          </Text>
        )}
      </View>

      <GoalCelebration />

      <DisciplineCard rows={rows} />

      <ReportCards
        today={today}
        days={days}
        rows={rows}
        onSelectMetric={handleSelectMetric}
        onAddSleep={() => setSleepOpen(true)}
      />

      { }
      <WeightTrendCard />

      <NutrientsCard days={days} />

      { }
      <ReportExportCard days={days} rows={rows} today={today} rangeId={rangeId} />

      <WeeklyShareCard
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        totals={totals}
        prev={prev}
        recorded={recorded}
        streak={streak}
        days={days}
      />

      <DayShareCard open={dayShareOpen} onClose={() => setDayShareOpen(false)} />

      { }
      {historyMetric && (
        <MetricHistoryModal
          open
          onClose={() => setHistoryMetric(null)}
          metricId={historyMetric}
          initialRangeId={rangeId}
          today={today}

          onAdd={
            historyMetric === 'sleepMin'
              ? () => setSleepOpen(true)
              : historyMetric === 'weight'
                ? openWeightScreen
                : undefined
          }
        />
      )}

      { }
      <SleepModal open={sleepOpen} onClose={() => setSleepOpen(false)} />
    </View>
  )
}
