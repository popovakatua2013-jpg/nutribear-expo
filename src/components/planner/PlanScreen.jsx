

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import Svg, {
  Circle, Defs, Line, LinearGradient, Path, Stop,

  Text as SvgText,
} from 'react-native-svg'
import {
  BarChart3, Bell, ChefHat, Check, ChevronRight, Hourglass, Settings, ShoppingCart, Sparkles, Target,
} from 'lucide-react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { formatNum, pluralDays } from '@/lib/format'
import { withAlpha } from '@/lib/themes'
import { requestOpenReminders } from '@/lib/navEvents'
import { applyGoalChoice } from '@/lib/data/goals-apply'
import { GOALS } from '@/lib/data/goals'
import { SUGAR_LIMIT, sumNutrition } from '@/lib/data/nutrition'
import { macroNormsFor } from '@/lib/data/bju'
import { goalForecast } from '@/lib/data/forecast'
import { useFoodStore } from '@/store/useFoodStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useProfileStore } from '@/store/useProfileStore'
import { useShoppingStore } from '@/store/useShoppingStore'
import { useFastingStore } from '@/store/useFastingStore'
import { useActivityStore } from '@/store/useActivityStore'
import { useProStore } from '@/store/useProStore'
import { useWeekReviewStore } from '@/store/useWeekReviewStore'
import { weekFoodStats } from '@/lib/week-review'
import { diaryAgeDays } from '@/lib/data/reports'
import { useHistoryStore } from '@/store/useHistoryStore'
import { dayDate, weekKeyOf, WEEKDAYS } from '@/store/useMealPlanStore'
import { useToast } from '../ui/Toast'
import { smoothPath } from '../ui/SvgAreaChart'
import { NeonCard } from '../ui/NeonCard'
import { GradientTile } from '../ui/GradientTile'
import { MealPlanScreen } from './MealPlanScreen'
import { WeekReviewModal } from './WeekReviewModal'
import { RecipesModal } from '../food/RecipesModal'
import { AddFoodModal } from '../food/AddFoodModal'
import { usePlanPalette, goodsWord } from './planPalette'
import { spacing, radius, F, type } from '@/features/workouts/theme'
import { useThemeColors, useThemePlain } from '@/lib/use-theme'

const BEAR = require('../../../assets/images/bear.webp')
const SHOP_BAG = require('../../../assets/images/shop-bag.webp')

const FAST_COVER = require('../../../assets/images/cover-fasting.webp')

const GOAL_HINTS = {
  lose: 'Дефицит калорий',
  cut: 'Рельеф и тонус',
  maintain: 'Норма калорий',
  gain: 'Профицит калорий',
}

const pad = (n) => String(n).padStart(2, '0')

const dayKeyOfDate = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const fmtClock = (h) => `${pad(((h % 24) + 24) % 24)}:00`

const fmtDurShort = (ms) => {
  const total = Math.max(0, Math.floor(ms / 60000))
  const h = Math.floor(total / 60)
  const m = total % 60
  return h > 0 ? `${h} ч ${pad(m)} мин` : `${m} мин`
}

const METRICS = [
  ['kcal', 'Калории'],
  ['fib', 'Клетчатка'],
  ['sug', 'Сахар'],
]

const METRIC_COLORS = (P) => ({ kcal: P.accent, fib: P.green, sug: P.pink })
const METRIC_UNIT = { kcal: 'ккал', fib: 'г', sug: 'г' }

const MONTHS_GEN = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

