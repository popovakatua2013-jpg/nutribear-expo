

import { useEffect, useMemo, useState } from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { ArrowDownRight, ArrowUpRight, Plus } from 'lucide-react-native'
import ModalClose from '../../ui/ModalClose'
import { RANGES, dotDateFromKey, history, shortWeekday } from '@/lib/data/activity'
import { METRICS, WEIGHT_METRIC } from '@/lib/data/metrics'
import {
  bestDay,
  bestDays,
  closestToGoal,
  dailyAverage,
  dayHasRecords,
  dayLevel,
  deltaDisplay,
  deltaTone,
  diaryAgeDays,
  periodLocked,
  prevLabel,
  weekdayAverages,
  weightByDay,
} from '@/lib/data/reports'
import { dayKeyOf, useHistoryStore } from '@/store/useHistoryStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useProfileStore } from '@/store/useProfileStore'
import { fmtDecimal, healthyRange } from '@/lib/data/bmi'
import { METRIC_TOKENS } from '@/lib/themes'
import { Pills } from '../../ui/Pills'
import { DayDetailsModal } from '../../home/DayDetailsModal'
import { useThemeColors, useThemePlain } from '@/lib/use-theme'
import { useSheetPad } from '@/lib/useSheetPad'

const GOAL_KEY = { steps: 'steps', kcal: 'kcal', waterMl: 'waterMl', burned: 'burnKcal', sleepMin: 'sleepMin' }
const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const DOT = 12
const WD_COL = 20
const CHART_H = 84
const BUBBLE_H = 18

const STUB_FALLBACK = 'rgba(255,255,255,0.09)'
const stubOf = (themeColors) => (themeColors && themeColors.overlay2) || STUB_FALLBACK

function wdDateLabel(key) {
  const d = new Date(`${key}T00:00:00`)
  if (Number.isNaN(d.getTime())) return ''
  return `${shortWeekday(d)}, ${dotDateFromKey(key)}`
}

function levelColor(metric, level, themeColors) {
  const mc = (themeColors && METRIC_TOKENS[metric.key] && themeColors[METRIC_TOKENS[metric.key]]) || metric.color
  if (level === 'met') return mc
  if (level === 'mid') return `${mc}99`
  if (level === 'low') return `${mc}40`
  if (level === 'over') return themeColors ? themeColors.bad : '#f87171'
  return stubOf(themeColors)
}

function legendOf(metric) {
  if (metric.key === 'kcal') {
    return [
      ['met', 'в норме'],
      ['mid', 'до +15%'],
      ['over', 'перебор'],
      ['none', 'нет записей'],
    ]
  }
  if (metric.key === 'weight') {
    return [
      ['met', 'есть взвешивание'],
      ['none', 'нет взвешиваний'],
    ]
  }
  return [
    ['met', 'цель'],
    ['mid', 'больше половины'],
    ['low', 'были записи'],
    ['none', 'нет записей'],
  ]
}

function labelIndexes(len) {
  if (len <= 7) return null
  const mid = Math.floor((len - 1) / 2)
  return [0, mid, len - 1]
}

function CapLabel({ children, style, lines = 1 }) {
  return (
    <Text
      numberOfLines={lines}
      adjustsFontSizeToFit
      minimumFontScale={0.8}
      maxFontSizeMultiplier={1.2}
      className="font-sans text-[12.5px] font-semibold text-bear-dim"
      style={[{ textTransform: 'uppercase', letterSpacing: 0.8 }, style]}
    >
      {children}
    </Text>
  )
}

function Glass({ children, className = '', style }) {
  return (
    <View className={`rounded-2xl border border-bear-line bg-bear-overlay ${className}`} style={style}>
      {children}
    </View>
  )
}

function MetricTile({ metric }) {
  const themeColors = useThemeColors()
  const plain = useThemePlain()
  const mc = themeColors[METRIC_TOKENS[metric.key]] || metric.color
  const box = { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }
  if (plain) {
    return (
      <View style={[box, { backgroundColor: mc }]}>
        <metric.Icon size={22} color={themeColors.accentOn} />
      </View>
    )
  }
  return (
    <LinearGradient
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      colors={[mc, themeColors.accent]}
      style={box}
    >
      <metric.Icon size={22} color={themeColors.accentOn} />
    </LinearGradient>
  )
}

