// Модалка «Все приёмы пищи»: общий обзор дневника за сегодня,
// редактирование граммовки, удаление и добавление блюд.
// Свои перекусы («Перекус 2», «Перекус 3»…) — отдельные секции после
// «Перекус/Полдник», как на главной (отзыв Кати: «все перекусы
// сохраняются в один» — больше не смешиваются); внизу — кнопка
// «+ Добавить перекус». Автосворачивание: при открытии все приёмы
// свёрнуты и показывают только количество внесённого в дневник
// («2 блюда · 420 ккал»); тап по заголовку разворачивает/сворачивает
// секцию обратно.

import { useEffect, useState } from 'react'
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { MEALS, customMealCard } from '@/lib/data/meals'
import { dishesWord, formatNum, portionLabel } from '@/lib/format'
import { animateExpandCollapse } from '@/lib/anim'
import { dayBju, totalConsumed } from '@/lib/data/diary'
import { bjuLine } from '@/lib/data/bju'
import { useFoodStore } from '@/store/useFoodStore'
import { targetsFromKcal } from '@/lib/data/goals'
import { useToast } from '@/components/ui/Toast'
import { EditEntryModal } from '../food/EditEntryModal'
import { RenameMealModal } from '../food/RenameMealModal'
import { confirmRemoveEntry } from '@/lib/confirm-remove'
import { useThemeColors } from '@/lib/use-theme'
import { useSheetPad } from '@/lib/useSheetPad'


function EntryRow({ mealId, mealName, entry, onEdit }) {
  const themeColors = useThemeColors()
  const removeEntry = useFoodStore((s) => s.removeEntry)
  const { toast } = useToast()

  return (
    <View className="flex-row items-center gap-2 rounded-xl bg-bear-card px-3 py-2">
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="font-medium text-[16.5px] text-bear-bright">
          {entry.name}
        </Text>
        <Text className="font-sans text-[15px] text-bear-sub2">
          {/* штучные записи: «2 яйца · 110 г» (штучный учёт) */}
          {`${portionLabel(entry) ? `${portionLabel(entry)} · ` : ''}${formatNum(entry.kcal)} · ${bjuLine(entry)}${
            entry.time ? ` · ${entry.time}` : ''
          }`}
        </Text>
        {entry.note ? (
          <Text numberOfLines={1} className="font-sans text-[14px] text-bear-sub2">
            {`📝 ${entry.note}`}
          </Text>
        ) : null}
      </View>
      <Pressable
        onPress={() => onEdit(entry)}
        accessibilityLabel={`Изменить вес «${entry.name}»`}
        accessibilityRole="button"
        className="shrink-0 rounded p-1"
      >
        <Pencil size={15} color={themeColors.dim} />
      </Pressable>
      <Pressable
        onPress={() => confirmRemoveEntry({ removeEntry, mealId, entry, mealName, toast })}
        accessibilityLabel={`Удалить «${entry.name}» из «${mealName}»`}
        accessibilityRole="button"
        className="shrink-0 rounded p-1"
      >
        <Trash2 size={15} color={themeColors.dim} />
      </Pressable>
    </View>
  )
}