function forecastTexts(f) {
  if (f.reason === 'ok') {
    const d = f.date
    const year = f.daysLeft > 365 ? ` ${d.getFullYear()}` : ''
    const dateStr = `~${d.getDate()} ${MONTHS_GEN[d.getMonth()]}${year}`
    const rate = Math.abs(f.rateKgWeek).toFixed(1).replace('.', ',')
    const kcal = formatNum(Math.abs(f.deficitKcal))
    const isDeficit = f.deficitKcal >= 0
    const mark = isDeficit ? '−' : '+'
    const word = isDeficit ? 'дефиците' : 'профиците'
    return {
      title: `К цели по весу придёшь ${dateStr}`,
      sub: `При твоём текущем ${word} ${mark}${rate} кг/нед (${mark}${kcal} ккал/день)`,
    }
  }
  if (f.reason === 'need-data') {
    const n = f.needDays
    return {
      title: 'Прогноз цели — совсем скоро',
      sub: `Добавьте еду ещё ${n} ${pluralDays(n)} — дефицит считается по записям за 2 недели`,
    }
  }
  if (f.reason === 'no-goal') {
    return {
      title: 'Прогноз цели по весу',
      sub: 'Поставь цель по весу в разделе «Тело» — здесь появится дата',
    }
  }
  if (f.reason === 'reached') {
    return { title: 'Цель по весу достигнута 🎉', sub: 'Держи темп — прогноз больше не нужен' }
  }
  if (f.reason === 'wrong-dir') {
    return {
      title: 'Цель по весу пока не приближается',
      sub: 'Рацион сейчас уводит от цели — прогноз появится, когда направление совпадёт',
    }
  }
  return {
    title: 'Дефицит почти нулевой',
    sub: 'Темп меньше 0,05 кг/нед — даты цели пока не видно',
  }
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

function Ring({ pct, runId, size = 64, stroke = 7, sub, centerText, toneOver = true }) {
  const { P } = usePlanPalette()
  const plain = useThemePlain()
  const styles = makeStyles(P)
  const over = pct > 1.05

  const frac = Math.max(0, Math.min(1, pct))
  const target = Math.min(100, Math.max(0, pct * 100))
  const rc = (size - stroke) / 2
  const cc = 2 * Math.PI * rc
  const arcVal = useRef(new Animated.Value(0)).current
  const numVal = useRef(new Animated.Value(0)).current
  const [num, setNum] = useState(0)
  const prevRun = useRef(runId)
  const firstRun = useRef(true)

  useEffect(() => {
    const subL = numVal.addListener(({ value: v }) => setNum(v))
    return () => numVal.removeListener(subL)
  }, [numVal])

  useEffect(() => {
    if (prevRun.current !== runId) {
      prevRun.current = runId
      arcVal.setValue(0)
      numVal.setValue(0)
    }
    const dur = firstRun.current ? 1100 : 600
    firstRun.current = false
    const anim = Animated.parallel([
      Animated.timing(arcVal, {
        toValue: Math.max(frac, 0.0001),
        duration: dur,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(numVal, {
        toValue: target,
        duration: dur,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ])
    anim.start()
    return () => anim.stop()
  }, [target, frac, runId, arcVal, numVal])

  const dashOffset = arcVal.interpolate({ inputRange: [0, 1], outputRange: [cc, 0] })
  const centerFs = Math.round(size * (centerText ? 0.21 : 0.25))

  const gradId = `planRingGrad${size}`

  return (
    <View style={styles.ringWrap}>
      <Svg width={size} height={size}>
        { }
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={P.accentBright} />
            <Stop offset="1" stopColor={P.accent} />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={rc} stroke={withAlpha(P.text, 0.14)} strokeWidth={stroke} fill="none" />
        { }
        {pct > 0 && !plain && (
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={rc}
            stroke={over && toneOver ? withAlpha(P.orange, 0.28) : withAlpha(P.accentBright, 0.3)}
            strokeWidth={stroke + 6}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${cc} ${cc}`}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
        {pct > 0 && (
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={rc}
            stroke={over && toneOver ? P.orange : `url(#${gradId})`}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${cc} ${cc}`}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={[styles.ringPct, { fontSize: centerFs }, over && toneOver && !centerText && { color: P.orange }]}>
          {centerText || `${Math.round(num)}%`}
        </Text>
        {sub ? <Text style={styles.ringSub}>{sub}</Text> : null}
      </View>
    </View>
  )
}

const CHART_H = 76

function TrendChart({ values, norm, max, color, todayIdx, onPickDay }) {
  const { P } = usePlanPalette()
  const styles = makeStyles(P)
  const [w, setW] = useState(0)
  const PAD_T = 14
  const PAD_B = 16
  const PAD_X = 11
  const ih = CHART_H - PAD_T - PAD_B
  const iw = Math.max(0, w - PAD_X * 2)
  const x = (i) => PAD_X + (iw * i) / Math.max(1, values.length - 1)
  const y = (v) => PAD_T + ih - (Math.max(0, Math.min(v, max)) / max) * ih
  const pts = values.map((v, i) => ({ x: x(i), y: y(v) }))

  if (w === 0) {
    return <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: CHART_H }} />
  }

  const line = smoothPath(pts)
  const area = `${line} L ${pts[pts.length - 1].x} ${PAD_T + ih} L ${pts[0].x} ${PAD_T + ih} Z`
  const normY = norm > 0 ? y(norm) : null

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: CHART_H }}>
      <Svg width={w} height={CHART_H}>
        <Defs>
          <LinearGradient id="weekTrendFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0.3} />
            <Stop offset="1" stopColor={color} stopOpacity={0.02} />
          </LinearGradient>
        </Defs>
        <Path d={area} fill="url(#weekTrendFill)" />
        {normY != null && (
          <Line
            x1={PAD_X}
            y1={normY}
            x2={w - PAD_X}
            y2={normY}
            stroke={P.text3}
            strokeWidth={1}
            strokeDasharray="4 4"
          />
        )}
        <Path d={line} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        {pts.map((p, i) => {
          const future = i > todayIdx
          const zero = !(values[i] > 0)
          if (future || zero) {
            return <Circle key={`p${i}`} cx={p.x} cy={p.y} r={2.5} fill={P.tile} />
          }
          if (i === todayIdx) {
            return (
              <Circle
                key={`p${i}`}
                cx={p.x}
                cy={p.y}
                r={5}
                fill={color}
                stroke={P.card}
                strokeWidth={2}
              />
            )
          }
          return <Circle key={`p${i}`} cx={p.x} cy={p.y} r={3.5} fill={color} />
        })}
        {values.map((_, i) => (
          <SvgText
            key={`l${i}`}
            x={x(i)}
            y={CHART_H - 7}
            fill={i === todayIdx ? P.accent : P.text3}
            fontSize={10.5}
            fontWeight={i === todayIdx ? 'bold' : 'normal'}
            textAnchor="middle"
          >
            {WEEKDAYS[i]}
          </SvgText>
        ))}
      </Svg>
      <View pointerEvents="box-only" style={styles.chartTouch}>
        {values.map((v, i) => (
          <Pressable key={`t${i}`} style={{ flex: 1 }} onPress={() => onPickDay(i, v)} />
        ))}
      </View>
    </View>
  )
}

export function PlanScreen({ onOpenFasting }) {
  const { P } = usePlanPalette()
  const styles = makeStyles(P)
  const { toast } = useToast()
  const router = useRouter()

  const themeColors = useThemeColors()

  const { width: winW } = useWindowDimensions()
  const CAR_GAP = 12
  const CAR_PEEK = 56
  const menuCardW = winW - spacing.xl * 2 - CAR_PEEK
  const fastCardW = winW - spacing.xl * 2

  const CAR_H = 320

  const CARDS_W = [menuCardW, fastCardW]

  const CAR_SNAP_OFFSETS = useMemo(() => {
    const out = []
    let acc = 0
    for (let i = 0; i < CARDS_W.length - 1; i++) {
      acc += CARDS_W[i] + CAR_GAP
      out.push(acc)
    }
    return out
  }, [menuCardW, fastCardW])

  const [runId, setRunId] = useState(0)

  const [fastNow, setFastNow] = useState(() => Date.now())
  useFocusEffect(
    useCallback(() => {
      setRunId((n) => n + 1)
      setFastNow(Date.now())
    }, [])
  )

  const [recipesOpen, setRecipesOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [addMealId, setAddMealId] = useState('snack')
  const [recipePick, setRecipePick] = useState(null)

  const [reviewOpen, setReviewOpen] = useState(false)

  const pro = useProStore((s) => s.pro)

  const goalId = useFoodStore((s) => s.goal)
  const entries = useFoodStore((s) => s.entries)
  const history = useFoodStore((s) => s.history)

  const savedDays = useHistoryStore((s) => s.days)
  const diaryAge = useMemo(() => diaryAgeDays(savedDays), [savedDays])

  const lastMealId = useFoodStore((s) => s.lastMealId)
  const setLastMealId = useFoodStore((s) => s.setLastMealId)
  const kcalGoal = useGoalsStore((s) => s.goals.kcal)
  const macroNorms = useGoalsStore((s) => s.goals.macroNorms)

  const weightKg = useProfileStore((s) => s.weightKg)
  const goalWeightKg = useProfileStore((s) => s.goalWeightKg)
  const shopItems = useShoppingStore((s) => s.items)
  const fastStart = useFastingStore((s) => s.windowStart)
  const fastWindow = useFastingStore((s) => s.windowHours)
  const fastStartedAt = useFastingStore((s) => s.startedAt)
  const fastHours = useFastingStore((s) => s.fastHours)
  const reminder = useActivityStore((s) => s.reminder)

  useEffect(() => {
    if (!fastStartedAt) return undefined
    setFastNow(Date.now())
    useFastingStore.getState().completeAtGoal()
    const t = setInterval(() => {
      setFastNow(Date.now())
      useFastingStore.getState().completeAtGoal()
    }, 15000)
    return () => clearInterval(t)
  }, [fastStartedAt])

  const todaySum = useMemo(
    () => sumNutrition(Object.values(entries || {}).flat()),
    [entries],
  )

  const forecast = useMemo(
    () => goalForecast({ history, kcalGoal, weightKg, goalWeightKg }),
    [history, kcalGoal, weightKg, goalWeightKg],
  )
  const forecastText = useMemo(() => forecastTexts(forecast), [forecast])

  const norms = useMemo(() => {

    const auto = macroNormsFor(kcalGoal, goalId, weightKg)
    const n = macroNorms || {}
    return {
      p: n.p > 0 ? n.p : auto.p,
      f: n.f > 0 ? n.f : auto.f,
      c: n.c > 0 ? n.c : auto.c,
      fib: n.fib > 0 ? n.fib : auto.fib,
    }
  }, [kcalGoal, macroNorms, goalId, weightKg])

  const weekNow = useMemo(() => weekKeyOf(new Date()), [])
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => dayKeyOfDate(dayDate(weekNow, i))),
    [weekNow],
  )

  const review = useWeekReviewStore((s) => s.reviews[weekNow])
  const reviewLoggedDays = useMemo(
    () => weekFoodStats(history, days).loggedDays,
    [history, days],
  )
  const todayIdx = days.indexOf(dayKeyOfDate(new Date()))

  const weekStats = useMemo(() => {
    const acc = Array.from({ length: 7 }, () => ({ kcal: 0, fib: 0, sug: 0 }))
    const idx = new Map(days.map((k, i) => [k, i]))
    for (const h of history) {
      const i = idx.get(h.day)
      if (i == null) continue
      acc[i].kcal += Number(h.kcal) || 0
      acc[i].fib += Number(h.fib) || 0
      acc[i].sug += Number(h.sug) || 0
    }
    return acc.map((d) => ({
      kcal: Math.round(d.kcal),
      fib: Math.round(d.fib * 10) / 10,
      sug: Math.round(d.sug * 10) / 10,
    }))
  }, [history, days])

  const [metric, setMetric] = useState('kcal')
  const weekValues = weekStats.map((d) => d[metric])
  const weekNorm = metric === 'kcal' ? kcalGoal : metric === 'fib' ? norms.fib : SUGAR_LIMIT
  const chartMax = Math.max(weekNorm, ...weekValues, 1)
  const metricColor = METRIC_COLORS(P)[metric]
  const fmtVal = (v) => (metric === 'kcal' ? formatNum(v) : String(Math.round(v * 10) / 10))

  const pickGoal = (id) => {
    if (id === goalId) return
    applyGoalChoice(id, kcalGoal)
    const g = GOALS.find((x) => x.id === id)
    toast({
      title: `${g.emoji} Цель: ${g.label}`,
      description: `Норма без изменений — ${formatNum(kcalGoal)} ккал (её считает калькулятор)`,
    })
  }

  const shopRows = useMemo(() => {
    const undone = shopItems.filter((i) => !i.done)
    const done = shopItems.filter((i) => i.done)
    return [...undone, ...done]
  }, [shopItems])

  const remCount = [
    reminder?.enabled,
    reminder?.meals?.enabled,
    reminder?.weigh?.enabled,
    reminder?.exercise?.enabled,
    reminder?.sleep?.enabled,
  ].filter(Boolean).length

  const fastGoalH = 24 - fastWindow
  const fastPlan = `${fastGoalH}/${fastWindow}`
  const fastGoalMs = (fastHours || fastGoalH) * 3600000
  const fastElapsed = fastStartedAt ? Math.max(0, fastNow - fastStartedAt) : 0
  const fastPct = fastStartedAt && fastGoalMs > 0 ? fastElapsed / fastGoalMs : 0
  const fastEatFrom = fmtClock(fastStart)
  const fastEatTo = fmtClock(((fastStart + fastWindow) % 24 + 24) % 24)

  const pickDay = (i, v) => {
    toast({
      title: `${WEEKDAYS[i]}${i === todayIdx ? ' · сегодня' : ''} — ${fmtVal(v)} ${METRIC_UNIT[metric]}`,
      description: `Норма в день — ${fmtVal(weekNorm)} ${METRIC_UNIT[metric]}`,
    })
  }

  const legend = [
    { key: 'kcal', label: 'Калории', color: P.accent, value: formatNum(todaySum.kcal), norm: formatNum(kcalGoal), unit: 'ккал' },
    { key: 'p', label: 'Белки', color: P.blue, value: String(Math.round(todaySum.p)), norm: String(norms.p), unit: 'г' },
    { key: 'f', label: 'Жиры', color: P.orange, value: String(Math.round(todaySum.f)), norm: String(norms.f), unit: 'г' },
    { key: 'c', label: 'Углеводы', color: P.purple, value: String(Math.round(todaySum.c)), norm: String(norms.c), unit: 'г' },
  ]

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: P.bg }}
      contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: 48 }}
      showsVerticalScrollIndicator={false}
    >
      { }
      <View style={styles.header}>
        <Pressable
          onPress={() => router.navigate('/more')}
          style={styles.avatarWrap}
          accessibilityRole="button"
          accessibilityLabel="Профиль — перейти в «Ещё»"
        >
          <Image source={BEAR} style={styles.avatar} accessibilityLabel="Медвежонок — маскот" />
        </Pressable>
        <View style={styles.headerMain}>
          <Text style={styles.title}>План</Text>
          <Text
            style={styles.subtitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
            Твой путь к цели — чёткий план на неделю
          </Text>
        </View>
        <Pressable
          onPress={() => {
            requestOpenReminders()
            router.navigate('/more')
          }}
          style={styles.headBtn}
          accessibilityRole="button"
          accessibilityLabel={
            remCount > 0
              ? `Напоминания: включено ${remCount}`
              : 'Напоминания выключены — открыть настройки напоминаний'
          }
        >
          <Bell size={22} color={P.text2} />
          {remCount === 0 && <View style={styles.headDot} />}
        </Pressable>
        <Pressable
          onPress={() => router.navigate('/more')}
          style={styles.headBtn}
          accessibilityRole="button"
          accessibilityLabel="Настройки — перейти в «Ещё»"
        >
          <Settings size={22} color={P.text2} />
        </Pressable>
      </View>

      { }
      <View style={styles.goalGrid}>
        {GOALS.map((g) => {
          const active = goalId === g.id
          const chipBody = (
            <>
              <Text style={styles.goalEmoji}>{g.emoji}</Text>
              <View style={styles.goalTexts}>
                <Text numberOfLines={1} style={[styles.goalName, active && styles.goalNameOn]}>
                  {g.label}
                </Text>
                <Text numberOfLines={1} style={[styles.goalHint, active && styles.goalHintOn]}>
                  {GOAL_HINTS[g.id] || g.hint}
                </Text>
              </View>
              {active && (
                <View style={styles.goalCheck} pointerEvents="none">
                  <View style={[styles.goalCheckCircle, { backgroundColor: themeColors.deep }]}>
                    <Check size={13} color={P.accentInk} strokeWidth={3.5} />
                  </View>
                </View>
              )}
            </>
          )
          return (
            <Pressable
              key={g.id}
              onPress={() => pickGoal(g.id)}
              style={styles.goalChipWrap}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Цель ${g.label}${active ? ', активна' : ''}, выбор цели норму калорий не меняет`}
            >
              {active ? (
                <View style={[styles.goalChipInner, styles.goalChipOn]}>{chipBody}</View>
              ) : (
                <GradientTile radius={20} innerStyle={styles.goalChipInner}>
                  {chipBody}
                </GradientTile>
              )}
            </Pressable>
          )
        })}
      </View>

      { }
      { }
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToOffsets={CAR_SNAP_OFFSETS}
        contentContainerStyle={{
          alignItems: 'stretch',
          gap: CAR_GAP,
          paddingVertical: 14,
          height: CAR_H + 28,
        }}
        style={{ marginTop: 8 }}
      >
        { }
        <Pressable
          onPress={() => setReviewOpen(true)}
          style={{ width: menuCardW }}
          accessibilityRole="button"
          accessibilityLabel="Разбор недели от напарника — открыть"
        >
          <NeonCard radius={20} style={styles.cardC} innerStyle={[styles.cardInnerC, styles.reviewInner]}>
            <View style={[styles.cardHead, styles.cardHeadC]}>
              <View style={[styles.iconTile, styles.iconTileC]}>
                <Sparkles size={15} color={P.accentText} />
              </View>
              <Text style={[styles.cardTitle, styles.cardTitleC]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                Разбор недели
              </Text>
              {!pro && (
                <View style={styles.headRight}>
                  <Text style={styles.headLink}>👑 Premium</Text>
                </View>
              )}
            </View>
            {pro && review ? (
              <>
                <View style={styles.revBodyC}>
                  <Text numberOfLines={7} style={styles.revSnippet}>{review.text}</Text>
                  <Text style={styles.revMeta}>
                    {review.source === 'ai' ? 'Разбор от ИИ-напарника' : 'Разбор по правилам (без ИИ)'} · {new Date(review.at).toLocaleDateString('ru-RU')}
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.revBodyC}>
                <Text numberOfLines={5} style={styles.revHint}>
                  {pro
                    ? `Записи еды на этой неделе: ${reviewLoggedDays} из 7 дней · дневник ведётся ${diaryAge}-й день. Медведь посчитает среднюю калорийность и белок и подскажет, что улучшить.`
                    : 'Напарник посмотрит дневник за 7 дней: что получилось и какие 2–3 шага дадут результат на следующей неделе.'}
                </Text>
              </View>
            )}
            <View style={styles.fastMore} pointerEvents="none">
              <Text style={styles.fastMoreText} numberOfLines={1}>
                {pro && review ? 'Открыть разбор' : pro ? 'Разобрать неделю' : 'Подробнее'}
              </Text>
              <ChevronRight size={15} color={P.accentInk} />
            </View>
          </NeonCard>
        </Pressable>

        { }
        <View style={{ width: fastCardW }}>
          <MealPlanScreen compact />
        </View>

      </ScrollView>

      { }
      <Pressable
        onPress={onOpenFasting}
        accessibilityRole="button"
        accessibilityLabel="Интервальное питание — открыть подробнее"
      >
        <NeonCard radius={20} style={styles.fastCard} innerStyle={styles.fastInner}>
          <View style={styles.fastHead}>
            <Image
              source={FAST_COVER}
              style={styles.fastCover}
              accessibilityLabel="Обложка: медвежонок с часами приёма пищи"
            />
            <Text
              style={styles.fastTitle}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              Интервальное питание
            </Text>
            {fastStartedAt && (
              <View style={styles.fastLive}>
                <View style={styles.fastLiveDot} />
                <Text style={styles.fastLiveText}>Идёт · {fmtDurShort(fastElapsed)}</Text>
              </View>
            )}
          </View>
          <View style={styles.fastBody}>
            { }
            <Ring
              pct={fastPct}
              runId={runId}
              size={72}
              stroke={7}
              centerText={fastStartedAt ? undefined : fastPlan}
              sub={fastStartedAt ? fastPlan : 'Режим'}
              toneOver={false}
            />
            <View style={styles.fastLegend}>
              <View style={styles.fastLegendRow}>
                <View style={[styles.fastDot, { backgroundColor: P.accentText }]} />
                <View style={styles.fastLegendTexts}>
                  <Text style={styles.fastLegendLabel}>Окно питания</Text>
                  <Text style={styles.fastLegendVal}>{fastEatFrom} – {fastEatTo}</Text>
                </View>
              </View>
              <View style={styles.fastLegendRow}>
                <View style={[styles.fastDot, { backgroundColor: P.text3 }]} />
                <View style={styles.fastLegendTexts}>
                  <Text style={styles.fastLegendLabel}>Голодание</Text>
                  <Text style={styles.fastLegendVal}>{fastEatTo} – {fastEatFrom}</Text>
                </View>
              </View>
            </View>
          </View>
          <View style={styles.fastMore} pointerEvents="none">
            <Text style={styles.fastMoreText}>Подробнее</Text>
            <ChevronRight size={16} color={P.accentInk} />
          </View>
        </NeonCard>
      </Pressable>

      { }
      <NeonCard radius={20} style={styles.card} innerStyle={styles.cardInner}>
        <View style={styles.cardHead}>
          <View style={styles.iconTile}>
            <BarChart3 size={18} color={P.accentText} />
          </View>
          <Text style={styles.cardTitle}>Прогресс</Text>
          <Pressable
            onPress={() => router.navigate('/activity')}
            style={styles.headRight}
            accessibilityRole="button"
            accessibilityLabel="Прогресс за 7 дней — открыть отчёты"
          >
            <Text style={styles.headLink}>За 7 дней</Text>
            <ChevronRight size={14} color={P.text3} />
          </Pressable>
        </View>

        <View style={styles.progressRow}>
          <Ring
            pct={kcalGoal > 0 ? todaySum.kcal / kcalGoal : 0}
            runId={runId}
            size={64}
            stroke={7}
            sub="от цели"
          />
          <View style={styles.legend}>
            {legend.map((r) => (
              <View key={r.key} style={styles.legendRow}>
                <View style={[styles.legendDot, { backgroundColor: r.color }]} />
                <Text numberOfLines={1} style={styles.legendLabel}>{r.label}</Text>
                <Text numberOfLines={1} style={styles.legendVal}>
                  {r.value} / {r.norm} {r.unit}
                </Text>
              </View>
            ))}
          </View>
        </View>

        { }
        <View style={styles.segRow}>
          {METRICS.map(([id, label]) => {
            const active = metric === id
            return (
              <Pressable
                key={id}
                onPress={() => setMetric(id)}
                style={[styles.segBtn, active && styles.segBtnActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`График недели: ${label}`}
              >
                <Text style={[styles.segText, active && styles.segTextActive]}>{label}</Text>
              </Pressable>
            )
          })}
        </View>
        <TrendChart
          values={weekValues}
          norm={weekNorm}
          max={chartMax}
          color={metricColor}
          todayIdx={todayIdx}
          onPickDay={pickDay}
        />
      </NeonCard>

      { }
      <View style={styles.forecast}>
        <View style={styles.forecastIcon}>
          <Target size={14} color={P.accentText} />
        </View>
        <View style={styles.forecastTexts}>
          <Text numberOfLines={2} style={styles.forecastTitle}>{forecastText.title}</Text>
          <Text numberOfLines={2} style={styles.forecastSub}>{forecastText.sub}</Text>
        </View>
      </View>

      { }
      <Pressable
        onPress={() => router.push('/shopping')}
        accessibilityRole="button"
        accessibilityLabel="Список покупок — открыть"
      >
        <NeonCard radius={20} style={styles.card} innerStyle={styles.cardInner}>
          <View style={styles.cardHead}>
            <View style={styles.iconTile}>
              <ShoppingCart size={18} color={P.accentText} />
            </View>
            <Text style={styles.cardTitle}>Список покупок</Text>
            <View style={styles.headRight}>
              {shopItems.length > 0 && (
                <Text style={styles.headLink}>
                  {shopItems.length} {goodsWord(shopItems.length)}
                </Text>
              )}
              <ChevronRight size={15} color={P.text3} />
            </View>
          </View>
          {shopItems.length === 0 ? (
            <View style={styles.shopEmptyWrap}>
              <Image
                source={SHOP_BAG}
                style={styles.shopEmptyArt}
                resizeMode="contain"
                accessibilityLabel="Иллюстрация: пакет с продуктами"
              />
              <View style={styles.shopEmptyTexts}>
                <Text style={styles.shopEmptyTitle}>Пока пусто</Text>
                <Text style={styles.shopEmptySub}>
                  Добавьте блюда в план меню — их продукты появятся здесь
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.shopBody}>
              <ScrollView
                style={styles.shopListScroll}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled
              >
                {shopRows.map((it) => (
                  <View key={it.id} style={styles.shopRow}>
                    <View style={[styles.shopCbx, it.done && styles.shopCbxOn]}>
                      {it.done && <Check size={12} color={P.accentInk} strokeWidth={3} />}
                    </View>
                    <Text numberOfLines={1} style={[styles.shopName, it.done && styles.shopNameDone]}>
                      {it.name}
                    </Text>
                    {it.qty > 1 && <Text style={styles.shopQty}>× {it.qty}</Text>}
                  </View>
                ))}
              </ScrollView>
              <View style={styles.shopSide} pointerEvents="none">
                <Image
                  source={SHOP_BAG}
                  style={styles.shopArt}
                  resizeMode="contain"
                  accessibilityLabel="Иллюстрация: пакет с продуктами"
                />
                <View style={styles.shopBtn}>
                  <ShoppingCart size={13} color={P.accentInk} />
                  <Text numberOfLines={1} style={styles.shopBtnText}>Открыть список</Text>
                </View>
              </View>
            </View>
          )}
        </NeonCard>
      </Pressable>

      { }
      <Pressable
        onPress={() => setRecipesOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Добавить рецепт — свои рецепты: создать, посмотреть или записать"
      >
        <NeonCard radius={20} style={styles.recipeCard} innerStyle={styles.recipeInner}>
          <View style={styles.recipeTile}>
            <ChefHat size={22} color={P.accentText} />
          </View>
          <View style={styles.recipeTexts}>
            <Text
              style={styles.recipeName}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              Добавить рецепт
            </Text>
            <Text style={styles.recipeSub} numberOfLines={1}>Свой рецепт · мои рецепты</Text>
          </View>
          <ChevronRight size={18} color={P.text3} />
        </NeonCard>
      </Pressable>

      { }
      {recipesOpen && (
        <RecipesModal
          onClose={() => setRecipesOpen(false)}
          onLogRecipe={(item) => {
            setRecipesOpen(false)
            setRecipePick(item)

            setAddMealId(lastMealId || 'snack')
            setAddOpen(true)
          }}
        />
      )}

      { }
      <AddFoodModal
        open={addOpen}
        onClose={() => {
          setAddOpen(false)
          setRecipePick(null)
        }}
        mealId={addMealId}
        onMealIdChange={(id) => {

          setAddMealId(id)
          setLastMealId(id)
        }}
        initialPick={recipePick}
        onPickConsumed={() => setRecipePick(null)}
      />

      { }
      <WeekReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} />

    </ScrollView>
  )
}

const makeStyles = (P) => ({

  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: spacing.l },
  avatarWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: P.line,
    backgroundColor: P.tile,
  },
  avatar: { width: '100%', height: '100%' },
  headerMain: { flex: 1, minWidth: 0 },
  title: { ...type.display, fontSize: 26, color: P.text, letterSpacing: -0.3 },
  subtitle: {
    ...type.body,
    fontSize: 12,
    color: P.text2,
    marginTop: 1,
  },
  headBtn: { width: 34, height: 38, alignItems: 'center', justifyContent: 'center' },
  headDot: {
    position: 'absolute',
    top: 6,
    right: 5,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: P.red,
  },

  goalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: spacing.l,
  },

  goalChipWrap: {
    width: '48%',
  },
  goalChipInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 10,
    minHeight: 58,
  },
  goalChipOn: { backgroundColor: P.accent, paddingRight: 36 },
  goalEmoji: { fontSize: 21 },
  goalTexts: { flex: 1, minWidth: 0 },
  goalName: {
    fontSize: 14.5,
    fontWeight: '800',
    fontFamily: F[800],
    color: P.text,
  },
  goalNameOn: { color: P.accentInk },
  goalHint: { fontSize: 11, fontWeight: '600', fontFamily: F[600], color: P.text3, marginTop: 1 },
  goalHintOn: { color: P.accentInk },
  goalCheck: {
    position: 'absolute',
    right: 11,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalCheckCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: P.deep,
    alignItems: 'center',
    justifyContent: 'center',
  },

  card: {
    marginTop: spacing.l,
  },

  cardC: { flex: 1, marginTop: 0 },
  cardInner: {
    padding: spacing.l,
  },

  cardInnerC: { paddingHorizontal: spacing.m, paddingVertical: 10 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardHeadC: { gap: 8 },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: P.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTileC: { width: 28, height: 28, borderRadius: 9 },
  cardTitle: { ...type.title, fontSize: 16.5, color: P.text, flex: 1 },
  cardTitleC: { fontSize: 15 },
  headRight: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  headLink: { fontSize: 12.5, fontWeight: '600', fontFamily: F[600], color: P.text3 },

  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 10 },
  legend: { flex: 1, minWidth: 0, gap: 4 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendLabel: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '700',
    fontFamily: F[700],
    color: P.text,
  },
  legendVal: {
    marginLeft: 'auto',
    fontSize: 11,
    fontWeight: '600',
    fontFamily: F[600],
    color: P.text3,
    fontVariant: ['tabular-nums'],
  },
  ringWrap: { position: 'relative' },
  ringCenter: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringPct: { fontWeight: '800', fontFamily: F[800], color: P.text, letterSpacing: -0.5 },
  ringSub: { fontSize: 10.5, fontWeight: '600', fontFamily: F[600], color: P.text3, marginTop: -1 },

  forecast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: P.tileSoft,
    borderRadius: radius.row,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: spacing.m,
  },
  forecastIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: P.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forecastTexts: { flex: 1, minWidth: 0 },
  forecastTitle: { fontSize: 13.5, fontWeight: '700', fontFamily: F[700], color: P.text },
  forecastSub: { fontSize: 11.5, fontWeight: '400', fontFamily: F[400], color: P.text3, marginTop: 1 },

  segRow: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: P.tile,
    borderRadius: 999,
    padding: 3,
    marginTop: 10,
    marginBottom: 6,
  },
  segBtn: {
    paddingHorizontal: 10,
    height: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: { backgroundColor: P.accent },
  segText: { fontSize: 11, fontWeight: '700', fontFamily: F[700], color: P.text2 },
  segTextActive: { color: P.accentInk },
  chartTouch: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
  },

  shopBody: { flexDirection: 'row', gap: 12, marginTop: 10, minHeight: 104, alignItems: 'stretch' },
  shopListScroll: { flex: 1, minWidth: 0, maxHeight: 148 },
  shopSide: { width: 96, alignItems: 'center', justifyContent: 'space-between' },
  shopArt: { width: 56, height: 56 },
  shopEmptyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  shopEmptyArt: { width: 56, height: 56 },
  shopEmptyTexts: { flex: 1, minWidth: 0 },
  shopEmptyTitle: { fontSize: 14, fontWeight: '800', fontFamily: F[800], color: P.text },
  shopEmptySub: {
    fontSize: 12,
    fontWeight: '400',
    fontFamily: F[400],
    color: P.text3,
    marginTop: 2,
    lineHeight: 16,
  },
  shopRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 4 },
  shopCbx: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: P.text3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shopCbxOn: { backgroundColor: P.accent, borderColor: P.accent },
  shopName: { ...type.body, fontSize: 13.5, color: P.text, flex: 1, minWidth: 0 },
  shopNameDone: { color: P.text3, textDecorationLine: 'line-through' },
  shopQty: { fontSize: 12, fontWeight: '600', fontFamily: F[600], color: P.text3 },
  shopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: P.accent,
    borderRadius: 999,
    height: 32,
    paddingHorizontal: 10,
    alignSelf: 'stretch',
  },
  shopBtnText: { fontSize: 11, fontWeight: '800', fontFamily: F[800], color: P.accentInk },

  fastCard: { marginTop: spacing.m },

  fastInner: { padding: 12, gap: 10 },

  fastLive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: P.accentSoft,
    borderRadius: 999,
    height: 24,
    paddingHorizontal: 9,
  },
  fastLiveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: P.green },
  fastLiveText: { fontSize: 10.5, fontWeight: '700', fontFamily: F[700], color: P.text2 },
  fastHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fastCover: { width: 44, height: 44, borderRadius: 13 },
  fastTitle: { ...type.title, fontSize: 15.5, color: P.text, flex: 1, lineHeight: 20 },
  fastBody: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fastLegend: { flex: 1, minWidth: 0, gap: 6 },
  fastLegendRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  fastDot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  fastLegendTexts: { flex: 1, minWidth: 0 },
  fastLegendLabel: { fontSize: 12.5, fontWeight: '700', fontFamily: F[700], color: P.text },
  fastLegendVal: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: F[600],
    color: P.text3,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  fastMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: P.accent,
    borderRadius: 999,
    height: 32,
    alignSelf: 'stretch',
  },
  fastMoreText: { fontSize: 13, fontWeight: '800', fontFamily: F[800], color: P.accentInk },

  reviewInner: { flex: 1, gap: 8 },
  revBodyC: { flex: 1, justifyContent: 'center', gap: 6 },
  revSnippet: {
    fontSize: 12.5,
    fontWeight: '400',
    fontFamily: F[400],
    color: P.text,
    lineHeight: 17,
  },
  revMeta: { fontSize: 10.5, fontWeight: '600', fontFamily: F[600], color: P.text3 },
  revHint: {
    fontSize: 12.5,
    fontWeight: '400',
    fontFamily: F[400],
    color: P.text2,
    lineHeight: 17,
  },

  recipeCard: {
    marginTop: 16,
  },
  recipeInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  recipeTexts: { flex: 1, minWidth: 0 },
  recipeTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: P.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recipeName: { fontSize: 16.5, fontWeight: '800', fontFamily: F[800], color: P.text },
  recipeSub: { fontSize: 12.5, fontWeight: '400', fontFamily: F[400], color: P.text3, marginTop: 2 },
})
