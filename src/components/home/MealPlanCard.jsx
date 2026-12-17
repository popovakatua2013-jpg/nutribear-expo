// Карточка «Приёмы пищи» — классический дневник прямо под шапкой (по
// просьбе Кати: внесённые блюда раньше были видны только в окне «Все
// приёмы пищи», теперь каждый приём — отдельная секция на главной,
// как в классических приложениях). В шапке секции видно: сколько блюд
// в категории и сколько из рекомендованных калорий съедено («340 /
// 454 ккал»), полоска заполнения приёма. По умолчанию ВСЕ секции
// свёрнуты — видно только шапку (отзыв Кати: раскрытые списки делали
// дневник громоздким), тап по заголовку разворачивает список блюд с
// правкой (карандаш) и удалением (корзина), «+» добавляет еду.
// Под секциями — ОДНА раскрывающаяся кнопка «Добавить еду» вместо трёх
// отдельных блоков (отзыв Кати: «Добавить блюдо / Добавить перекус /
// Только калории — переделаем в раскрывающий список»), и первым в
// списке — «Только калории». Пункт «Добавить блюдо» убран (отзыв Кати
// 15.11: «кнопку добавить блюдо удалить») — он дублировал круглые «+»
// в шапках секций: добавление блюд работает только через «+» приёма.
// Вместо него в список вернулась «+ Добавить перекус» (отзыв Кати
// 15.11: «была кнопка + добавить перекус — сейчас она переехала в
// «Все приёмы пищи», верни обратно»): создаёт свою секцию «Перекус 2»,
// «Перекус 3»… прямо на главной и раскрывает её.
// Рекомендованные ккал по приёмам считаются
// от дневной нормы (targetsFromKcal: пропорции 25/35/30/10) и видны
// парой «X / Y» в каждой секции. Свои перекусы («Перекус 2»,
// «Перекус 3»…) — ПОЛНОЦЕННЫЕ секции после «Перекус/Полдник», каждая
// со своими блюдами, «+» и корзиной. Управление (повтор дня,
// история, порции) — в шапке, «Все» открывает старое окно со сводкой
// БЖУ.
// ОФОРМЛЕНИЕ (правка Кати 25.11, шестой круг: «блок приёма пищи остался
// не редактирован»): сам блок давно NeonCard, но СЕКЦИИ приёмов внутри
// оставались плоскими (card2 + серая рамка line) и выпадали из общего
// языка «градиент + неоновая кайма» — как «Активность дня» до пятого
// круга. Теперь каждая секция — GradientTile (тонкая градиентная кайма
// accentBright→accent + градиентная поверхность акцент 10%→card→deep
// активной темы), строка блюда — с каймой темы, панель способов
// добавления — тоже GradientTile, полоска заполнения — на тёмной
// подложке темы.

import { useCallback, useRef, useState } from 'react'
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Check, ChevronDown, ChevronRight, ChevronUp, Pencil, Plus, Trash2, Zap } from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'
import { useSheetPad } from '@/lib/useSheetPad'
import { PlanHeader } from './PlanHeader'
import { HistoryModal } from './HistoryModal'
import { EditEntryModal } from '../food/EditEntryModal'
import { RenameMealModal } from '../food/RenameMealModal'
import { MealTabs } from '../food/MealTabs'
import { NeonCard } from '../ui/NeonCard'
import { GradientTile } from '../ui/GradientTile'
import { useFoodStore } from '@/store/useFoodStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { MEALS, customMealCard, getMeal } from '@/lib/data/meals'
import { dishesWord, formatNum, portionLabel } from '@/lib/format'
import { tapGuard } from '@/lib/tap-guard'
import { animateExpandCollapse } from '@/lib/anim'
import { targetsFromKcal } from '@/lib/data/goals'
import { confirmRemoveEntry } from '@/lib/confirm-remove'
import { useToast } from '../ui/Toast'
import { useThemeColors } from '@/lib/use-theme'


const MAX = 1.2
// диаметр круглого фото приёма; радиус = половина
const THUMB = 40

// Однострочный текст, который при нехватке ширины сжимается, а не режется
function Fit({ className, children, max = 1.15, min = 0.8 }) {
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={min}
      maxFontSizeMultiplier={max}
      className={className}
    >
      {children}
    </Text>
  )
}

