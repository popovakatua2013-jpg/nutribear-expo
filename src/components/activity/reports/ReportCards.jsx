

import { useMemo } from 'react'
import { Pressable, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { ArrowDownRight, ArrowUpRight, Calendar, ChevronRight, MoonStar, Scale } from 'lucide-react-native'
import { dailyAverage, deltaDisplay, deltaTone, discipline, prevLabel } from '@/lib/data/reports'
import { METRICS } from '@/lib/data/metrics'
import { METRIC_TOKENS, withAlpha } from '@/lib/themes'
import { fmtSleep, nightsInNorm, sleepAvg } from '@/lib/data/sleep'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useProfileStore } from '@/store/useProfileStore'
import { useDayTypesStore } from '@/store/useDayTypesStore'
import { useCycleStore } from '@/store/useCycleStore'
import { kcalWithDayMark } from '@/lib/data/dayContext'
import { fmtDecimal, healthyRange } from '@/lib/data/bmi'
import { history } from '@/lib/data/activity'
import { SvgAreaChart } from '../../ui/SvgAreaChart'
import { useThemeColors, useThemePlain } from '@/lib/use-theme'

const COMPACT_ITEMS = [
  METRICS.find((m) => m.key === 'steps'),
  METRICS.find((m) => m.key === 'kcal'),
  METRICS.find((m) => m.key === 'waterMl'),
]
const LARGE_ITEMS = [
  METRICS.find((m) => m.key === 'sleepMin'),
  { key: 'weight' },
  METRICS.find((m) => m.key === 'burned'),
]

const SIZES = {
  card: { pad: 10, tile: 24, icon: 13, label: 12, value: 19, cap: 11, band: 22 },
}

function sparkOf(rows, key) {
  const tail = rows.slice(-14)
  return tail.map((r) => ({ label: r.label, value: Number(r[key]) || 0 }))
}

function CardBand({ data, color, height = 22, children }) {
  const meaningful = data ? data.filter((d) => d.value > 0).length : 0
  const showSpark = !!data && meaningful >= 2
  return (
    <View className="mt-1.5 min-w-0 justify-center" style={{ height }}>
      {showSpark ? (
        <SvgAreaChart spark dot={false} data={data} color={color} height={height} />
      ) : (
        children || null
      )}
    </View>
  )
}

function CardBg() {
  const c = useThemeColors()
  const plain = useThemePlain()
  if (plain) {
    return (
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: c.accentBorder,
          backgroundColor: c.card,
        }}
      />
    )
  }
  return (
    <>
      { }
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        colors={[withAlpha(c.accentBright, 0.5), withAlpha(c.accent, 0.5)]}
        style={{
          position: 'absolute',
          top: -5,
          left: -5,
          right: -5,
          bottom: -5,
          borderRadius: 21,
        }}
      />
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        colors={[withAlpha(c.accentBright, 0.26), withAlpha(c.accent, 0.26)]}
        style={{
          position: 'absolute',
          top: -13,
          left: -13,
          right: -13,
          bottom: -13,
          borderRadius: 29,
        }}
      />
      { }
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        colors={[c.accentBright, c.accent, c.accentBright]}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          borderRadius: 16,
          padding: 1,
        }}
      >
        <LinearGradient
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          colors={[withAlpha(c.accent, 0.07), c.card, c.deep]}
          style={{
            flex: 1,
            borderRadius: 15,
            overflow: 'hidden',
          }}
        />
      </LinearGradient>
    </>
  )
}

function CalFooter({ children, color, line = true, big = false }) {
  const themeColors = useThemeColors()
  const tone = color || themeColors.dim
  return (

    <View className="mt-auto">
      {line && <View className="mt-1.5 h-px bg-bear-line" />}
      <View className="mt-1 flex-row items-center gap-1">
        <Calendar size={big ? 13 : 11} color={tone} />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          maxFontSizeMultiplier={1.2}
          className={`min-w-0 flex-1 ${big ? 'font-semibold text-[13px]' : 'font-medium text-[10.5px]'}`}
          style={{ color: tone }}
        >
          {children}
        </Text>
      </View>
    </View>
  )
}