function AvgBubble({ metric }) {
  const themeColors = useThemeColors()
  const plain = useThemePlain()
  const mc = themeColors[METRIC_TOKENS[metric.key]] || metric.color
  const box = { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }
  if (plain) {
    return (
      <View style={[box, { backgroundColor: mc }]}>
        <metric.Icon size={19} color={themeColors.accentOn} />
      </View>
    )
  }
  return (
    <LinearGradient
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      colors={[mc, `${mc}77`]}
      style={box}
    >
      <metric.Icon size={19} color={themeColors.accentOn} />
    </LinearGradient>
  )
}

function ValueChip({ metric, value }) {
  const themeColors = useThemeColors()
  const plain = useThemePlain()
  const mc = themeColors[METRIC_TOKENS[metric.key]] || metric.color
  const box = { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, maxWidth: 100 }
  if (plain) {
    return (
      <View style={[box, { backgroundColor: mc }]}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          maxFontSizeMultiplier={1.1}
          className="font-bold text-[15.5px]"
          style={{ color: themeColors.accentOn }}
        >
          {value}
        </Text>
      </View>
    )
  }
  return (
    <LinearGradient
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      colors={[mc, `${mc}B3`]}
      style={box}
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        maxFontSizeMultiplier={1.1}
        className="font-bold text-[15.5px]"
        style={{ color: themeColors.accentOn }}
      >
        {value}
      </Text>
    </LinearGradient>
  )
}

function RankBubble({ metric, n }) {
  const themeColors = useThemeColors()
  const plain = useThemePlain()
  const mc = themeColors[METRIC_TOKENS[metric.key]] || metric.color
  const box = { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }
  if (plain) {
    return (
      <View style={[box, { backgroundColor: mc }]}>
        <Text className="font-bold text-[13.5px]" style={{ color: themeColors.accentOn }}>{n}</Text>
      </View>
    )
  }
  return (
    <LinearGradient
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      colors={[mc, `${mc}66`]}
      style={box}
    >
      <Text className="font-bold text-[13.5px]" style={{ color: themeColors.accentOn }}>{n}</Text>
    </LinearGradient>
  )
}