// Итоги по приёму: только его собственные блюда — у каждого приёма,
// включая свои перекусы («Перекус 2, 3…»), теперь своя секция
function mealTotals(meal, entries) {
  const mealEntries = entries[meal.id] || []
  const count = mealEntries.length
  const consumed = mealEntries.reduce((s, e) => s + e.kcal, 0)
  return { mealEntries, count, consumed }
}

// Строка раскрывающегося списка способов добавления: цветная плитка
// с иконкой + название + серая подсказка. Тап — выбрать способ и свернуть
function MenuRow({ icon, tile, title, sub, onPress }) {
  const themeColors = useThemeColors()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub}`}
      className="flex-row items-center gap-2.5 rounded-xl bg-bear-card2 px-2.5 py-2.5 active:bg-bear-accentFaint"
    >
      <View
        className="h-9 w-9 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: tile }}
      >
        {icon}
      </View>
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={MAX}
          className="font-semibold text-[16px] text-bear-text"
        >
          {title}
        </Text>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={MAX}
          className="font-sans text-[13px] text-bear-sub2"
        >
          {sub}
        </Text>
      </View>
      <ChevronRight size={16} color={themeColors.dim} />
    </Pressable>
  )
}

// Строка блюда внутри раскрытой секции: название, граммовка,
// калории и время; комментарий (📝, отзыв Кати 20.11) — отдельной строкой;
// карандаш — правка веса (с настоящим mealId — у доп.
// перекусов он свой), корзина — удалить
function DishRow({ mealId, mealName, entry, onEdit }) {
  const themeColors = useThemeColors()
  const removeEntry = useFoodStore((s) => s.removeEntry)
  const { toast } = useToast()

  return (
    <View className="flex-row items-center gap-2 rounded-xl border border-bear-line bg-bear-card px-2.5 py-2">
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={MAX}
          className="font-medium text-[15.5px] text-bear-bright"
        >
          {entry.name}
        </Text>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={MAX}
          className="font-sans text-[13.5px] text-bear-sub2"
        >
          {/* штучные записи: «2 яйца · 110 г · 171 ккал» (штучный учёт) */}
          {`${portionLabel(entry) ? `${portionLabel(entry)} · ` : ''}${formatNum(entry.kcal)} ккал${
            entry.time ? ` · ${entry.time}` : ''
          }`}
        </Text>
        {entry.note ? (
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={MAX}
            className="font-sans text-[13px] text-bear-sub2"
          >
            {`📝 ${entry.note}`}
          </Text>
        ) : null}
      </View>
      <Pressable
        onPress={() => onEdit(entry, mealId)}
        accessibilityLabel={`Изменить вес «${entry.name}»`}
        accessibilityRole="button"
        className="shrink-0 rounded p-1"
      >
        <Pencil size={14} color={themeColors.dim} />
      </Pressable>
      <Pressable
        onPress={() => confirmRemoveEntry({ removeEntry, mealId, entry, mealName, toast })}
        accessibilityLabel={`Удалить «${entry.name}» из «${mealName}»`}
        accessibilityRole="button"
        className="shrink-0 rounded p-1"
      >
        <Trash2 size={14} color={themeColors.dim} />
      </Pressable>
    </View>
  )
}

// Секция одного приёма пищи: фото + название + счётчик блюд, справа —
// «съедено / рекомендовано ккал» и шеврон; тап по заголовку сворачивает
// и разворачивает список блюд, «+» добавляет без раскрытия
function MealSection({ meal, target, totals, open, onToggle, onAdd, onEdit, onDelete, onRename }) {
  const themeColors = useThemeColors()
  const { mealEntries, count, consumed } = totals
  const pct = target > 0 ? Math.round((consumed / target) * 100) : 0
  const barPct = Math.min(100, Math.max(0, pct))
  const over = pct > 100 // перебор нормы — полоска янтарная

  // Секция — GradientTile (шестой круг Кати: секции приёмов были
  // последними плоскими card2 с серой рамкой на «Главной»)
  return (
    <GradientTile radius={16}>
      {/* заголовок секции */}
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={
          open
            ? `Свернуть приём «${meal.name}», внесено ${count} ${dishesWord(count)}`
            : `Развернуть приём «${meal.name}», внесено ${count} ${dishesWord(count)} из ${formatNum(target)} килокалорий`
        }
        className="min-w-0 flex-row items-center gap-2.5 px-3 pb-1.5 pt-2.5 active:opacity-80"
      >
        <View className="relative shrink-0" style={{ width: THUMB, height: THUMB }}>
          {/* круглое фото: borderRadius на самой картинке — надёжнее
              всего на Android, ничего не вылезает за углы */}
          <Image
            source={meal.image}
            resizeMode="cover"
            style={{ width: THUMB, height: THUMB, borderRadius: THUMB / 2 }}
          />
          {/* галочка «внесено» — фиолетовый кружок на фото */}
          {count > 0 && (
            <View
              className="absolute items-center justify-center rounded-full bg-bear-accent"
              style={{ width: 17, height: 17, right: -2, bottom: -2, borderWidth: 2, borderColor: themeColors.deep }}
            >
              <Check size={13} color={themeColors.accentOn} strokeWidth={3.5} />
            </View>
          )}
        </View>

        <View className="min-w-0 flex-1">
          <Fit className="font-semibold text-[17.5px] leading-tight text-bear-text">
            {meal.short || meal.name}
          </Fit>
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={MAX}
            className="mt-0.5 font-sans text-[13px] text-bear-sub2"
          >
            {count > 0 ? `${count} ${dishesWord(count)}` : 'Добавьте блюдо'}
          </Text>
        </View>

        {/* съедено из рекомендованного — столбиком: числа + подпись */}
        <View className="shrink-0 items-end">
          <Fit
            max={1.1}
            className="font-semibold text-[15.5px] leading-tight text-bear-bright"
          >
            {`${formatNum(consumed)} / ${formatNum(target)}`}
          </Fit>
          <Text
            maxFontSizeMultiplier={1.1}
            className="font-sans text-[11px] leading-tight text-bear-dim"
          >
            ккал
          </Text>
        </View>

        {/* карандаш + корзина — только у своего перекуса: переименование
            («Полдник» вместо «Перекус 2», просьба Кати 08.12) и удаление
            секции целиком (вложенный Pressable перехватывает тап до
            сворачивания) */}
        {(onRename || onDelete) && (
          <View className="flex-row items-center gap-0.5">
            {onRename && (
              <Pressable
                onPress={onRename}
                accessibilityRole="button"
                accessibilityLabel={`Переименовать перекус «${meal.name}»`}
                hitSlop={4}
                className="rounded p-1 active:opacity-60"
              >
                <Pencil size={14} color={themeColors.link} />
              </Pressable>
            )}
            {onDelete && (
              <Pressable
                onPress={onDelete}
                accessibilityRole="button"
                accessibilityLabel={`Удалить перекус «${meal.name}»`}
                hitSlop={4}
                className="rounded p-1 active:opacity-60"
              >
                <Trash2 size={14} color={themeColors.bad} />
              </Pressable>
            )}
          </View>
        )}

        {open ? (
          <ChevronUp size={15} color={themeColors.sub2} />
        ) : (
          <ChevronDown size={15} color={themeColors.sub2} />
        )}

        {/* быстрое добавление без раскрытия секции */}
        <Pressable
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel={`Добавить блюдо в «${meal.name}»`}
          hitSlop={4}
          className="h-8 w-8 shrink-0 items-center justify-center rounded-full bg-bear-card2 active:opacity-70"
        >
          <Plus size={15} color={themeColors.link} />
        </Pressable>
      </Pressable>

      {/* полоска заполнения приёма: доля от рекомендованных ккал;
          дорожка — тёмная поверхность темы (была card2 в цвет фона —
          на градиентной плите потерялась); перебор нормы — «предупреждение»
          темы (был жёсткий янтарный #F59E0B — «всё по темам») */}
      <View
        className="mx-3 mb-2 h-1 overflow-hidden rounded-full"
        style={{ backgroundColor: themeColors.deep }}
      >
        <View
          className="h-1 rounded-full"
          style={{ width: `${barPct}%`, backgroundColor: over ? themeColors.warn : themeColors.accent }}
        />
      </View>

      {/* блюда — только у раскрытой секции */}
      {open && (
        <View className="gap-1 px-2.5 pb-2.5">
          {mealEntries.map((entry) => (
            <DishRow
              key={entry.id}
              mealId={meal.id}
              mealName={meal.name}
              entry={entry}
              onEdit={onEdit}
            />
          ))}

          {!count && (
            <Text className="px-1 py-1 font-sans text-[14px] text-bear-dim">
              Пока ничего не добавлено
            </Text>
          )}

          {/* Кнопка «Добавить блюдо» внизу секции убрана — дубль круглого
              «+» справа в шапке секции (просьба Кати): добавляем только
              через «+» */}
        </View>
      )}
    </GradientTile>
  )
}

export function MealPlanCard({ onAdd, onViewAll }) {
  const themeColors = useThemeColors()
  // Окно «Быстрая запись» с полем калорий: на Android окно Modal само не
  // ужмётся под клавиатуру — отступ считает useKeyboardGuard
  // (аудит клавиатуры Кати 09.12 — «проверь остальное тоже»)
  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  const entries = useFoodStore((s) => s.entries)
  const customMeals = useFoodStore((s) => s.customMeals)
  const addEntry = useFoodStore((s) => s.addEntry)
  const addCustomMeal = useFoodStore((s) => s.addCustomMeal)
  const kcalGoal = useGoalsStore((s) => s.goals.kcal)
  const { toast } = useToast()
  const [historyOpen, setHistoryOpen] = useState(false)
  const [edit, setEdit] = useState(null) // {mealId, entry, mealName}
  // Раскрывающийся список способов добавления — вместо трёх отдельных
  // блоков под секциями (отзыв Кати); сворачивается после выбора пункта
  const [menuOpen, setMenuOpen] = useState(false)
  // Быстрая запись «Только калории»: выбор приёма,
  // калории (10…3000) и необязательное название
  const [quickOpen, setQuickOpen] = useState(false)
  const [qMealId, setQMealId] = useState('snack')
  const [qKcal, setQKcal] = useState('')
  const [qName, setQName] = useState('')
  const removeCustomMeal = useFoodStore((s) => s.removeCustomMeal)
  // Секция в переименовании («свои» названия приёмов — «Полдник» вместо
  // «Перекус 2», просьба Кати 08.12); окно монтируется только открытым
  const [renameMeal, setRenameMeal] = useState(null)
  // Ручное сворачивание: по умолчанию все секции свёрнуты — видно только
  // шапку (отзыв Кати); тап запоминает выбор пользователя
  const [expanded, setExpanded] = useState({})

  // «+ Добавить перекус» — вернулась на главную (отзыв Кати 15.11:
  // «сейчас она переехала в “Все приёмы пищи”, верни обратно»): создаёт
  // свою секцию «Перекус 2», «Перекус 3»… и сразу раскрывает её, как
  // раньше делало окно «Все приёмы пищи»
  function addSnack() {
    setMenuOpen(false)
    const meal = addCustomMeal()
    animateExpandCollapse()
    setExpanded((s) => ({ ...s, [meal.id]: true }))
    toast({
      title: `🥨 ${meal.name} создан`,
      description: 'Добавляйте блюда в свою секцию — тап по «+»',
    })
  }

  // После «Повторить день» раскрываем приёмы, куда пришла еда, —
  // иначе результат копирования спрятан в свёрнутых секциях и кажется,
  // что кнопка не сработала (отзыв Кати)
  const expandCopiedMeals = useCallback((mealIds) => {
    if (!Array.isArray(mealIds) || !mealIds.length) return
    setExpanded((s) => {
      const next = { ...s }
      mealIds.forEach((id) => { next[id] = true })
      return next
    })
  }, [])

  // Рекомендованные ккал по приёмам от дневной нормы
  const targets = targetsFromKcal(kcalGoal)

  // Удалить свой перекус: подтверждение — записи уйдут из дневника,
  // журнал приёмов сохранится
  function confirmRemove(meal) {
    Alert.alert(
      `Удалить «${meal.name}»?`,
      'Записи этого перекуса уйдут из приёмов пищи за сегодня — журнал сохранится.',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: () => {
            removeCustomMeal(meal.id)
            toast({ title: '🗑 Перекус удалён', description: `«${meal.name}» больше не в списке приёмов` })
          },
        },
      ]
    )
  }

  function isOpen(meal) {
    return Boolean(expanded[meal.id])
  }

  function toggle(meal) {
    animateExpandCollapse()
    setExpanded((s) => ({ ...s, [meal.id]: !isOpen(meal) }))
  }

  // Быстрая запись: только калории в выбранный пилюлей приём. Пишем
  // за сегодня — окно открывается с главной, дневник «сегодня».
  // Защита от двойного тапа — иначе успевали записаться дубли
  // (урок из отзывов конкурента). Валидация — ДО защиты: неудачная
  // попытка не должна съедать следующую
  const quickOnce = useRef(tapGuard()).current
  function submitQuick() {
    const kcal = Math.round(Number(String(qKcal).replace(',', '.')) || 0)
    if (kcal < 10 || kcal > 3000) {
      toast({ title: '⚡ Укажите калории', description: 'От 10 до 3000 ккал, например 250' })
      return
    }
    quickOnce(() => {
      const name = qName.trim().slice(0, 40) || 'Быстрая запись'
      const mealName = getMeal(qMealId, customMeals).name
      addEntry(qMealId, {
        food: { id: 'quick', name, emoji: '⚡', kcal, p: 0, f: 0, c: 0, fib: 0, sug: 0 },
        grams: 0,
        kcal,
        desc: '',
      })
      toast({ title: `⚡ ${kcal} ккал — в «${mealName}»`, description: name })
      setQuickOpen(false)
      setQKcal('')
      setQName('')
    })
  }

  return (
    <NeonCard
      accessibilityLabel="Приёмы пищи на сегодня"
      // Рамка — градиент цвета темы (NeonCard): яркие темы с макета
      className="p-4"
    >
      <PlanHeader
        onViewAll={onViewAll}
        onHistory={() => setHistoryOpen(true)}
        onCopied={expandCopiedMeals}
      />

      {/* секции приёмов, одна под другой; после «Перекус/Полдник» —
          свои перекусы («Перекус 2», «Перекус 3»…) отдельными секциями:
          у каждой свои блюда и «+», корзина в шапке удаляет секцию.
          Новые свои перекусы создаются в окне «Все приёмы пищи» —
          на главной их больше не создаём (отзыв Кати) */}
      <View className="gap-2">
        {[...MEALS, ...customMeals.map(customMealCard)].map((meal) => (
          <MealSection
            key={meal.id}
            meal={meal}
            target={targets[meal.id] ?? targets.snack}
            totals={mealTotals(meal, entries)}
            open={isOpen(meal)}
            onToggle={() => toggle(meal)}
            onAdd={() => onAdd(meal.id)}
            onEdit={(entry, mealId) =>
              setEdit({ mealId: mealId || meal.id, entry, mealName: meal.name })
            }
            onDelete={meal.id.startsWith('custom-') ? () => confirmRemove(meal) : undefined}
            onRename={meal.id.startsWith('custom-') ? () => setRenameMeal(meal) : undefined}
          />
        ))}
      </View>

      {/* Раскрывающийся список способов добавления — вместо трёх отдельных
          блоков «Добавить блюдо / Добавить перекус / Только калории»
          (отзыв Кати). Первым в списке — «Только калории», вторым —
          «Добавить перекус»; пункт «Добавить блюдо» убран по просьбе
          Кати 15.11 — он дублировал «+» в шапках секций */}
      <Pressable
        onPress={() => setMenuOpen((s) => !s)}
        accessibilityRole="button"
        accessibilityState={{ expanded: menuOpen }}
        accessibilityLabel={menuOpen ? 'Свернуть способы добавления еды' : 'Добавить еду — раскрыть способы'}
        className="mt-2 h-[42px] flex-row items-center justify-center gap-1.5 rounded-2xl active:opacity-80"
        style={{ backgroundColor: themeColors.accent }}
      >
        <Plus size={17} color={themeColors.accentOn} />
        <Text maxFontSizeMultiplier={MAX} className="font-bold text-[16px]" style={{ color: themeColors.accentOn }}>
          Добавить еду
        </Text>
        {/* Шеврон справа убран (отзыв Кати 15.11: «слева + справа галочка —
            оставить что-то одно») — на кнопке только «+», список раскрывается
            тапом по всей кнопке */}
      </Pressable>

      {menuOpen && (
        <GradientTile
          radius={16}
          className="gap-1 p-1.5"
          style={{ marginTop: 8 }}
          accessibilityLabel="Способы добавления еды"
        >
          {/* 1. Только калории — первым (отзыв Кати): перекус в один тап,
              когда некогда искать блюдо */}
          <MenuRow
            icon={<Zap size={17} color={themeColors.warn} />}
            tile={themeColors.accentFaint2}
            title="Только калории"
            sub="Быстрая запись, без поиска блюд"
            onPress={() => {
              setMenuOpen(false)
              setQuickOpen(true)
            }}
          />
          {/* 2. Добавить перекус — вернуть на главную (отзыв Кати 15.11:
              «сейчас она переехала в “Все приёмы пищи”, верни обратно»):
              свой перекус создаётся прямо из списка под секциями */}
          <MenuRow
            icon={<Plus size={17} color={themeColors.accentBright} />}
            tile={themeColors.accentFaint2}
            title="Добавить перекус"
            sub="Второй, третий перекус — своя секция с «+»"
            onPress={addSnack}
          />
        </GradientTile>
      )}

      {/* окно быстрой записи: пилюли приёмов + калории + название */}
      <Modal
        visible={quickOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setQuickOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          onLayout={kb.onLayout}
          className="flex-1 items-center justify-center bg-black/60 px-8"
          style={{ paddingBottom: sheetPad }}
        >
          <View className="w-full rounded-3xl border border-bear-line bg-bear-pop p-5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View
                  className="h-9 w-9 items-center justify-center rounded-lg"
                  style={{ backgroundColor: themeColors.warn }}
                >
                  {/* иконка цветом фона темы: на ярком warn тёмных тем — тёмная,
                      на тёмном янтаре «Кремовой» — светлая (читается везде) */}
                  <Zap size={16} color={themeColors.bg} />
                </View>
                <Text className="font-bold text-[20px] text-bear-text">Быстрая запись</Text>
              </View>
              <ModalClose onPress={() => setQuickOpen(false)} label="Закрыть быструю запись" />
            </View>
            <Text className="mt-3 font-sans text-[15px] font-semibold uppercase text-bear-sub">
              Куда записать?
            </Text>
            {/* Только базовые приёмы (отзыв Кати: «Перекус 2/3/4 туда
                не добавлять» — в свои перекусы записывают через «+» их
                секции) */}
            <MealTabs meals={MEALS} mealId={qMealId} onChange={setQMealId} />

            <Text className="mt-3 font-sans text-[15px] font-semibold uppercase text-bear-sub">
              Калории
            </Text>
            <View className="mt-1.5 flex-row items-center gap-2">
              <TextInput
                value={qKcal}
                onChangeText={setQKcal}
                keyboardType="number-pad"
                maxLength={4}
                placeholder="250"
                placeholderTextColor={themeColors.dim}
                accessibilityLabel="Калории за порцию"
                autoFocus
                maxFontSizeMultiplier={1.3}
                className="min-w-0 flex-1 rounded-2xl border border-bear-line bg-bear-card2 py-2.5 text-center text-[19px] text-bear-text"
              />
              <Text maxFontSizeMultiplier={1.3} className="shrink-0 font-sans text-[19px] text-bear-sub">
                ккал
              </Text>
            </View>

            <Text className="mt-3 font-sans text-[15px] font-semibold uppercase text-bear-sub">
              Название (необязательно)
            </Text>
            <TextInput
              value={qName}
              onChangeText={setQName}
              maxLength={40}
              placeholder="Перекус в офисе"
              placeholderTextColor={themeColors.dim}
              accessibilityLabel="Название быстрой записи"
              maxFontSizeMultiplier={1.3}
              className="mt-1.5 rounded-2xl border border-bear-line bg-bear-card2 px-4 py-2.5 text-[19px] text-bear-text"
            />

            <Pressable
              onPress={submitQuick}
              accessibilityRole="button"
              accessibilityLabel="Добавить быструю запись"
              className="mt-4 rounded-2xl py-3 active:opacity-80"
              style={{ backgroundColor: themeColors.accent }}
            >
              <Text maxFontSizeMultiplier={1.25} className="text-center font-bold text-[19px]" style={{ color: themeColors.accentOn }}>
                {`Добавить в «${getMeal(qMealId, customMeals).name}»`}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <HistoryModal visible={historyOpen} onClose={() => setHistoryOpen(false)} />

      {/* Переименование своего перекуса («Полдник» вместо «Перекус 2») —
          то же окно, что в «Все приёмы пищи» */}
      {renameMeal && (
        <RenameMealModal
          key={renameMeal.id}
          open
          meal={renameMeal}
          onClose={() => setRenameMeal(null)}
        />
      )}

      {/* Редактирование граммовки записи прямо с главной */}
      {edit && (
        <EditEntryModal
          key={edit.entry.id}
          open={Boolean(edit)}
          onClose={() => setEdit(null)}
          mealId={edit.mealId}
          entry={edit.entry}
          mealName={edit.mealName}
        />
      )}
    </NeonCard>
  )
}
