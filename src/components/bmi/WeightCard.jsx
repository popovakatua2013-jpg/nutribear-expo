

import { useEffect, useState } from 'react'
import { Alert, DeviceEventEmitter, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import {
  Activity,
  Calendar,
  ChartLine,
  Check,
  ChevronDown,
  ChevronUp,
  NotebookText,
  Pencil,
  Plus,
  ThumbsUp,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { LinearGradient } from 'expo-linear-gradient'
import { useProfileStore } from '@/store/useProfileStore'
import { useFoodStore } from '@/store/useFoodStore'
import { goalRewardAfterSave } from '@/lib/goal'
import { consumeOpenWeightModal } from '@/lib/navEvents'
import {
  weekWeights,
  monthWeights,
  allWeights,
  healthyRange,
  calcBmi,
  fmtDecimal,
  shortDateNum,
  weightStrip,
} from '@/lib/data/bmi'
import { WeightChart } from './WeightChart'
import { WeightModal } from './WeightModal'
import { useToast } from '../ui/Toast'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'
import { useSheetPad } from '@/lib/useSheetPad'
import { NeonCard } from '../ui/NeonCard'
import { GradientTile } from '../ui/GradientTile'
import { useThemeColors } from '@/lib/use-theme'

const PERIODS = [
  { id: 'week', label: 'Неделя' },
  { id: 'month', label: 'Месяц' },
  { id: 'all', label: 'Всё' },
]
const DELTA_CAPTION = { week: 'за неделю', month: 'за месяц', all: 'за всё время' }

const shortDay = (iso) =>
  new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })

export function WeightCard() {
  const themeColors = useThemeColors()

  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  const heightCm = useProfileStore((s) => s.heightCm)
  const weightKg = useProfileStore((s) => s.weightKg)

  const foodGoal = useFoodStore((s) => s.goal)
  const goalWeightKg = useProfileStore((s) => s.goalWeightKg)
  const goalReachedAt = useProfileStore((s) => s.goalReachedAt)
  const weights = useProfileStore((s) => s.weights)
  const addWeight = useProfileStore((s) => s.addWeight)
  const updateWeight = useProfileStore((s) => s.updateWeight)
  const removeWeight = useProfileStore((s) => s.removeWeight)
  const setProfile = useProfileStore((s) => s.setProfile)
  const { toast } = useToast()
  const [open, setOpen] = useState(false)

  const [secOpen, setSecOpen] = useState(true)
  const [period, setPeriod] = useState('week')
  const [menuOpen, setMenuOpen] = useState(false)
  const [journalOpen, setJournalOpen] = useState(false)

  const [showAllRecs, setShowAllRecs] = useState(false)
  const [editing, setEditing] = useState(null)
  const [kgText, setKgText] = useState('')

  const [heightOpen, setHeightOpen] = useState(false)
  const [heightText, setHeightText] = useState('')

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('nutribear/expand-weight-section', () =>
      setSecOpen(true)
    )
    return () => sub.remove()
  }, [])

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('nutribear/open-weight', () => setOpen(true))
    if (consumeOpenWeightModal()) setOpen(true)
    return () => sub.remove()
  }, [])

  useEffect(() => {
    if (journalOpen) setShowAllRecs(false)
  }, [journalOpen])

  const allPts = allWeights(weights)
  const fewData = weights.length < 2

  const journalPts = [...weights]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-24)
    .map((r) => ({ label: shortDateNum(new Date(r.date)), kg: r.kg }))

  const winStart = new Date()
  winStart.setDate(winStart.getDate() - (period === 'month' ? 29 : 6))
  const winStartNum =
    winStart.getFullYear() * 10000 + (winStart.getMonth() + 1) * 100 + winStart.getDate()
  const hasOlder =
    period !== 'all' &&
    weights.some((r) => {
      const d = new Date(r.date)
      return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() < winStartNum
    })

  let data
  let deltaLabel = DELTA_CAPTION[period]
  if (period === 'all' && allPts.length >= 2) {

    data = allPts
  } else if (!fewData && !hasOlder) {

    data = journalPts.length >= 2 ? journalPts : allPts
    deltaLabel = 'с первой записи'
  } else {
    data =
      period === 'month'
        ? monthWeights(weightKg, weights)
        : weekWeights(weightKg, weights)
  }
  const last = data[data.length - 1]
  const periodDelta = Math.round((last.kg - data[0].kg) * 10) / 10

  const { min, max } = healthyRange(heightCm)
  const towardNorm =
    (periodDelta < 0 && last?.kg >= min) || (periodDelta > 0 && last?.kg <= max)

  const goalDiff =
    goalWeightKg != null ? Math.round((weightKg - goalWeightKg) * 10) / 10 : 0
  const goalReached = goalWeightKg != null && Math.abs(goalDiff) < 0.05

  const wantDown = goalWeightKg != null && goalWeightKg < weightKg - 0.05
  const wantUp = goalWeightKg != null && goalWeightKg > weightKg + 0.05

  const startRec =
    weights.length > 0
      ? weights.reduce((a, b) => (new Date(a.date) <= new Date(b.date) ? a : b))
      : null
  const startKg = startRec ? startRec.kg : weightKg
  let goalPct = 0
  if (goalWeightKg != null) {
    if (goalReached) {
      goalPct = 1
    } else if (wantUp && goalWeightKg > startKg) {
      goalPct = (weightKg - startKg) / (goalWeightKg - startKg)
    } else if (wantDown && startKg > goalWeightKg) {
      goalPct = (startKg - weightKg) / (startKg - goalWeightKg)
    }
    goalPct = Math.max(0, Math.min(1, goalPct))
  }

  const periodTowardGoal = goalReached
    ? true
    : wantDown
      ? periodDelta < -0.05 ? true : periodDelta > 0.05 ? false : null
      : wantUp
        ? periodDelta > 0.05 ? true : periodDelta < -0.05 ? false : null
        : null

  const strip = weightStrip({
    delta: fewData ? null : periodDelta,
    towardGoal: goalWeightKg != null ? periodTowardGoal : null,
    towardNorm,
    goalReached,
    goalPendingKg:
      goalWeightKg != null && !goalReached ? Math.abs(goalDiff) : null,
    gaining: wantUp,
  })
  const toneColor =
    strip.tone === 'bad' ? themeColors.bad : strip.tone === 'info' ? themeColors.dim : themeColors.good

  const away =
    goalWeightKg != null ? periodTowardGoal === false : towardNorm === false
  const lineColor = fewData ? themeColors.dim : away ? themeColors.bad : themeColors.good

  const bmiNow = calcBmi(weightKg, heightCm)
  const weightTone =
    bmiNow >= 25
      ? themeColors.sub
      : bmiNow > 0 && bmiNow < 18.5
        ? themeColors.warn
        : themeColors.accentBright

  const todayStr = new Date().toDateString()

  function handleSave({ heightCm: h, weightKg: w, weightChanged, goalKg }) {

    const reward = goalRewardAfterSave({
      prevGoal: goalWeightKg,
      prevReachedAt: goalReachedAt,
      prevWeight: weightKg,
      weight: w,
      weightChanged,
      goalKg,
    })

    if (h !== heightCm) setProfile({ heightCm: h })
    if (weightChanged) addWeight(w)
    if (goalKg !== undefined) setProfile({ goalWeightKg: goalKg })
    if (reward.reachedAt !== undefined) setProfile({ goalReachedAt: reward.reachedAt })

    if (reward.celebrate) {
      Alert.alert(
        '🎉 Цель достигнута!',
        `Вес ${fmtDecimal(w)} кг — ты у цели! Дальше — удержание: взвешивайся раз в неделю и держи норму калорий.`
      )
    }
  }

  function saveEdit() {
    const w = Math.round(Number(String(kgText).trim().replace(',', '.')) * 10) / 10
    if (!Number.isFinite(w) || w < 25 || w > 300) {
      toast({ title: '⚖️ Проверьте вес', description: 'От 25 до 300 кг, например 72,5' })
      return
    }
    updateWeight(editing.id, w)
    toast({ title: '✏️ Изменено', description: `Вес измерения: ${fmtDecimal(w)} кг` })
    setEditing(null)
  }

  function removeMeasurement(w) {
    removeWeight(w.id)
    if (editing && editing.id === w.id) setEditing(null)
    toast({ title: '🗑 Измерение удалено', description: `${shortDay(w.date)} · ${fmtDecimal(w.kg)} кг` })
  }

  function saveHeight() {
    const h = Math.round(Number(String(heightText).trim().replace(',', '.')))
    if (!Number.isFinite(h) || h < 80 || h > 250) {
      toast({ title: '❗ Проверьте рост', description: 'От 80 до 250 см, например 165' })
      return
    }
    setProfile({ heightCm: h })
    setHeightOpen(false)
    toast({ title: '📏 Рост обновлён', description: `${h} см — ИМТ пересчитан` })
  }

  return (

    <NeonCard accessibilityLabel="Динамика веса" className="p-4">
      <View className="gap-2.5">
      { }
      <Pressable
        onPress={() => setSecOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: secOpen }}
        accessibilityLabel={secOpen ? 'Свернуть динамику веса' : 'Развернуть динамику веса'}
        className="flex-row items-center gap-2.5 active:opacity-80"
      >
        <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-bear-accentFaint3 bg-bear-card2">
          <ChartLine size={20} color={themeColors.accentSoft} />
        </View>
        <Text className="min-w-0 flex-1 font-bold text-[22px] tracking-tight text-bear-text">
          Динамика веса
        </Text>

        { }
        <View>
          {menuOpen && (

            <Pressable
              accessibilityLabel="Закрыть выбор периода"
              onPress={() => setMenuOpen(false)}
              style={{ position: 'absolute', top: -999, left: -999, right: -999, bottom: -999 }}
            />
          )}
          <Pressable
            onPress={() => setMenuOpen((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={`Период графика: ${PERIODS.find((p) => p.id === period)?.label}. Нажмите, чтобы изменить`}
            className="flex-row items-center gap-1 rounded-full border border-bear-accentFaint3 bg-bear-card2 px-2.5 py-[7px] active:opacity-70"
          >
            <Calendar size={15} color={themeColors.accentBright} />
            <Text className="font-semibold text-[15px] text-bear-bright">
              {PERIODS.find((p) => p.id === period)?.label}
            </Text>
            {menuOpen ? (
              <ChevronUp size={14} color={themeColors.sub} />
            ) : (
              <ChevronDown size={14} color={themeColors.sub} />
            )}
          </Pressable>

          {menuOpen && (
            <View
              className="absolute right-0 top-9 z-10 w-[124px] overflow-hidden rounded-2xl border border-bear-accentBorder bg-bear-pop py-1.5"
              style={{ elevation: 16 }}
            >
              {PERIODS.map((p) => {
                const active = period === p.id
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => {
                      setPeriod(p.id)
                      setMenuOpen(false)
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Период графика: ${p.label}`}
                    className="flex-row items-center justify-between px-3 py-2 active:opacity-60"
                  >
                    <Text
                      className={`font-semibold text-[16.5px] ${active ? 'text-bear-text' : 'text-bear-sub'}`}
                    >
                      {p.label}
                    </Text>
                    {active && <Check size={15} color={themeColors.accentBright} />}
                  </Pressable>
                )
              })}
            </View>
          )}
        </View>

        { }
        {secOpen ? (
          <ChevronUp size={17} color={themeColors.sub} />
        ) : (
          <ChevronDown size={17} color={themeColors.sub} />
        )}
      </Pressable>

      {secOpen && (
        <>
      { }
      <View className="flex-row items-stretch gap-2.5">
        { }
        <GradientTile
          radius={16}
          className="justify-between p-3.5"
          style={{ width: 122, flexShrink: 0 }}
        >
          <View>
            <Pressable
              onPress={() => setOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Записать вес"
              className="active:opacity-70"
            >
              <Text maxFontSizeMultiplier={1.2} className="font-sans text-[15px] text-bear-sub">
                Текущий вес
              </Text>
              { }
              <Text
                maxFontSizeMultiplier={1.15}
                className="mt-1.5 font-extrabold text-[27px] leading-none tracking-tight"
                style={{ color: weightTone }}
              >
                {fmtDecimal(weightKg)}
                <Text className="font-semibold text-[16.5px] text-bear-sub2"> кг</Text>
              </Text>
            </Pressable>

            { }
            <Pressable
              onPress={() => {
                setHeightText(String(heightCm))
                setHeightOpen(true)
              }}
              accessibilityRole="button"
              accessibilityLabel={`Рост ${heightCm} сантиметров — изменить`}
              className="mt-1.5 flex-row items-center gap-1 self-start active:opacity-70"
            >
              <Text maxFontSizeMultiplier={1.2} className="font-sans text-[15px] text-bear-sub">Рост</Text>
              <Text maxFontSizeMultiplier={1.2} className="font-bold text-[16px] text-bear-text">
                {heightCm} см
              </Text>
              <Pencil size={15} color={themeColors.link} />
            </Pressable>
          </View>

          <View>
            <View className="flex-row items-center gap-1">
              {!fewData && periodDelta < 0 && (
                <TrendingDown size={14} color={toneColor} />
              )}
              {!fewData && periodDelta > 0 && (
                <TrendingUp size={14} color={toneColor} />
              )}
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                className="font-semibold text-[15px]"
                style={{ color: toneColor }}
              >
                {fewData
                  ? '—'
                  : periodDelta === 0
                    ? 'без изменений'
                    : `${periodDelta > 0 ? '+' : '−'}${fmtDecimal(Math.abs(periodDelta))} кг`}
              </Text>
            </View>
            <Text maxFontSizeMultiplier={1.2} className="mt-0.5 font-sans text-[14.5px] text-bear-dim">
              {fewData ? 'нужно ещё взвешивание' : deltaLabel}
            </Text>
          </View>

          <View>
            <View className="mb-2 h-px bg-bear-card2" />
            <Text maxFontSizeMultiplier={1.2} className="font-sans text-[15px] text-bear-sub">
              Цель
            </Text>
            { }
            <Pressable
              onPress={() => setOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={goalWeightKg != null ? `Цель ${fmtDecimal(goalWeightKg)} килограммов — изменить` : 'Задать цель по весу'}
              className="mt-0.5 flex-row items-center gap-1 self-start active:opacity-70"
            >
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                className="font-bold text-[17.5px] text-bear-text"
              >
                {goalWeightKg != null ? `${fmtDecimal(goalWeightKg)} кг` : 'не задана'}
              </Text>
              <Pencil size={15} color={themeColors.link} />
            </Pressable>

            { }
            {goalWeightKg != null ? (
              goalReached ? (
                <View accessibilityLabel="Цель по весу достигнута" className="mt-2">
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    maxFontSizeMultiplier={1.2}
                    className="font-semibold text-[13px]"
                    style={{ color: themeColors.good }}
                  >
                    Цель достигнута!
                  </Text>
                  <View className="mt-1 h-1.5 overflow-hidden rounded-full bg-bear-card2">
                    <View
                      className="h-full rounded-full"
                      style={{ width: '100%', backgroundColor: themeColors.good }}
                    />
                  </View>
                </View>
              ) : (
                <View
                  accessibilityLabel={`До цели ${fmtDecimal(Math.abs(goalDiff))} килограммов, прогресс ${Math.round(goalPct * 100)} процентов`}
                  className="mt-2"
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    maxFontSizeMultiplier={1.2}
                    className="font-sans text-[13px] text-bear-dim"
                  >
                    До цели {fmtDecimal(Math.abs(goalDiff))} кг
                  </Text>
                  <View className="mt-1 h-1.5 overflow-hidden rounded-full bg-bear-card2">
                    <View
                      className="h-full rounded-full"
                      style={{ width: `${Math.max(goalPct * 100, 4)}%`, backgroundColor: lineColor }}
                    />
                  </View>
                </View>
              )
            ) : (
              heightCm > 50 && (
                <Text
                  maxFontSizeMultiplier={1.2}
                  accessibilityLabel={`Здоровый диапазон для роста ${heightCm} сантиметров: от ${min} до ${max} килограммов`}
                  className="mt-2 font-sans text-[13px] leading-snug text-bear-dim"
                >
                  Норма: {min}–{max} кг
                </Text>
              )
            )}
          </View>

          { }
          <Pressable
            onPress={() => setOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Записать вес"
            className="mt-2 overflow-hidden rounded-xl active:opacity-80"
          >
            <LinearGradient
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              colors={[themeColors.accent, themeColors.accentBright]}
              style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 8 }}
            >
              <Plus size={32} color={themeColors.accentOn} strokeWidth={2.75} />
            </LinearGradient>
          </Pressable>
        </GradientTile>

        { }
        <GradientTile radius={16} className="p-3" style={{ flex: 1, minWidth: 0 }}>
          { }
          <View
            className="self-start rounded-full bg-bear-card2 px-2.5 py-1.5"
            accessibilityLabel={
              fewData
                ? 'Изменение веса: пока нет данных — нужно ещё взвешивание'
                : `Изменение веса ${deltaLabel}: ${
                    periodDelta === 0
                      ? '0 кг'
                      : `${periodDelta > 0 ? '+' : '−'}${fmtDecimal(Math.abs(periodDelta))} кг`
                  }`
            }
          >
            <View className="flex-row items-center gap-1.5">
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: toneColor,
                }}
              />
              { }
              <Text
                maxFontSizeMultiplier={1.2}
                className="font-semibold text-[15px]"
                style={{ color: toneColor }}
              >
                {`Изменение: ${
                  fewData
                    ? '—'
                    : periodDelta === 0
                      ? '0 кг'
                      : `${periodDelta > 0 ? '+' : '−'}${fmtDecimal(Math.abs(periodDelta))} кг`
                }`}
              </Text>
            </View>
          </View>

          { }
          <Pressable
            onPress={() => setJournalOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={
              weights.length > 0
                ? `График веса — открыть журнал веса, записей: ${weights.length}`
                : 'График веса — открыть журнал веса'
            }
            className="active:opacity-70"
          >
            <WeightChart data={data} goalKg={goalWeightKg} color={lineColor} lastBadge height={128} />
            <View className="mt-1 flex-row items-center justify-center gap-1">
              <NotebookText size={14} color={themeColors.link} />
              <Text className="font-sans text-[14.5px] font-semibold text-bear-link">
                {weights.length > 0 ? `Журнал веса · ${weights.length}` : 'Журнал веса'}
              </Text>
            </View>
          </Pressable>

          { }
          <View
            accessibilityLabel={`${strip.title}. ${strip.text}`}
            className="mt-0.5 flex-row items-center gap-2 rounded-xl p-2.5"
            style={{ backgroundColor: themeColors.card2 }}
          >
            <View
              className="h-9 w-9 shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: themeColors.accentFaint,
              }}
            >
              <Activity
                size={16}
                color={
                  strip.tone === 'bad' || strip.tone === 'push'
                    ? themeColors.warn
                    : themeColors.link
                }
              />
            </View>
            <View className="min-w-0 flex-1">
              { }
              <Text
                maxFontSizeMultiplier={1.2}
                className="font-bold text-[16px] text-bear-text"
              >
                {strip.title}
              </Text>
              { }
              <Text
                maxFontSizeMultiplier={1.25}
                className="font-sans text-[14.5px] leading-snug text-bear-sub"
              >
                {strip.text}
              </Text>
            </View>
            { }
            {strip.tone === 'push' ? (
              <ThumbsUp size={22} color={themeColors.warn} />
            ) : strip.tone === 'info' ? null : strip.tone === 'bad' ? null : (
              <ThumbsUp size={22} color={themeColors.good} />
            )}
          </View>
        </GradientTile>
      </View>

        </>
      )}

      <WeightModal
        open={open}
        onClose={() => setOpen(false)}
        height={heightCm}
        weight={weightKg}
        goalWeight={goalWeightKg}
        onSave={handleSave}
      />

      { }
      <Modal
        visible={journalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setJournalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          onLayout={kb.onLayout}
          className="flex-1 items-center justify-center bg-black/60 px-6"
          style={{ paddingBottom: sheetPad }}
        >
          <View className="w-full rounded-3xl border border-bear-line bg-bear-pop p-5">
            <View className="flex-row items-center justify-between">
              <Text className="font-bold text-[20px] text-bear-text">Журнал веса</Text>
              <ModalClose onPress={() => setJournalOpen(false)} label="Закрыть журнал веса" />
            </View>

            {weights.length === 0 ? (
              <View className="items-center py-5" accessibilityLabel="Журнал веса пуст">
                <Text className="text-[38px]">🐻</Text>
                <Text className="mt-2 font-bold text-[18px] text-bear-text">
                  Журнал пока пуст
                </Text>
                <Text
                  maxFontSizeMultiplier={1.25}
                  className="mt-1 text-center font-sans text-[15px] leading-snug text-bear-sub"
                >
                  Запишите первый вес — и здесь появится история взвешиваний
                </Text>
                <Pressable
                  onPress={() => {
                    setJournalOpen(false)
                    setOpen(true)
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Записать вес"
                  className="mt-4 w-full items-center rounded-2xl bg-bear-accent py-3 active:opacity-80"
                >
                  <Text className="font-bold text-[17.5px]" style={{ color: themeColors.accentOn }}>
                    Записать вес
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Text className="mt-1 font-sans text-[15px] text-bear-sub">
                  {`Записей: ${weights.length} · тап по записи — изменить${
                    weights.length > 1 && !showAllRecs ? ' · видна свежая' : ''
                  }`}
                </Text>

                <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false} className="mt-3">
                  <View className="gap-1">
                    {(showAllRecs ? weights : weights.slice(0, 1)).map((w) => {
                      const isToday = new Date(w.date).toDateString() === todayStr
                      return (
                        <Pressable
                          key={w.id}
                          onPress={() => {
                            setEditing(w)
                            setKgText(String(w.kg))
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={`Изменить вес ${fmtDecimal(w.kg)} кг от ${isToday ? 'сегодня' : shortDay(w.date)}`}
                          className="flex-row items-center gap-2 rounded-xl px-2.5 py-2 active:opacity-70"
                          style={{
                            backgroundColor: isToday
                              ? themeColors.accentFaint
                              : themeColors.card2,
                          }}
                        >
                          <Text
                            className={`shrink-0 font-sans text-[15px] ${
                              isToday ? 'font-bold text-bear-accentBright' : 'text-bear-dim'
                            }`}
                          >
                            {isToday ? 'Сегодня' : shortDay(w.date)}
                          </Text>
                          <Text
                            numberOfLines={1}
                            className="min-w-0 flex-1 text-right font-semibold text-[17px] text-bear-text"
                          >
                            {fmtDecimal(w.kg)} кг
                          </Text>
                          <Pressable
                            onPress={() => removeMeasurement(w)}
                            accessibilityRole="button"
                            accessibilityLabel={`Удалить вес ${fmtDecimal(w.kg)} кг`}
                            className="shrink-0 rounded p-1 active:opacity-60"
                          >
                            <Trash2 size={15} color={themeColors.sub2} />
                          </Pressable>
                        </Pressable>
                      )
                    })}
                  </View>
                </ScrollView>

                { }
                {weights.length > 1 && (
                  <Pressable
                    onPress={() => setShowAllRecs((v) => !v)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      showAllRecs
                        ? 'Свернуть журнал веса'
                        : `Показать все записи журнала: ${weights.length}`
                    }
                    className="mt-2.5 items-center rounded-xl bg-bear-card2 py-2.5 active:opacity-70"
                  >
                    <Text className="font-semibold text-[15px] text-bear-link">
                      {showAllRecs ? 'Свернуть' : `Показать все записи (${weights.length})`}
                    </Text>
                  </Pressable>
                )}
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      { }
      <Modal visible={Boolean(editing)} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          onLayout={kb.onLayout}
          className="flex-1 items-center justify-center bg-black/60 px-6"
          style={{ paddingBottom: sheetPad }}
        >
          <View className="w-full rounded-3xl border border-bear-line bg-bear-pop p-5">
            <View className="flex-row items-center justify-between">
              <Text className="font-bold text-[20px] text-bear-text">Изменить вес</Text>
              <ModalClose onPress={() => setEditing(null)} />
            </View>
            <Text className="mt-1 font-sans text-[15px] text-bear-sub">
              Измерение от {editing ? shortDay(editing.date) : ''}
            </Text>

            <Text className="mt-4 font-medium text-[16px] text-bear-sub">Вес, кг</Text>
            <TextInput
              value={kgText}
              onChangeText={setKgText}
              keyboardType="decimal-pad"
              maxLength={6}
              textAlign="center"
              accessibilityLabel="Новый вес измерения в килограммах"
              className="mt-1.5 rounded-2xl border border-bear-line bg-bear-card2 px-4 py-3 font-semibold text-[19px] text-bear-text"
            />

            { }
            <View className="mt-5 flex-row">
              <Pressable
                onPress={saveEdit}
                accessibilityRole="button"
                accessibilityLabel="Сохранить новый вес"
                className="flex-1 items-center rounded-2xl bg-bear-accent py-3 active:opacity-80"
              >
                <Text className="font-bold text-[17.5px]" style={{ color: themeColors.accentOn }}>
                  Сохранить
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      { }
      <Modal visible={heightOpen} transparent animationType="fade" onRequestClose={() => setHeightOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          onLayout={kb.onLayout}
          className="flex-1 items-center justify-center bg-black/60 px-6"
          style={{ paddingBottom: sheetPad }}
        >
          <View className="w-full rounded-3xl border border-bear-line bg-bear-pop p-5">
            <View className="flex-row items-center justify-between">
              <Text className="font-bold text-[20px] text-bear-text">Изменить рост</Text>
              <ModalClose onPress={() => setHeightOpen(false)} />
            </View>
            <Text className="mt-1 font-sans text-[15px] text-bear-sub">
              ИМТ и норма калорий пересчитаются сами
            </Text>

            <Text className="mt-4 font-medium text-[16px] text-bear-sub">Рост, см</Text>
            <TextInput
              value={heightText}
              onChangeText={setHeightText}
              keyboardType="number-pad"
              maxLength={3}
              textAlign="center"
              accessibilityLabel="Рост в сантиметрах"
              className="mt-1.5 rounded-2xl border border-bear-line bg-bear-card2 px-4 py-3 font-semibold text-[19px] text-bear-text"
            />

            <View className="mt-5 flex-row">
              <Pressable
                onPress={saveHeight}
                accessibilityRole="button"
                accessibilityLabel="Сохранить рост"
                className="flex-1 items-center rounded-2xl bg-bear-accent py-3 active:opacity-80"
              >
                <Text className="font-bold text-[17.5px]" style={{ color: themeColors.accentOn }}>
                  Сохранить
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      </View>
    </NeonCard>
  )
}
