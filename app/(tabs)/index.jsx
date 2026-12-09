// Главный экран — порядок блоков по решению пользователя: 1) сводка
// «Съедено за сегодня» в самом верху и максимально компактная (отзыв
// Кати: «перемести в самый верх и сделай его компактным как можно
// больше — он очень огромный»; итоги — узкой карточкой посередине
// между кольцами, дубль «Съедено/Сожжено» убран), 2) план питания
// (приёмы пищи), 3) блок «Активность» (3 плитки: шаги, вода,
// активность). 4) блок «Тренировки» (каталог активностей + запись
// вручную) — сразу после плиток: сначала его убирали с главной, потом
// вернули по решению Кати. Отдельная вкладка «План» в нижней панели —
// про питание на неделю и покупки (components/planner); референсный
// модуль тренировок (каталог/плеер/прогресс) сохранён в
// features/workouts до старта отдельной страницы тренировок. Далее —
// рейтинг питания (клетчатка, сахар, нутриенты — за день и месяц).
// Блоки «Голодание» и «Ваши цели» удалены по запросу. Модалки: еда
// (хаб), все приёмы. Шапка экрана — с мягкой неоновой дымкой, как на
// вкладке «Тело» (единый стиль страниц). Показатели дня пишутся в
// историю — для отчётов.
// «Главная» — только сегодня (по запросу пользователя): карточки
// показателей открывают свои быстрые действия (тап «Шаги» — записать
// шаги вручную, тап «Вода» — изменить стаканы), история по дням
// теперь живёт во вкладке «Дневник»: тап по карточке-итогу в «Отчётах»
// открывает окно истории (MetricHistoryModal).
// История за вчера и старше — там, за сегодня — здесь.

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
  // Окна с полями (шаги вручную, цель по нутриенту): на Android окно Modal
  // само не ужмётся под клавиатуру — отступ считает useKeyboardGuard
  // (аудит клавиатуры Кати 09.12 — «проверь остальное тоже»)
  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  const { toast } = useToast()
  const scrollRef = useRef(null)
  const [addOpen, setAddOpen] = useState(false)
  const [allOpen, setAllOpen] = useState(false)
  const [waterOpen, setWaterOpen] = useState(false)
  // Тап по плитке «Активность» — окно «что посчитано»: тренировки + шаги
  const [activityOpen, setActivityOpen] = useState(false)
  const [mealId, setMealId] = useState('breakfast')
  // Ручной ввод шагов (тап по карточке «Шаги»)
  const [stepsOpen, setStepsOpen] = useState(false)
  const [stepsVal, setStepsVal] = useState('')
  // Долгий тап по карточкам «Вода»/«Активность» и тап по кольцам сводки —
  // быстрый редактор цели
  const [goalEdit, setGoalEdit] = useState(null) // {field, title, unit, min, max}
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
  const extraSteps = useActivityStore(selectTotalSteps) // датчик + ручные
  const addWater = useActivityStore((s) => s.addWater)
  const removeWaterLog = useActivityStore((s) => s.removeWaterLog)
  const addSteps = useActivityStore((s) => s.addSteps)
  const exLogs = useExerciseStore((s) => s.logs)
  const recordToday = useHistoryStore((s) => s.record)
  const historyDays = useHistoryStore((s) => s.days)
  // Стрик: сколько дней подряд ведётся дневник (чип с огоньком в сводке)
  const streak = useMemo(() => streakOf(historyDays), [historyDays])
  const goals = useGoalsStore((s) => s.goals)
  const setGoals = useGoalsStore((s) => s.setGoals)
  // Особые дни (менструация/командировка/праздник): норма СЕГОДНЯ =
  // база + прибавка дня. Раньше корректировка цикла никуда не
  // записывалась — теперь день имеет свою норму: остаток, кольца,
  // вечерняя подсказка и отчёты считают по ней (lib/data/dayContext)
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
  // Норма дня (база + прибавка особого дня) и сама метка — в сводку,
  // вечернюю подсказку и окно «Все приёмы»
  const kcalTargetToday = useMemo(
    () => kcalWithDayMark(goals.kcal, todayKeyStr, dayCtx, cycSnapshot),
    [goals.kcal, todayKeyStr, dayCtx, cycSnapshot]
  )
  const mark = useMemo(() => dayMarkOf(todayKeyStr, dayCtx, cycSnapshot), [todayKeyStr, dayCtx, cycSnapshot])

  const consumed = totalConsumed(entries)
  const day = dayBju(entries)
  // Вся активность за сегодня: тренировки + шаги (≈0.04 ккал/шаг)
  const burned = totalBurned(exLogs, dayKeyOf(), extraSteps)
  const mealCount = Object.values(entries).flat().length
  // Опыт: шаги + стаканы воды + приёмы пищи + тренировки (общая формула)
  const xp = xpForDay({ steps: extraSteps, waterMl, mealCount, burned })
  const waterPct = Math.min(
    100,
    Math.round((waterMl / Math.max(1, goals.waterMl)) * 100)
  )
  // Активность (минуты): ходьба (100 шагов ≈ 1 минута) + тренировки за сегодня.
  // Раньше учитывались только шаги, и пользователь с записанной тренировкой
  // видел «0 мин» — теперь минуты тренировок прибавляются (как в dashboard.js)
  const exMinToday = (exLogs[dayKeyOf()] || []).reduce(
    (s, e) => s + (Number(e.minutes) || 0),
    0
  )
  const minutes = Math.round(extraSteps / 100) + exMinToday
  const minutesPct = Math.min(
    100,
    Math.round((minutes / Math.max(1, goals.minutes)) * 100)
  )

  // Съеденное, вода и шаги за сегодня — в дневную историю (для отчётов)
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
      // Защита от случайного нажатия (отзыв Кати 28.11): вода
      // добавилась мимо — убираем одним тапом
      action: {
        label: 'Отменить',
        onPress: () => {
          removeWaterLog(id)
          toast({ title: '↩️ Отменено', description: `Минус ${formatNum(WATER_GLASS)} мл` })
        },
      },
    })
  }

  // Ручной ввод шагов с плитки «Шаги» (тап по карточке): пишем в ту же копилку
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

  // Окно «Добавить приём пищи» после онбординга больше НЕ открывается
  // само: после регистрации — сразу главная страница (отзыв Кати)

  // Уход с экрана закрывает модалки (иначе они висят над другими вкладками).
  // Каждый фокус Главной — мгновенный кик шагомера (отзыв Кати 23.11:
  // «пользователь открыл приложение — шаги обновились сами»): агент
  // стартует включённые источники и сразу опрашивает датчик/Health Connect,
  // без выкл/вкл тумблера в «Ещё»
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

  // Тап по уведомлению открывает нужное окно (напоминания о воде/еде).
  // Плюс холодный старт: приложение запустили тапом по уведомлению.
  useEffect(() => {
    const subWater = DeviceEventEmitter.addListener('nutribear/open-water', () =>
      setWaterOpen(true)
    )
    const subFood = DeviceEventEmitter.addListener('nutribear/open-food', (e) => {
      setMealId(e?.mealId || 'breakfast')
      setAddOpen(true)
    })
    // Библиотека может быть недоступна (lib/notifs.js) — тогда просто
    // слушаем события приложения, без тапов по уведомлениям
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

  // Скролл к произвольному блоку по нативному тегу (например, тап по
  // баллу рейтинга питания — к раскрытому разделу «Подробнее»)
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
      {/* Неоновая дымка в шапке — цветом активной темы (спокойнее,
          пятый круг Кати 25.11: «сделать чуть спокойнее» — пик 0.32/0.15
          вместо 0.5/0.24, свечение осталось, фон снова тёмный) */}
      <SoftGlow id="glowHomeTR" w={260} h={210} peak={0.32} color={themeColors.accent} style={{ top: -30, right: -60 }} />
      <SoftGlow id="glowHomeL" w={190} h={210} peak={0.15} color={themeColors.accentBright} style={{ top: 80, left: -56 }} />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, gap: 20, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Приветствие: мишка, время суток и дата. Строку статуса
            («осталось N ккал») убрали — дубль блока «Осталось» в сводке */}
        <Greeting />

        {/* Персональная подсказка по дневнику питания: «за 3 дня белка
            меньше нормы — вес стоит» и т.п.; закрывается крестиком до
            конца дня (отзыв Кати) */}
        <FoodInsight />

        {/* Съедено за сегодня — сводка В САМОМ ВЕРХУ главной (отзыв Кати):
            кольца «съедено» и «сожжено», узкая карточка «Итоги»
            посередине; тап по кольцам и карточке — правка соответствующей
            цели. История по дням — во вкладке «Дневник» (тап по
            карточке-итогу в «Отчётах») */}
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

        {/* Дневник питания под сводкой: секции приёмов с блюдами,
            счётчиком и рекомендованными ккал (правка/удаление — внутри).
            «Добавить рецепт» переехал на вкладку «План» (просьба Кати) */}
        <MealPlanCard
          onAdd={openAdd}
          onViewAll={() => setAllOpen(true)}
        />

        {/* Мягкий бейдж фазы цикла — только если трекер включён в «Ещё» */}
        <CycleBadge />

        {/* Блок «Активность» — ряд плиток за сегодня (шаги, вода,
            активность). Тап по плитке «Шаги» — записать шаги, тап по
            «Вода» — стаканы за день; долгий тап по плиткам — правка
            целей; история по дням — во вкладке «Дневник» */}
        {/* Рамка — градиент цвета темы (NeonCard): яркие темы с макета */}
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

        {/* Блок «Тренировки» — прежний с главной, сразу после плиток
            «шаги/вода/активность» (просьба Кати): каталог активностей
            (ходьба, бег, велосипед…), ручная запись (вид, время, ккал —
            пустые считаются по MET), неделя к норме ВОЗ, серия и динамика.
            Референсный каталог/плеер — в features/workouts, вкладка
            «План» теперь про меню и покупки */}
        <ExerciseSection />

        {/* Вечерняя подсказка: с 19:00 догоняем воду/калории, если отстаём */}
        <EveningNudge
          waterPct={waterPct}
          waterMl={waterMl}
          waterGoalMl={goals.waterMl}
          kcal={consumed}
          kcalGoal={kcalTargetToday}
          onAddWater={handleAddWater}
          onAddFood={() => openAdd('dinner')}
        />

        {/* Рейтинг питания: клетчатка, сахар, нутриенты — день/месяц */}
        <NutritionRating />
      </ScrollView>

      {/* Плавающий ИИ-чат, как в веб-версии */}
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

      {/* Вода: правка стаканов за день — тап по карточке «Вода» */}
      <WaterModal
        open={waterOpen}
        onClose={() => setWaterOpen(false)}
        goalMl={goals.waterMl}
        ml={waterMl}
      />

      {/* Активность: что именно посчитано (тренировки + шаги) — тап по
          плитке «Активность» (отзыв Кати от 10.11) */}
      <ActivityBreakdownModal
        open={activityOpen}
        onClose={() => setActivityOpen(false)}
        logs={exLogs[dayKeyOf()] || []}
        steps={extraSteps}
        burned={burned}
        burnGoal={goals.burnKcal}
      />

      {/* Ручной ввод шагов: та же копилка, что и «+»; открывается
          тапом по карточке «Шаги» */}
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

      {/* Быстрая правка цели с главной (долгий тап по карточке) */}
      <Modal
        visible={Boolean(goalEdit)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setGoalEdit(null)}
      >
        {/* Клавиатура не перекрывает поле и «Сохранить» (iOS); на Android —
            ручной отступ useKeyboardGuard */}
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