export function AllMealsModal({ open, onClose, kcal, onAddToMeal }) {
  const themeColors = useThemeColors()
  const insets = useSafeAreaInsets()
  // Отступ от полосы навигации — нижние кнопки шторки не под системными
  const sheetPad = useSheetPad()
  const entries = useFoodStore((s) => s.entries)
  const customMeals = useFoodStore((s) => s.customMeals)
  const addCustomMeal = useFoodStore((s) => s.addCustomMeal)
  const removeCustomMeal = useFoodStore((s) => s.removeCustomMeal)
  const { toast } = useToast()
  const [edit, setEdit] = useState(null) // {mealId, entry, mealName}
  // Секция в переименовании («свои» названия приёмов — просьба Кати
  // 08.12: «Полдник» вместо «Перекус 2»); окно монтируется только открытым
  const [renaming, setRenaming] = useState(null)
  // Автосворачивание: id развёрнутых секций, остальные свёрнуты.
  // При каждом открытии модалки — свежий свёрнутый вид
  const [expanded, setExpanded] = useState({})

  useEffect(() => {
    if (open) setExpanded({})
  }, [open])

  const toggle = (id) => {
    animateExpandCollapse()
    setExpanded((s) => ({ ...s, [id]: !s[id] }))
  }

  function close() {
    setEdit(null)
    onClose()
  }

  // Корзина у своего перекуса: подтверждение — записи этого перекуса
  // уходят из дневника, журнал приёмов остаётся
  function handleRemoveCustom(meal) {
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

  const targets = targetsFromKcal(kcal)
  const dailyTarget = kcal
  const dayTotal = totalConsumed(entries)
  const day = dayBju(entries)
  // Свои перекусы — отдельные секции после встроенных приёмов
  const meals = [...MEALS, ...customMeals.map(customMealCard)]

  // Кнопка «+ Добавить перекус» в конце списка: создаёт «Перекус 2»,
  // «Перекус 3»… отдельной секцией и раскрывает её
  function addSnack() {
    const meal = addCustomMeal()
    animateExpandCollapse()
    setExpanded((s) => ({ ...s, [meal.id]: true }))
    toast({
      title: `🥨 ${meal.name} создан`,
      description: 'Добавляйте блюда в свою секцию — тап по «+»',
    })
  }

  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      {/* Тап по затемнению закрывает окно, тап по самой шторке — нет */}
      <Pressable
        className="flex-1 justify-end bg-black/60 px-3"
        style={{ paddingBottom: sheetPad }}
        onPress={close}
        accessibilityLabel="Закрыть окно"
      >
        <Pressable
          onPress={() => {}}
          className="h-[85%] overflow-hidden rounded-3xl border border-bear-line bg-bear-pop"
          // Шторка не уходит под «штору» телефона: зазор сверху — высота
          // статус-бара (notch не накрывает шапку, отзыв Кати 28.11)
          style={{ marginTop: insets.top }}
        >
          {/* Заголовок */}
          <View className="flex-row items-start justify-between border-b border-bear-line px-5 pb-3 pt-4">
            <View className="min-w-0 flex-1 pr-2">
              <Text className="font-bold text-[20px] text-bear-text">
                Все приёмы пищи
              </Text>
              <Text className="mt-0.5 font-sans text-[15px] text-bear-sub">
                {`За сегодня: ${formatNum(dayTotal)} / ${formatNum(dailyTarget)} ккал${
                  dayTotal > 0 ? ` · ${bjuLine(day)}` : ''
                }`}
              </Text>
            </View>
            <ModalClose onPress={close} />
          </View>

          {/* Секции приёмов + кнопка нового перекуса в конце */}
          <ScrollView
            contentContainerStyle={{ padding: 20, gap: 16 }}
            showsVerticalScrollIndicator={false}
          >
            {meals.map((meal) => {
              const mealEntries = entries[meal.id] || []
              const consumed = mealEntries.reduce((s, e) => s + e.kcal, 0)
              const target = targets[meal.id] ?? targets.snack
              const openNow = Boolean(expanded[meal.id])
              const totalDishes = mealEntries.length
              const isCustom = meal.id.startsWith('custom-')

              return (
                <View
                  key={meal.id}
                  accessibilityLabel={`Приём пищи ${meal.name}`}
                  className="rounded-2xl border border-bear-line bg-bear-overlay p-3"
                >
                  {/* Заголовок: тап сворачивает/разворачивает секцию */}
                  <View className="flex-row items-center justify-between gap-2">
                    <Pressable
                      onPress={() => toggle(meal.id)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        openNow
                          ? `Свернуть приём «${meal.name}»`
                          : `Развернуть приём «${meal.name}», внесено ${totalDishes} ${dishesWord(totalDishes)}`
                      }
                      className="min-w-0 flex-1 flex-row items-center gap-1.5 active:opacity-70"
                    >
                      <Text className="min-w-0 flex-1 font-bold text-[17.5px] text-bear-text">
                        {meal.name}
                      </Text>
                      {openNow ? (
                        <ChevronUp size={16} color={themeColors.sub2} />
                      ) : (
                        <ChevronDown size={16} color={themeColors.sub2} />
                      )}
                    </Pressable>

                    {/* Свёрнуто — только количество внесённого в дневник;
                        развёрнуто — привычная строка с ориентиром по цели */}
                    <Text className="shrink-0 font-sans text-[15px] text-bear-sub">
                      {openNow
                        ? `${formatNum(consumed)} / ${formatNum(target)} ккал`
                        : totalDishes > 0
                          ? `${totalDishes} ${dishesWord(totalDishes)} · ${formatNum(consumed)} ккал`
                          : 'Пока пусто'}
                    </Text>

                    {isCustom && (
                      <>
                        {/* Карандаш — переименовать свой приём («Полдник»
                            вместо «Перекус 2», просьба Кати 08.12) */}
                        <Pressable
                          onPress={() => setRenaming(meal)}
                          accessibilityLabel={`Переименовать «${meal.name}»`}
                          accessibilityRole="button"
                          className="rounded p-1 active:opacity-60"
                        >
                          <Pencil size={16} color={themeColors.link} />
                        </Pressable>
                        <Pressable
                          onPress={() => handleRemoveCustom(meal)}
                          accessibilityLabel={`Удалить «${meal.name}»`}
                          accessibilityRole="button"
                          className="rounded p-1 active:opacity-60"
                        >
                          <Trash2 size={16} color={themeColors.bad} />
                        </Pressable>
                      </>
                    )}
                    {/* Быстрое добавление прямо из свёрнутой секции */}
                    {!openNow && (
                      <Pressable
                        onPress={() => onAddToMeal(meal.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Добавить блюдо в «${meal.name}»`}
                        className="h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bear-card2 active:opacity-70"
                      >
                        <Plus size={16} color={themeColors.link} />
                      </Pressable>
                    )}
                  </View>

                  {/* Содержимое — только у развёрнутой секции */}
                  {openNow && (
                    <>
                      <View className="mt-2 gap-1">
                        {mealEntries.map((entry) => (
                          <EntryRow
                            key={entry.id}
                            mealId={meal.id}
                            mealName={meal.name}
                            entry={entry}
                            onEdit={(e) => setEdit({ mealId: meal.id, entry: e, mealName: meal.name })}
                          />
                        ))}
                      </View>

                      {!mealEntries.length && (
                        <Text className="mt-2 font-sans text-[15px] text-bear-dim">
                          Пока ничего не добавлено
                        </Text>
                      )}

                      <Pressable
                        onPress={() => onAddToMeal(meal.id)}
                        accessibilityRole="button"
                        className="mt-2.5 flex-row items-center justify-center gap-1.5 rounded-xl border border-bear-accentBorder bg-bear-accentFaint py-2 active:bg-bear-accentFaint2"
                      >
                        <Plus size={16} color={themeColors.link} />
                        <Text className="font-semibold text-[16px] text-bear-link">
                          Добавить блюдо
                        </Text>
                      </Pressable>
                    </>
                  )}
                </View>
              )
            })}

            {/* Новый свой перекус — в конце списка: отдельная секция
                «Перекус 2», «Перекус 3»… со своими блюдами */}
            <Pressable
              onPress={addSnack}
              accessibilityRole="button"
              accessibilityLabel="Добавить свой перекус — ещё одну секцию дневника"
              className="flex-row items-center justify-center gap-1.5 rounded-2xl border border-dashed border-bear-line py-2.5 active:border-bear-accentStrong"
            >
              <Plus size={16} color={themeColors.sub} />
              <Text className="font-semibold text-[15px] text-bear-sub">
                Добавить перекус
              </Text>
            </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>

      {/* Редактирование граммовки записи */}
      {open && edit && (
        <EditEntryModal
          key={edit.entry.id}
          open={Boolean(edit)}
          onClose={() => setEdit(null)}
          mealId={edit.mealId}
          entry={edit.entry}
          mealName={edit.mealName}
        />
      )}

      {/* Переименование своего перекуса («Полдник» вместо «Перекус 2») */}
      {open && renaming && (
        <RenameMealModal
          key={renaming.id}
          open
          meal={renaming}
          onClose={() => setRenaming(null)}
        />
      )}
    </Modal>
  )
}
