

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DeviceEventEmitter, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import Notifications from '@/lib/notifs'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'
import { useSheetPad } from '@/lib/useSheetPad'
import { X } from 'lucide-react-native'
import { ActivityStats } from '@/components/activity/ActivityStats'
import { ExerciseSection } from '@/components/activity/ExerciseSection'
import { WaterModal } from '@/components/home/WaterModal'
import { ActivityBreakdownModal } from '@/components/home/ActivityBreakdownModal'
import { DailySummary } from '@/components/home/DailySummary'
import { SoftGlow } from '@/components/ui/SoftGlow'
import { NeonCard } from '@/components/ui/NeonCard'
import { Greeting } from '@/components/home/Greeting'
import { EveningNudge } from '@/components/home/EveningNudge'
import { CycleBadge } from '@/components/home/CycleBadge'
import { MealPlanCard } from '@/components/home/MealPlanCard'
import { NutritionRating } from '@/components/home/NutritionRating'
import { AllMealsModal } from '@/components/home/AllMealsModal'
import { AddFoodModal } from '@/components/food/AddFoodModal'
import { AiChat } from '@/components/home/AiChat'
import { FoodInsight } from '@/components/home/FoodInsight'
import { useFoodStore } from '@/store/useFoodStore'
import { useActivityStore, selectTotalSteps } from '@/store/useActivityStore'
import { kickPedometerSync } from '@/lib/pedometer'
import { useExerciseStore, totalBurned } from '@/store/useExerciseStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useCycleStore } from '@/store/useCycleStore'
import { useDayTypesStore } from '@/store/useDayTypesStore'
import { useHistoryStore, dayKeyOf } from '@/store/useHistoryStore'
import { dayMark as dayMarkOf, kcalWithDayMark } from '@/lib/data/dayContext'
import { streakOf } from '@/lib/streak'
import { totalConsumed, dayBju } from '@/lib/data/diary'
import { WATER_GLASS, xpForDay } from '@/lib/data/activity'
import { formatNum } from '@/lib/format'
import { useToast } from '@/components/ui/Toast'
import { useThemeColors } from '@/lib/use-theme'