function CardHead({ m, s, iconColor = null }) {
  const themeColors = useThemeColors()
  const color = iconColor || m.color
  const big = s.tile >= 32
  return (
    <View>
      <View className="flex-row items-center justify-between">
        <View
          style={{
            width: s.tile,
            height: s.tile,
            borderRadius: big ? 11 : 9,
            backgroundColor: `${color}33`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <m.Icon size={s.icon} color={color} />
        </View>
        <ChevronRight size={big ? 15 : 13} color={themeColors.dim} />
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        maxFontSizeMultiplier={1.15}
        className="mt-1 font-sans leading-tight text-bear-soft"
        style={{ fontSize: s.label }}
      >
        {m.label}
      </Text>
    </View>
  )
}

function ReportCard({ m, rows, prevRows, days, goalMet = null, onPress = () => {} }) {
  const themeColors = useThemeColors()
  const s = SIZES.card

  const mc = themeColors[METRIC_TOKENS[m.key]] || m.color

  const avg = useMemo(() => dailyAverage(rows, m.key), [rows, m.key])
  const prevAvg = useMemo(() => dailyAverage(prevRows, m.key), [prevRows, m.key])

  const hasCur = useMemo(() => rows.some((r) => (r?.[m.key] || 0) > 0), [rows, m.key])
  const prevDaysWith = useMemo(
    () => prevRows.filter((r) => (r?.[m.key] || 0) > 0).length,
    [prevRows, m.key]
  )
  const delta = hasCur && prevAvg > 0 ? deltaDisplay(avg, prevAvg, prevDaysWith) : null
  const tone =
    delta == null || delta.kind === 'none'
      ? themeColors.dim
      : deltaTone(delta.pct, m.invert, themeColors.dim, themeColors.good, themeColors.bad)
  const Arrow = delta != null && delta.pct > 0 ? ArrowUpRight : delta != null && delta.pct < 0 ? ArrowDownRight : null
  const spark = useMemo(() => sparkOf(rows, m.key), [rows, m.key])

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${m.label}: ${hasCur ? `в среднем ${m.fmt(avg)} за день` : 'пока нет записей'}. Тап — история показателя`}
      className="min-w-0 flex-1 active:opacity-90"
      style={{ borderRadius: 16 }}
    >
      { }
      <CardBg />
      { }
      <View style={{ padding: s.pad, flexGrow: 1 }}>
        <CardHead m={m} s={s} iconColor={mc} />
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.15}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          className="mt-1 font-extrabold leading-tight tracking-tight text-bear-text"
          style={{ fontSize: s.value }}
        >
          { }
          {hasCur
            ? `${m.fmt(avg)}${m.key === 'kcal' || m.key === 'burned' ? ' ккал' : ''}`
            : '—'}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          maxFontSizeMultiplier={1.15}
          className="font-sans leading-tight text-bear-dim"
          style={{ fontSize: s.cap }}
        >
          {hasCur ? 'в среднем за день' : 'пока нет записей'}
        </Text>
        { }
        { }
        <CardBand data={spark} color={mc} height={s.band}>
          {delta != null && delta.kind !== 'none' && (
            <View className="flex-row items-center gap-0.5">
              {Arrow ? <Arrow size={12} color={tone} /> : null}
              <Text
                numberOfLines={2}
                maxFontSizeMultiplier={1.2}
                className="min-w-0 flex-1 font-medium text-[10.5px] leading-[11px]"
                style={{ color: tone }}
              >
                {delta.kind === 'times'
                  ? delta.text
                  : `${delta.text} ${prevLabel(days)}`}
              </Text>
            </View>
          )}
        </CardBand>
        {goalMet != null && (
          <CalFooter color={goalMet > 0 ? themeColors.good : themeColors.dim}>
            {`Цель: ${goalMet}/${days} дн`}
          </CalFooter>
        )}
      </View>
    </Pressable>
  )
}

function SleepCard({ days, rows, goalMin = 420, onPress = () => {}, onQuickAdd = () => {} }) {
  const themeColors = useThemeColors()
  const s = SIZES.card

  const sc = themeColors.mSleep
  const nights = rows.filter((r) => r.sleepMin > 0).length
  const avg = sleepAvg(rows)
  const inNorm = nightsInNorm(rows, goalMin)
  const spark = useMemo(
    () => rows.slice(-14).map((r) => ({ label: r.label, value: Number(r.sleepMin) || 0 })),
    [rows]
  )

  return (
    <Pressable
      onPress={nights ? onPress : onQuickAdd}
      accessibilityRole="button"
      accessibilityLabel={
        nights
          ? `Сон: в среднем ${fmtSleep(avg)} за ночь. Тап — история показателя`
          : 'Сон пока не записан. Тап — записать сон'
      }
      className="min-w-0 flex-1 active:opacity-90"
      style={{ borderRadius: 16 }}
    >
      { }
      <CardBg />
      { }
      <View style={{ padding: s.pad, flexGrow: 1 }}>
        <CardHead m={{ label: 'Сон', Icon: MoonStar, color: sc }} s={s} />
        {nights ? (
          <>
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              className="mt-1 font-extrabold leading-tight tracking-tight text-bear-text"
              style={{ fontSize: s.value }}
            >
              {fmtSleep(avg)}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              maxFontSizeMultiplier={1.15}
              className="font-sans leading-tight text-bear-dim"
              style={{ fontSize: s.cap }}
            >
              в среднем за ночь
            </Text>
            { }
            <CardBand data={spark} color={sc} height={s.band} />
            <CalFooter color={inNorm > 0 ? themeColors.good : themeColors.dim}>
              {`Цель: ${inNorm}/${days} дн`}
            </CalFooter>
          </>
        ) : (
          <>
            <Text
              maxFontSizeMultiplier={1.15}
              className="mt-1 font-extrabold leading-tight text-bear-text"
              style={{ fontSize: s.value }}
            >
              —
            </Text>
            { }
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              maxFontSizeMultiplier={1.15}
              className="font-sans leading-tight text-bear-dim"
              style={{ fontSize: s.cap }}
            >
              пока нет записей
            </Text>
            <CardBand height={s.band} />
            <CalFooter color={themeColors.link} big>Записать сон →</CalFooter>
          </>
        )}
      </View>
    </Pressable>
  )
}

function WeightReportCard({ days, onPress = () => {} }) {
  const themeColors = useThemeColors()
  const s = SIZES.card
  const weights = useProfileStore((s2) => s2.weights)
  const heightCm = useProfileStore((s2) => s2.heightCm)

  const cutoff = Date.now() - days * 86400000
  const inPeriod = weights.filter((w) => new Date(w.date).getTime() >= cutoff)
  const lastW = inPeriod[0] || weights[0] || null
  const firstW = inPeriod.length >= 2 ? inPeriod[inPeriod.length - 1] : null
  const delta = firstW ? Math.round((lastW.kg - firstW.kg) * 10) / 10 : null

  const { min, max } = healthyRange(heightCm)
  const towardNorm =
    delta != null && ((delta < 0 && lastW.kg >= min) || (delta > 0 && lastW.kg <= max))
  const tone = delta == null || delta === 0 ? themeColors.dim : towardNorm ? themeColors.good : themeColors.bad

  const wc = themeColors.mWeight

  const spark = useMemo(
    () => weights.slice(0, 10).slice().reverse().map((w) => ({ label: '', value: w.kg })),
    [weights]
  )

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        lastW
          ? `Вес: ${fmtDecimal(lastW.kg)} кг. Тап — история показателя`
          : 'Вес — история показателя'
      }
      className="min-w-0 flex-1 active:opacity-80"
      style={{ borderRadius: 16 }}
    >
      <CardBg />
      { }
      <View style={{ padding: s.pad, flexGrow: 1 }}>
        <CardHead m={{ label: 'Вес', Icon: Scale, color: wc }} s={s} />
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.15}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          className="mt-1 font-extrabold leading-tight tracking-tight text-bear-text"
          style={{ fontSize: s.value }}
        >
          {lastW ? `${fmtDecimal(lastW.kg)} кг` : '—'}
        </Text>
        { }
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          maxFontSizeMultiplier={1.15}
          className="font-sans leading-tight text-bear-dim"
          style={{ fontSize: s.cap, color: delta != null ? tone : themeColors.dim }}
        >
          {delta == null
            ? 'последний замер'
            : delta === 0
              ? `без изменений за ${days} дн`
              : `${delta > 0 ? '+' : '−'}${fmtDecimal(Math.abs(delta))} кг за ${days} дн`}
        </Text>
        { }
        <CardBand data={spark} color={wc} height={s.band} />
        {heightCm > 0 && Number.isFinite(min) && Number.isFinite(max) && max > min && (
          <CalFooter color={themeColors.link}>
            {`Норма: ${min}–${max} кг`}
          </CalFooter>
        )}
      </View>
    </Pressable>
  )
}

export function ReportCards({ today, days, rows = [], onSelectMetric = () => {}, onAddSleep = () => {} }) {
  const goals = useGoalsStore((s) => s.goals)

  const dayMarks = useDayTypesStore((s) => s.marks)
  const dayDeltas = useDayTypesStore((s) => s.deltas)
  const cycEnabled = useCycleStore((s) => s.enabled)
  const cycLastStart = useCycleStore((s) => s.lastStart)
  const cycLength = useCycleStore((s) => s.length)
  const cycBleed = useCycleStore((s) => s.bleed)
  const cycHistory = useCycleStore((s) => s.history)
  const dayCtx = useMemo(() => ({ marks: dayMarks, deltas: dayDeltas }), [dayMarks, dayDeltas])
  const cycSnapshot = useMemo(
    () => ({ enabled: cycEnabled, lastStart: cycLastStart, length: cycLength, bleed: cycBleed, history: cycHistory }),
    [cycEnabled, cycLastStart, cycLength, cycBleed, cycHistory]
  )

  const goalMet = useMemo(
    () =>
      discipline(rows, goals, (key) =>
        kcalWithDayMark(goals.kcal, key, dayCtx, cycSnapshot)
      ).met,
    [rows, goals, dayCtx, cycSnapshot]
  )

  const prevRows = useMemo(() => history(days * 2).slice(0, days), [days])

  const renderCard = (m) => {
    if (m.key === 'weight') {
      return <WeightReportCard key={m.key} days={days} onPress={() => onSelectMetric(m.key)} />
    }
    if (m.key === 'sleepMin') {
      return (
        <SleepCard
          key={m.key}
          days={days}
          rows={rows}
          goalMin={goals.sleepMin || 420}
          onPress={() => onSelectMetric(m.key)}
          onQuickAdd={onAddSleep}
        />
      )
    }
    return (
      <ReportCard
        key={m.key}
        m={m}
        rows={rows}
        prevRows={prevRows}
        days={days}
        goalMet={goalMet[m.key] ?? null}
        onPress={() => onSelectMetric(m.key)}
      />
    )
  }

  return (
    <View className="gap-2.5" accessibilityLabel="Отчёты за период">
      <View className="flex-row gap-2.5">{COMPACT_ITEMS.map(renderCard)}</View>
      <View className="flex-row gap-2.5">{LARGE_ITEMS.map(renderCard)}</View>
    </View>
  )
}