export function MetricHistoryModal({
  open,
  onClose = () => {},
  metricId = 'steps',
  initialRangeId = '30d',
  today,
  onAdd,
}) {
  const themeColors = useThemeColors()

  const sheetPad = useSheetPad()
  const goals = useGoalsStore((s) => s.goals)
  const savedDays = useHistoryStore((s) => s.days)
  const weights = useProfileStore((s) => s.weights)
  const heightCm = useProfileStore((s) => s.heightCm)
  const metric = metricId === 'weight' ? WEIGHT_METRIC : METRICS.find((m) => m.key === metricId) || METRICS[0]
  const isWeight = metric.key === 'weight'

  const mc = themeColors[METRIC_TOKENS[metric.key]] || metric.color

  const diaryAge = diaryAgeDays(savedDays)

  const [rangeId, setRangeId] = useState(() => {
    const init = RANGES.find((r) => r.id === initialRangeId)
    return init && periodLocked(init.days, diaryAge) ? '7d' : initialRangeId
  })
  const [dayKey, setDayKey] = useState(null)

  const [lockHint, setLockHint] = useState(null)
  useEffect(() => {
    if (!lockHint) return undefined
    const t = setTimeout(() => setLockHint(null), 4000)
    return () => clearTimeout(t)
  }, [lockHint])

  const [chartW, setChartW] = useState(0)
  const days = RANGES.find((r) => r.id === rangeId)?.days || 30
  const todayKey = dayKeyOf()
  const todayWd = (new Date().getDay() + 6) % 7

  const wByDay = useMemo(() => (isWeight ? weightByDay(weights) : null), [isWeight, weights])

  const { rows, prevRows } = useMemo(() => {
    const all = history(days * 2, today)
    const cut = { rows: all.slice(days), prevRows: all.slice(0, days) }
    if (!isWeight) return cut
    const put = (rs) => rs.map((r) => ({ ...r, [metric.key]: wByDay[r.key] || 0 }))
    return { rows: put(cut.rows), prevRows: cut.prevRows }
  }, [days, today, isWeight, wByDay, metric.key])

  const measured = isWeight ? rows.filter((r) => r.weight > 0) : []

  const hasAny = rows.some(dayHasRecords)

  const hasMetric = rows.some((r) => (r?.[metric.key] || 0) > 0)
  const hasData = isWeight ? measured.length > 0 : hasAny && hasMetric
  const avg = isWeight ? 0 : dailyAverage(rows, metric.key)
  const prevAvg = isWeight ? 0 : dailyAverage(prevRows, metric.key)

  const prevDaysWith = prevRows.filter((r) => (r?.[metric.key] || 0) > 0).length
  const delta = isWeight || prevAvg <= 0 ? null : deltaDisplay(avg, prevAvg, prevDaysWith)
  const tone =
    delta == null || delta.kind === 'none'
      ? themeColors.dim
      : deltaTone(delta.pct, metric.invert, themeColors.dim, themeColors.good, themeColors.bad)
  const Arrow = delta != null && delta.pct < 0 ? ArrowDownRight : ArrowUpRight

  const lastMeasure = measured.length ? measured[measured.length - 1] : null

  const weightDelta =
    isWeight && measured.length >= 2
      ? Math.round((measured[measured.length - 1].weight - measured[0].weight) * 10) / 10
      : null
  const { min: rangeMin, max: rangeMax } = healthyRange(heightCm)
  const weightDeltaTone =
    weightDelta == null || weightDelta === 0
      ? themeColors.dim
      : (weightDelta < 0 && lastMeasure?.weight >= rangeMin) || (weightDelta > 0 && lastMeasure?.weight <= rangeMax)
        ? themeColors.good
        : themeColors.bad

  const wLo = measured.length ? Math.min(...measured.map((r) => r.weight)) : 0
  const wHi = measured.length ? Math.max(...measured.map((r) => r.weight)) : 1
  const wPad = Math.max((wHi - wLo) * 0.25, 0.5)
  const wScaleLo = wLo - wPad
  const wScaleHi = wHi + wPad

  const latestIdx = isWeight ? rows.reduce((acc, r, i) => (r.weight > 0 ? i : acc), -1) : -1

  const maxVal = Math.max(bestDay(rows, metric.key), 1)

  const top = useMemo(() => {
    if (isWeight) {
      return measured
        .slice(-3)
        .map((row) => ({ row, value: row.weight }))
        .reverse()
    }
    const goal = goals[GOAL_KEY[metric.key]] || 0
    if (metric.key === 'kcal' && goal > 0) return closestToGoal(rows, metric.key, goal, 3)
    return bestDays(rows, metric.key, 3)
  }, [rows, measured, isWeight, metric.key, goals])
  const topTitle = isWeight
    ? 'Взвешивания'
    : metric.key === 'kcal'
      ? (goals.kcal || 0) > 0
        ? 'Ближе к цели'
        : 'Больше всего'
      : 'Лучшие дни'

  const wd = useMemo(() => {
    if (isWeight) {
      const buckets = Array.from({ length: 7 }, () => ({ sum: 0, n: 0 }))
      for (const r of rows) {
        if (!(r.weight > 0)) continue
        const wdi = (new Date(`${r.key}T00:00:00`).getDay() + 6) % 7
        buckets[wdi].sum += r.weight
        buckets[wdi].n += 1
      }
      return buckets.map((b) => ({ avg: b.n ? Math.round(b.sum / b.n) : 0, recorded: b.n > 0 }))
    }
    return weekdayAverages(rows, metric.key)
  }, [rows, isWeight, metric.key])

  const legend = useMemo(() => {
    const present = new Set()
    for (const r of rows) {
      if (isWeight) {
        present.add(r.weight > 0 ? 'met' : 'none')
        continue
      }
      present.add(dayLevel(metric.key, r[metric.key] || 0, goals[GOAL_KEY[metric.key]] || 0))
    }
    return legendOf(metric).filter(([level]) => present.has(level))
  }, [rows, isWeight, metric, goals])

  const barH = (v) =>
    isWeight
      ? v > 0
        ? Math.max(6, Math.round(((v - wScaleLo) / Math.max(wScaleHi - wScaleLo, 0.1)) * CHART_H))
        : 3
      : v > 0
        ? Math.max(3, Math.round((v / maxVal) * CHART_H))
        : 3

  const hlIdx =
    days <= 7
      ? rows.findIndex((row, i) =>
          isWeight ? i === latestIdx : (row[metric.key] || 0) > 0 && row[metric.key] === maxVal
        )
      : -1
  const hlV = hlIdx >= 0 ? rows[hlIdx][metric.key] || 0 : 0
  const hlH = hlIdx >= 0 ? barH(hlV) : 0

  function pickRange(id) {
    const r = RANGES.find((x) => x.id === id)
    if (r && periodLocked(r.days, diaryAge)) {
      setLockHint(
        r.days === 30
          ? 'Период 30 дней откроется на 30-й день с записями'
          : `Период ${r.days} дней откроется на ${r.days}-й день с записями`
      )
      return
    }
    setLockHint(null)
    setRangeId(id)
    setDayKey(null)
  }

  return (
    <>
      <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
        { }
        <View className="flex-1 justify-end bg-black/60 px-3" style={{ paddingBottom: sheetPad }}>
          { }
          <View className="max-h-[86%]">
            <LinearGradient
              start={{ x: 0, y: 0.1 }}
              end={{ x: 1, y: 0.9 }}
              colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}

              style={{ borderRadius: 30, padding: 1.6, flexShrink: 1 }}
            >
              <View className="overflow-hidden rounded-[28px] bg-bear-deep" style={{ flexShrink: 1 }}>
                { }
                <View className="flex-row items-center gap-3 border-b border-bear-line px-4 pb-3 pt-4">
                  <MetricTile metric={metric} />
                  <View className="min-w-0 flex-1">
                    <View className="flex-row items-center gap-2">
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                        maxFontSizeMultiplier={1.15}
                        className="min-w-0 flex-1 font-bold text-[20px] tracking-tight text-bear-text"
                      >
                        {`${metric.label} · история`}
                      </Text>
                      <ModalClose onPress={onClose} label={`Закрыть историю: ${metric.label}`} />
                    </View>
                    <View className="mt-0.5 flex-row items-center gap-2">
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                        maxFontSizeMultiplier={1.2}
                        className="min-w-0 flex-1 font-sans text-[14.5px] leading-snug text-bear-sub"
                      >
                        {`Динамика ${metric.gen}`}
                      </Text>
                      { }
                      {onAdd ? (
                        <Pressable
                          onPress={onAdd}
                          accessibilityRole="button"
                          accessibilityLabel={`Записать: ${metric.label}`}
                          className="shrink-0 flex-row items-center gap-1 rounded-full px-3 py-1.5 active:opacity-70"
                          style={{ backgroundColor: themeColors.accentFaint2, borderWidth: 1, borderColor: themeColors.accentBorder }}
                        >
                          <Plus size={14} color={mc} />
                          <Text maxFontSizeMultiplier={1.15} className="font-bold text-[13.5px]" style={{ color: mc }}>
                            Записать
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} style={{ flexShrink: 1 }}>
                  <View className="gap-3 px-4 pb-3.5 pt-3">
                    { }
                    <Pills
                      size="md"
                      items={RANGES.map((r) => ({
                        id: r.id,
                        label: r.label,
                        color: mc,
                        disabled: periodLocked(r.days, diaryAge),
                      }))}
                      value={rangeId}
                      onChange={pickRange}
                      accessibilityLabel="Период истории"
                    />
                    {lockHint && (
                      <Text
                        accessibilityLiveRegion="polite"
                        maxFontSizeMultiplier={1.2}
                        className="font-sans text-[13.5px] leading-snug text-bear-dim"
                      >
                        🔒 {lockHint}
                      </Text>
                    )}

                    {hasData ? (
                      <>
                        { }
                        <Glass className="p-3.5">
                          <View className="flex-row gap-3">
                              { }
                              <View
                                accessibilityLabel={
                                  isWeight
                                    ? `Текущий вес: ${lastMeasure ? metric.fmt(lastMeasure.weight) : 'нет замеров'}`
                                    : `В среднем за день: ${metric.fmt(avg)}`
                                }
                                className="w-[40%]"
                              >
                                <CapLabel lines={2}>{isWeight ? 'Текущий вес' : 'В среднем за день'}</CapLabel>
                              <View className="mt-2.5 flex-row items-center gap-2.5">
                                <AvgBubble metric={metric} />
                                <Text
                                  numberOfLines={1}
                                  adjustsFontSizeToFit
                                  minimumFontScale={0.6}
                                  maxFontSizeMultiplier={1.15}
                                  className="min-w-0 flex-1 font-extrabold text-[30px] leading-none tracking-tight text-bear-text"
                                >
                                  {isWeight
                                    ? lastMeasure
                                      ? metric.fmt(lastMeasure.weight)
                                      : '—'
                                    : metric.fmt(avg)}
                                </Text>
                              </View>
                              { }
                              {isWeight ? (
                                weightDelta != null ? (
                                  <View className="mt-2 flex-row items-center gap-1">
                                    {weightDelta !== 0 && (
                                      weightDelta < 0
                                        ? <ArrowDownRight size={14} color={weightDeltaTone} />
                                        : <ArrowUpRight size={14} color={weightDeltaTone} />
                                    )}
                                    <Text numberOfLines={1} maxFontSizeMultiplier={1.2} className="font-medium text-[13.5px]" style={{ color: weightDeltaTone }}>
                                      {`${weightDelta > 0 ? '+' : '−'}${fmtDecimal(Math.abs(weightDelta))} кг · ${days} дн.`}
                                    </Text>
                                  </View>
                                ) : null
                              ) : (
                                delta != null && delta.kind !== 'none' && (
                                  <View className="mt-2 flex-row items-center gap-1">
                                    {delta.pct !== 0 && <Arrow size={14} color={tone} />}
                                    <Text maxFontSizeMultiplier={1.2} className="font-medium text-[13.5px]" style={{ color: tone }}>
                                      {delta.kind === 'times'
                                        ? `${delta.text}, чем в прошлом периоде`
                                        : `${delta.text} ${prevLabel(days)}`}
                                    </Text>
                                  </View>
                                )
                              )}
                            </View>

                            { }
                            <View className="w-px self-stretch bg-bear-overlay2" />

                            { }
                            <View className="min-w-0 flex-1">
                              <CapLabel>{`По дням · ${days} дн.`}</CapLabel>
                              <View
                                onLayout={(e) => setChartW(e.nativeEvent.layout.width)}
                                style={{
                                  height: BUBBLE_H + CHART_H,
                                  flexDirection: 'row',
                                  alignItems: 'flex-end',
                                  gap: days > 7 ? 1 : 2,
                                  marginTop: 8,
                                }}
                              >
                                {rows.map((row, i) => {
                                  const v = row[metric.key] || 0
                                  const highlight = isWeight ? i === latestIdx : v > 0 && v === maxVal
                                  const isToday = row.key === todayKey
                                  const h = barH(v)
                                  const bar =
                                    v > 0 && highlight ? (
                                      <LinearGradient
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 0, y: 1 }}
                                        colors={[mc, `${mc}AA`]}
                                        style={{ width: '100%', height: h, borderRadius: 4 }}
                                      />
                                    ) : (
                                      <View
                                        style={{
                                          width: '100%',
                                          height: h,
                                          borderRadius: 3,
                                          backgroundColor: v > 0 ? mc : stubOf(themeColors),
                                          opacity: v > 0 ? (isToday ? 0.9 : 0.6) : 1,
                                        }}
                                      />
                                    )
                                  return (
                                    <View key={row.key} style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}>
                                      {days <= 30 ? (
                                        <Pressable
                                          onPress={() => setDayKey(row.key)}
                                          accessibilityRole="button"
                                          accessibilityLabel={`${wdDateLabel(row.key)}: ${v > 0 ? metric.fmt(v) : 'нет записей'}. Тап — сводка дня`}
                                          hitSlop={{ top: 2, bottom: 2, left: 1, right: 1 }}
                                          style={{ justifyContent: 'flex-end' }}
                                        >
                                          {bar}
                                        </Pressable>
                                      ) : (
                                        bar
                                      )}
                                    </View>
                                  )
                                })}
                                { }
                                {hlIdx >= 0 && chartW > 0 &&
                                  (() => {
                                    const bw = 68
                                    const col = chartW / rows.length
                                    const left = Math.min(Math.max(hlIdx * col + col / 2 - bw / 2, 0), Math.max(0, chartW - bw))
                                    return (
                                      <Text
                                        numberOfLines={1}
                                        className="absolute font-sans text-[12.5px] font-bold"
                                        style={{ color: mc, bottom: hlH + 3, left, width: bw, textAlign: 'center' }}
                                      >
                                        {metric.fmt(hlV)}
                                      </Text>
                                    )
                                  })()}
                              </View>
                              { }
                              {rows.length <= 7 ? (
                                <View style={{ flexDirection: 'row', gap: 2 }} className="mt-1.5">
                                  {rows.map((row) => (
                                    <Text
                                      key={row.key}
                                      numberOfLines={1}
                                      adjustsFontSizeToFit
                                      minimumFontScale={0.7}
                                      className={`flex-1 text-center font-sans text-[10px] ${
                                        row.key === todayKey ? 'font-bold text-bear-accentBright' : 'text-bear-dim'
                                      }`}
                                    >
                                      {dotDateFromKey(row.key)}
                                    </Text>
                                  ))}
                                </View>
                              ) : (
                                <View className="mt-1.5 flex-row items-center justify-between">
                                  {labelIndexes(rows.length).map((idx) => {
                                    const row = rows[idx]
                                    const edge = idx === 0 ? 'text-left' : idx === rows.length - 1 ? 'text-right' : 'text-center'
                                    return (
                                      <Text
                                        key={row.key}
                                        numberOfLines={1}
                                        maxFontSizeMultiplier={1.1}
                                        className={`flex-1 font-sans text-[11px] ${edge} ${
                                          row.key === todayKey ? 'font-bold text-bear-accentBright' : 'text-bear-dim'
                                        }`}
                                      >
                                        {dotDateFromKey(row.key)}
                                      </Text>
                                    )
                                  })}
                                </View>
                              )}
                            </View>
                          </View>
                        </Glass>

                        { }
                        <View className="flex-row gap-3">
                          { }
                          <Glass className="min-w-0 flex-1 p-3.5">
                            <CapLabel>{topTitle}</CapLabel>
                            {top.length === 0 ? (
                              <Text maxFontSizeMultiplier={1.2} className="mt-2 font-sans text-[14px] text-bear-dim">
                                Пока нет данных
                              </Text>
                            ) : (
                              <View className="mt-2 gap-2.5">
                                {top.map(({ row, value, dev }, i) => (
                                  <Pressable
                                    key={row.key}
                                    onPress={() => setDayKey(row.key)}
                                    accessibilityRole="button"
                                    accessibilityLabel={
                                      isWeight
                                        ? `${wdDateLabel(row.key)}: ${metric.fmt(value)}. Тап — сводка дня`
                                        : dev != null
                                          ? `${wdDateLabel(row.key)}: ${metric.fmt(value)}, отклонение ${dev} ккал от цели. Тап — сводка дня`
                                          : `${wdDateLabel(row.key)}: ${metric.fmt(value)}. Тап — сводка дня`
                                    }
                                    className="active:opacity-70"
                                  >
                                    { }
                                    <View className="flex-row items-center gap-2">
                                      <RankBubble metric={metric} n={i + 1} />
                                      <ValueChip metric={metric} value={metric.fmt(value)} />
                                    </View>
                                    <Text
                                      numberOfLines={1}
                                      adjustsFontSizeToFit
                                      minimumFontScale={0.8}
                                      maxFontSizeMultiplier={1.1}
                                      className="mt-1 font-sans text-[12px] text-bear-dim"
                                    >
                                      {wdDateLabel(row.key)}
                                    </Text>
                                  </Pressable>
                                ))}
                              </View>
                            )}
                          </Glass>

                          { }
                          <Glass className="shrink-0 p-3" style={{ width: 7 * WD_COL + 24 }}>
                            <CapLabel>По дням недели</CapLabel>
                            <View className="mt-2.5 flex-row">
                              {WD.map((w, i) => {
                                const b = wd[i] || { avg: 0, recorded: false }
                                const color = isWeight
                                  ? b.recorded
                                    ? mc
                                    : stubOf(themeColors)
                                  : levelColor(metric, dayLevel(metric.key, b.avg, goals[GOAL_KEY[metric.key]] || 0), themeColors)
                                return (
                                  <View key={w} style={{ width: WD_COL, alignItems: 'center' }}>
                                    <Text
                                      numberOfLines={1}
                                      adjustsFontSizeToFit
                                      minimumFontScale={0.8}
                                      maxFontSizeMultiplier={1.1}
                                      className={`font-sans text-[10px] ${i === todayWd ? 'font-bold text-bear-text' : 'text-bear-dim'}`}
                                    >
                                      {w}
                                    </Text>
                                    <View
                                      accessibilityLabel={
                                        isWeight
                                          ? `${w}: ${b.recorded ? `в среднем ${metric.fmt(b.avg)}` : 'взвешиваний нет'}`
                                          : `${w}: ${b.recorded ? `в среднем ${metric.fmt(b.avg)}` : 'записей нет'}`
                                      }
                                      style={{
                                        marginTop: 6,
                                        width: DOT,
                                        height: DOT,
                                        borderRadius: 7,
                                        backgroundColor: color,
                                        borderWidth: i === todayWd ? 1 : 0,
                                        borderColor: themeColors.text,
                                      }}
                                    />
                                  </View>
                                )
                              })}
                            </View>
                          </Glass>
                        </View>

                        { }
                        <View className="flex-row flex-wrap items-center justify-center gap-x-3 gap-y-1">
                          {legend.map(([level, label]) => (
                            <View key={level} className="flex-row items-center gap-1.5">
                              <View
                                style={{
                                  width: 10,
                                  height: 10,
                                  borderRadius: 5,
                                  backgroundColor: levelColor(metric, level, themeColors),
                                }}
                              />
                              <Text maxFontSizeMultiplier={1.1} className="font-sans text-[12.5px] text-bear-dim">{label}</Text>
                            </View>
                          ))}
                        </View>
                      </>
                    ) : (

                      <View
                        accessibilityLabel={`${metric.label}: за период нет записей`}
                        className="items-center justify-center px-4 py-7"
                      >
                        <Text className="text-[32px]">🐻</Text>
                        <Text maxFontSizeMultiplier={1.2} className="mt-2 font-bold text-[18px] text-bear-text">
                          Нет записей
                        </Text>
                        <Text
                          maxFontSizeMultiplier={1.25}
                          className="mt-1 text-center font-sans text-[15px] leading-snug text-bear-sub"
                        >
                          {isWeight
                            ? 'За выбранный период взвешиваний не было — запишите вес кнопкой «Записать» вверху, и здесь появится история'
                            : 'За выбранный период записей не было — запишите шаги, воду, еду или тренировку, и здесь появится история'}
                        </Text>
                      </View>
                    )}
                  </View>
                </ScrollView>

                { }
                <View className="px-4 pb-4 pt-3">
                  <Pressable
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel="Закрыть историю показателя"
                    className="overflow-hidden rounded-2xl active:opacity-80"
                  >
                    <LinearGradient
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      colors={[themeColors.accentBright, themeColors.accent]}
                      style={{ paddingVertical: 13, alignItems: 'center' }}
                    >
                      <Text className="font-extrabold text-[17.5px]" style={{ color: themeColors.accentOn }}>
                        Закрыть
                      </Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              </View>
            </LinearGradient>
          </View>
        </View>
      </Modal>

      { }
      <DayDetailsModal
        open={Boolean(dayKey)}
        onClose={() => setDayKey(null)}
        dayKey={dayKey}
        history={savedDays}
        goals={goals}
        weights={weights}
      />
    </>
  )
}
