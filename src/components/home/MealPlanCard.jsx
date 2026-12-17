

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

const THUMB = 40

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

function mealTotals(meal, entries) {
  const mealEntries = entries[meal.id] || []
  const count = mealEntries.length
  const consumed = mealEntries.reduce((s, e) => s + e.kcal, 0)
  return { mealEntries, count, consumed }
}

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
          { }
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

function MealSection({ meal, target, totals, open, onToggle, onAdd, onEdit, onDelete, onRename }) {
  const themeColors = useThemeColors()
  const { mealEntries, count, consumed } = totals
  const pct = target > 0 ? Math.round((consumed / target) * 100) : 0
  const barPct = Math.min(100, Math.max(0, pct))
  const over = pct > 100

  return (
    <GradientTile radius={16}>
      { }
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
          { }
          <Image
            source={meal.image}
            resizeMode="cover"
            style={{ width: THUMB, height: THUMB, borderRadius: THUMB / 2 }}
          />
          { }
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

        { }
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

        { }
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

        { }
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

      { }
      <View
        className="mx-3 mb-2 h-1 overflow-hidden rounded-full"
        style={{ backgroundColor: themeColors.deep }}
      >
        <View
          className="h-1 rounded-full"
          style={{ width: `${barPct}%`, backgroundColor: over ? themeColors.warn : themeColors.accent }}
        />
      </View>

      { }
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

          { }
        </View>
      )}
    </GradientTile>
  )
}

export function MealPlanCard({ onAdd, onViewAll }) {
  const themeColors = useThemeColors()

  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  const entries = useFoodStore((s) => s.entries)
  const customMeals = useFoodStore((s) => s.customMeals)
  const addEntry = useFoodStore((s) => s.addEntry)
  const addCustomMeal = useFoodStore((s) => s.addCustomMeal)
  const kcalGoal = useGoalsStore((s) => s.goals.kcal)
  const { toast } = useToast()
  const [historyOpen, setHistoryOpen] = useState(false)
  const [edit, setEdit] = useState(null)

  const [menuOpen, setMenuOpen] = useState(false)

  const [quickOpen, setQuickOpen] = useState(false)
  const [qMealId, setQMealId] = useState('snack')
  const [qKcal, setQKcal] = useState('')
  const [qName, setQName] = useState('')
  const removeCustomMeal = useFoodStore((s) => s.removeCustomMeal)

  const [renameMeal, setRenameMeal] = useState(null)

  const [expanded, setExpanded] = useState({})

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

  const expandCopiedMeals = useCallback((mealIds) => {
    if (!Array.isArray(mealIds) || !mealIds.length) return
    setExpanded((s) => {
      const next = { ...s }
      mealIds.forEach((id) => { next[id] = true })
      return next
    })
  }, [])

  const targets = targetsFromKcal(kcalGoal)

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

      className="p-4"
    >
      <PlanHeader
        onViewAll={onViewAll}
        onHistory={() => setHistoryOpen(true)}
        onCopied={expandCopiedMeals}
      />

      { }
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

      { }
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
        { }
      </Pressable>

      {menuOpen && (
        <GradientTile
          radius={16}
          className="gap-1 p-1.5"
          style={{ marginTop: 8 }}
          accessibilityLabel="Способы добавления еды"
        >
          { }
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
          { }
          <MenuRow
            icon={<Plus size={17} color={themeColors.accentBright} />}
            tile={themeColors.accentFaint2}
            title="Добавить перекус"
            sub="Второй, третий перекус — своя секция с «+»"
            onPress={addSnack}
          />
        </GradientTile>
      )}

      { }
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
                  { }
                  <Zap size={16} color={themeColors.bg} />
                </View>
                <Text className="font-bold text-[20px] text-bear-text">Быстрая запись</Text>
              </View>
              <ModalClose onPress={() => setQuickOpen(false)} label="Закрыть быструю запись" />
            </View>
            <Text className="mt-3 font-sans text-[15px] font-semibold uppercase text-bear-sub">
              Куда записать?
            </Text>
            { }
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

      { }
      {renameMeal && (
        <RenameMealModal
          key={renameMeal.id}
          open
          meal={renameMeal}
          onClose={() => setRenameMeal(null)}
        />
      )}

      { }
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