export default function HomeScreen() {
  const themeColors = useThemeColors()
  const insets = useSafeAreaInsets()

  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  const { toast } = useToast()
  const scrollRef = useRef(null)
  const [addOpen, setAddOpen] = useState(false)
  const [allOpen, setAllOpen] = useState(false)
  const [waterOpen, setWaterOpen] = useState(false)

  const [activityOpen, setActivityOpen] = useState(false)
  const [mealId, setMealId] = useState('breakfast')

  const [stepsOpen, setStepsOpen] = useState(false)
  const [stepsVal, setStepsVal] = useState('')

  const [goalEdit, setGoalEdit] = useState(null)
  const [goalVal, setGoalVal] = useState('')

  function openGoalEdit(cfg) {
    setGoalEdit(cfg)
    setGoalVal('')
  }

  function saveGoal() {
    if (!goalEdit) return
    const n = Math.round(Number(String(goalVal).replace(',', '.')) || 0)
    if (n < goalEdit.min || n > goalEdit.max) {
      toast({
        title: '❗ Неверное значение',
        description: `От ${formatNum(goalEdit.min)} до ${formatNum(goalEdit.max)} ${goalEdit.unit}`,
      })
      return
    }
    setGoals({ [goalEdit.field]: n })
    toast({
      title: '🎯 Цель обновлена',
      description: `${goalEdit.title}: ${formatNum(n)} ${goalEdit.unit} в день`,
    })
    setGoalEdit(null)
  }

  const entries = useFoodStore((s) => s.entries)
  const waterMl = useActivityStore((s) => s.waterMl)
  const extraSteps = useActivityStore(selectTotalSteps)
  const addWater = useActivityStore((s) => s.addWater)
  const removeWaterLog = useActivityStore((s) => s.removeWaterLog)
  const addSteps = useActivityStore((s) => s.addSteps)
  const exLogs = useExerciseStore((s) => s.logs)
  const recordToday = useHistoryStore((s) => s.record)
  const historyDays = useHistoryStore((s) => s.days)

  const streak = useMemo(() => streakOf(historyDays), [historyDays])
  const goals = useGoalsStore((s) => s.goals)
  const setGoals = useGoalsStore((s) => s.setGoals)

  const dayMarks = useDayTypesStore((s) => s.marks)
  const dayDeltas = useDayTypesStore((s) => s.deltas)
  const cycEnabled = useCycleStore((s) => s.enabled)
  const cycLastStart = useCycleStore((s) => s.lastStart)
  const cycLength = useCycleStore((s) => s.length)
  const cycBleed = useCycleStore((s) => s.bleed)
  const cycHistory = useCycleStore((s) => s.history)
  const todayKeyStr = dayKeyOf()
  const dayCtx = useMemo(() => ({ marks: dayMarks, deltas: dayDeltas }), [dayMarks, dayDeltas])
  const cycSnapshot = useMemo(
    () => ({ enabled: cycEnabled, lastStart: cycLastStart, length: cycLength, bleed: cycBleed, history: cycHistory }),
    [cycEnabled, cycLastStart, cycLength, cycBleed, cycHistory]
  )

  const kcalTargetToday = useMemo(
    () => kcalWithDayMark(goals.kcal, todayKeyStr, dayCtx, cycSnapshot),
    [goals.kcal, todayKeyStr, dayCtx, cycSnapshot]
  )
  const mark = useMemo(() => dayMarkOf(todayKeyStr, dayCtx, cycSnapshot), [todayKeyStr, dayCtx, cycSnapshot])

  const consumed = totalConsumed(entries)
  const day = dayBju(entries)

  const burned = totalBurned(exLogs, dayKeyOf(), extraSteps)
  const mealCount = Object.values(entries).flat().length

  const xp = xpForDay({ steps: extraSteps, waterMl, mealCount, burned })
  const waterPct = Math.min(
    100,
    Math.round((waterMl / Math.max(1, goals.waterMl)) * 100)
  )

  const exMinToday = (exLogs[dayKeyOf()] || []).reduce(
    (s, e) => s + (Number(e.minutes) || 0),
    0
  )
  const minutes = Math.round(extraSteps / 100) + exMinToday
  const minutesPct = Math.min(
    100,
    Math.round((minutes / Math.max(1, goals.minutes)) * 100)
  )

  useEffect(() => {
    recordToday(dayKeyOf(), { kcal: consumed, waterMl, steps: extraSteps, burned, xp })
  }, [consumed, waterMl, extraSteps, burned, xp, recordToday])

  function handleAddWater() {
    const id = addWater(WATER_GLASS)
    toast({
      title: '💧 Стакан воды выпит!',
      description: `+${WATER_GLASS} мл · ${Math.min(
        100,
        Math.round(((waterMl + WATER_GLASS) / Math.max(1, goals.waterMl)) * 100)
      )}% нормы`,

      action: {
        label: 'Отменить',
        onPress: () => {
          removeWaterLog(id)
          toast({ title: '↩️ Отменено', description: `Минус ${formatNum(WATER_GLASS)} мл` })
        },
      },
    })
  }

  function saveSteps() {
    const n = Math.round(Number(String(stepsVal).replace(/\s/g, '').replace(',', '.')) || 0)
    if (!Number.isFinite(n) || n < 1 || n > 50000) {
      toast({
        title: '❗ Проверьте шаги',
        description: 'От 1 до 50 000 за раз, например 4 500',
      })
      return
    }
    addSteps(n)
    setStepsOpen(false)
    setStepsVal('')
    toast({
      title: '🚶 Шаги записаны!',
      description: `+${formatNum(n)} шагов к сегодняшнему результату`,
    })
  }

  useFocusEffect(
    useCallback(() => {
      kickPedometerSync()
      return () => {
        setAddOpen(false)
        setAllOpen(false)
        setWaterOpen(false)
        setStepsOpen(false)
        setActivityOpen(false)
      }
    }, [])
  )

  useEffect(() => {
    const subWater = DeviceEventEmitter.addListener('nutribear/open-water', () =>
      setWaterOpen(true)
    )
    const subFood = DeviceEventEmitter.addListener('nutribear/open-food', (e) => {
      setMealId(e?.mealId || 'breakfast')
      setAddOpen(true)
    })

    Notifications?.getLastNotificationResponseAsync()
      ?.then((resp) => {
        const data = resp?.notification?.request?.content?.data
        if (data?.kind === 'water') setWaterOpen(true)
        else if (data?.kind === 'meal') {
          setMealId(data.mealId || 'breakfast')
          setAddOpen(true)
        }
      })
      ?.catch(() => {})
    return () => {
      subWater.remove()
      subFood.remove()
    }
  }, [])

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('nutribear/scroll-to-view', ({ tag }) => {
      try {
        const sc = scrollRef.current
        if (sc && typeof sc.scrollResponderScrollNativeHandleToKeyboard === 'function') {
          sc.scrollResponderScrollNativeHandleToKeyboard(tag, 90, true)
        }
      } catch {}
    })
    return () => sub.remove()
  }, [])

  function openAdd(id) {
    setMealId(id)
    setAddOpen(true)
  }

  return (
    <View className="flex-1 bg-bear-bg">
      { }
      <SoftGlow id="glowHomeTR" w={260} h={210} peak={0.32} color={themeColors.accent} style={{ top: -30, right: -60 }} />
      <SoftGlow id="glowHomeL" w={190} h={210} peak={0.15} color={themeColors.accentBright} style={{ top: 80, left: -56 }} />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, gap: 20, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        { }
        <Greeting />

        { }
        <FoodInsight />

        { }
        <DailySummary
          consumed={consumed}
          target={kcalTargetToday}
          bju={day}
          burned={burned}
          burnGoal={goals.burnKcal}
          streak={streak}
          dayMark={mark}
          onEditKcalGoal={() =>
            openGoalEdit({ field: 'kcal', title: 'Цель по калориям', unit: 'ккал', min: 800, max: 6000 })
          }
          onEditBurnGoal={() =>
            openGoalEdit({ field: 'burnKcal', title: 'Цель «сжечь за день»', unit: 'ккал', min: 50, max: 5000 })
          }
        />

        { }
        <MealPlanCard
          onAdd={openAdd}
          onViewAll={() => setAllOpen(true)}
        />

        { }
        <CycleBadge />

        { }
        { }
        <NeonCard className="p-3">
          <ActivityStats
            steps={extraSteps}
            burned={burned}
            minutes={minutes}
            minutesGoal={goals.minutes}
            minutesPct={minutesPct}
            waterPct={waterPct}
            waterMl={waterMl}
            stepsGoal={goals.steps}
            waterGoalMl={goals.waterMl}
            burnGoal={goals.burnKcal}
            onEditBurnGoal={() =>
              openGoalEdit({ field: 'burnKcal', title: 'Цель «сжечь за день»', unit: 'ккал', min: 50, max: 5000 })
            }
            onOpenWater={() => setWaterOpen(true)}
            onEditWaterGoal={() =>
              openGoalEdit({ field: 'waterMl', title: 'Цель по воде', unit: 'мл', min: 500, max: 6000 })
            }
            onOpenStepsInput={() => setStepsOpen(true)}
            onOpenActivity={() => setActivityOpen(true)}
          />
        </NeonCard>

        { }
        <ExerciseSection />

        { }
        <EveningNudge
          waterPct={waterPct}
          waterMl={waterMl}
          waterGoalMl={goals.waterMl}
          kcal={consumed}
          kcalGoal={kcalTargetToday}
          onAddWater={handleAddWater}
          onAddFood={() => openAdd('dinner')}
        />

        { }
        <NutritionRating />
      </ScrollView>

      { }
      <AiChat />

      <AddFoodModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        mealId={mealId}
        onMealIdChange={setMealId}
      />

      <AllMealsModal
        open={allOpen}
        onClose={() => setAllOpen(false)}
        kcal={kcalTargetToday}
        onAddToMeal={(id) => {
          setAllOpen(false)
          openAdd(id)
        }}
      />

      { }
      <WaterModal
        open={waterOpen}
        onClose={() => setWaterOpen(false)}
        goalMl={goals.waterMl}
        ml={waterMl}
      />

      { }
      <ActivityBreakdownModal
        open={activityOpen}
        onClose={() => setActivityOpen(false)}
        logs={exLogs[dayKeyOf()] || []}
        steps={extraSteps}
        burned={burned}
        burnGoal={goals.burnKcal}
      />

      { }
      <Modal
        visible={stepsOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setStepsOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          onLayout={kb.onLayout}
          className="flex-1"
          style={{ paddingBottom: sheetPad }}
        >
          <Pressable
            className="flex-1 items-center justify-center bg-black/60 px-8"
            onPress={() => setStepsOpen(false)}
          >
            <Pressable
              className="w-full rounded-3xl border border-bear-line bg-bear-pop p-5"
              onPress={() => {}}
              accessibilityLabel="Записать шаги вручную"
            >
              <View className="flex-row items-center justify-between">
                <Text className="font-bold text-[20px] text-bear-text">🚶 Записать шаги</Text>
                <Pressable
                  onPress={() => setStepsOpen(false)}
                  accessibilityLabel="Закрыть"
                  className="p-1"
                >
                  <X hitSlop={10} size={22} color={themeColors.sub} />
                </Pressable>
              </View>
              <Text className="mt-1 font-sans text-[15px] text-bear-sub">
                Добавим к сегодняшним шагам — {formatNum(extraSteps)} уже есть
              </Text>
              <View className="mt-3 flex-row items-center gap-2">
                <TextInput
                  value={stepsVal}
                  onChangeText={setStepsVal}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="Например, 4500"
                  placeholderTextColor={themeColors.dim}
                  accessibilityLabel="Количество шагов"
                  autoFocus
                  onSubmitEditing={saveSteps}
                  className="min-w-0 flex-1 rounded-2xl border border-bear-line bg-bear-overlay py-2.5 text-center text-[19px] text-bear-text"
                />
                <Text className="shrink-0 font-sans text-[19px] text-bear-sub">шагов</Text>
              </View>
              <Pressable
                onPress={saveSteps}
                accessibilityRole="button"
                accessibilityLabel="Сохранить шаги"
                className="mt-4 rounded-2xl py-3 active:opacity-80"
                style={{ backgroundColor: themeColors.accent }}
              >
                <Text className="text-center font-bold text-[19px]" style={{ color: themeColors.accentOn }}>
                  Записать
                </Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      { }
      <Modal
        visible={Boolean(goalEdit)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setGoalEdit(null)}
      >
        { }
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          onLayout={kb.onLayout}
          className="flex-1 items-center justify-center bg-black/60 px-8"
          style={{ paddingBottom: sheetPad }}
        >
          <View className="w-full rounded-3xl border border-bear-line bg-bear-pop p-5">
            <View className="flex-row items-center justify-between">
              <Text className="font-bold text-[20px] text-bear-text">
                {goalEdit?.title}
              </Text>
              <Pressable
                onPress={() => setGoalEdit(null)}
                accessibilityLabel="Закрыть"
                className="p-1"
              >
                <X hitSlop={10} size={22} color={themeColors.sub} />
              </Pressable>
            </View>
            <Text className="mt-1 font-sans text-[15px] text-bear-sub">
              {`Сейчас: ${formatNum(goals[goalEdit?.field || 'kcal'])} ${goalEdit?.unit || ''} в день`}
            </Text>
            <View className="mt-3 flex-row items-center gap-2">
              <TextInput
                value={goalVal}
                onChangeText={setGoalVal}
                keyboardType="number-pad"
                maxLength={5}
                placeholder={String(goals[goalEdit?.field || 'kcal'] || '')}
                placeholderTextColor={themeColors.dim}
                accessibilityLabel="Новое значение цели"
                autoFocus
                className="min-w-0 flex-1 rounded-2xl border border-bear-line bg-bear-overlay py-2.5 text-center text-[19px] text-bear-text"
              />
              <Text className="shrink-0 font-sans text-[19px] text-bear-sub">{goalEdit?.unit}</Text>
            </View>
            <Pressable
              onPress={saveGoal}
              accessibilityRole="button"
              accessibilityLabel="Сохранить цель"
              className="mt-4 rounded-2xl py-3 active:opacity-80"
              style={{ backgroundColor: themeColors.accent }}
            >
              <Text className="text-center font-bold text-[19px]" style={{ color: themeColors.accentOn }}>
                Сохранить
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  )
}