

import { useMemo, useRef, useState } from 'react'
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { Download, History, Plus, Search, X } from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { useFoodStore } from '@/store/useFoodStore'
import { useProStore } from '@/store/useProStore'
import { useToast } from '@/components/ui/Toast'
import { MEALS } from '@/lib/data/meals'
import { readdRow } from '@/lib/data/readd'
import { tapGuard } from '@/lib/tap-guard'
import { formatNum, portionLabel } from '@/lib/format'
import { buildCsv, shareCsv } from '@/lib/data/diary-export'
import {
  historyCutoffKey,
  filterHistoryByCutoff,
} from '@/lib/data/history-access'
import { FREE_LIMITS } from '@/lib/entitlements'
import { useThemeColors } from '@/lib/use-theme'
import { useSheetPad } from '@/lib/useSheetPad'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'

const DAY_MS = 86400000

const MEAL_FILTERS = [{ id: 'all', label: 'Все' }]

const dayKey = (date) => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

function dayTitle(key) {
  if (key === dayKey(Date.now())) return 'Сегодня'
  if (key === dayKey(Date.now() - DAY_MS)) return 'Вчера'
  const [y, m, d] = key.split('-')
  return `${d}.${m}.${y}`
}

function resolveMealName(id, customMeals) {
  return (
    MEALS.find((m) => m.id === id)?.name ||
    customMeals.find((m) => m.id === id)?.name ||
    'Приём пищи'
  )
}

export function HistoryModal({ visible, onClose }) {
  const themeColors = useThemeColors()
  const history = useFoodStore((s) => s.history)
  const customMeals = useFoodStore((s) => s.customMeals)
  const addEntry = useFoodStore((s) => s.addEntry)

  const pro = useProStore((s) => s.pro)
  const { toast } = useToast()

  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  const [reAddId, setReAddId] = useState(null)
  const [query, setQuery] = useState('')
  const [mealFilter, setMealFilter] = useState('all')

  const reAddOnce = useRef(tapGuard()).current

  function reAdd(row, meal) {
    reAddOnce(() => {
      readdRow(addEntry, meal.id, row)
      toast({
        title: `${row.name} — в «${meal.name}»`,
        description: `${portionLabel(row) ? `${portionLabel(row)} · ` : ''}≈${formatNum(row.kcal)} ккал`,
      })
      setReAddId(null)
    })
  }

  const cutoff = visible ? historyCutoffKey(new Date(), pro) : null

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const map = new Map()
    for (const row of filterHistoryByCutoff(history, cutoff)) {
      if (q && !String(row.name || '').toLowerCase().includes(q)) continue
      if (mealFilter === 'custom') {

        if (MEALS.some((m) => m.id === row.mealId)) continue
      } else if (mealFilter !== 'all' && row.mealId !== mealFilter) continue
      if (!map.has(row.day)) map.set(row.day, [])
      map
        .get(row.day)
        .push({ ...row, mealName: resolveMealName(row.mealId, customMeals) })
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1))
  }, [history, customMeals, query, mealFilter, cutoff])

  const foundCount = useMemo(() => groups.reduce((n, [, rows]) => n + rows.length, 0), [groups])

  async function exportCsv() {

    if (!pro) {
      toast({
        title: '👑 Экспорт дневника — в Premium',
        description: 'CSV-файл дневника и отчёты периодом — часть Premium',
      })
      return
    }
    if (!history.length) {
      toast({ title: 'Дневник пуст', description: 'Экспортировать нечего 🤷' })
      return
    }
    try {
      const csv = buildCsv(history, (id) => resolveMealName(id, customMeals))
      await shareCsv('nutribear-diary.csv', csv)
      toast({
        title: '📁 Дневник подготовлен',
        description: 'Выберите «Сохранить в файл» в меню',
      })
    } catch {
      toast({ title: 'Не удалось поделиться', description: 'Попробуйте ещё раз' })
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      { }
      <View
        className="flex-1 justify-end bg-black/60 px-3"
        style={{ paddingBottom: sheetPad }}
        onLayout={kb.onLayout}
      >
        <View className="h-[85%] overflow-hidden rounded-3xl border border-bear-line bg-bear-pop">
          { }
          <View className="flex-row items-start justify-between border-b border-bear-line px-5 pb-3 pt-4">
            <View className="min-w-0 flex-1 pr-2">
              <View className="flex-row items-center gap-2">
                <History size={19} color={themeColors.link} />
                <Text className="font-bold text-[20px] text-bear-text">
                  История приёмов
                </Text>
              </View>
              <Text className="mt-0.5 font-sans text-[15px] text-bear-sub">
                Что и когда вы ели · «+» записывает блюдо снова
              </Text>
            </View>
            <Pressable
              onPress={exportCsv}
              accessibilityRole="button"
              accessibilityLabel="Экспорт дневника в файл"
              className="mr-1 h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bear-card2 active:opacity-70"
            >
              <Download size={17} color={themeColors.soft} />
            </Pressable>
            <ModalClose onPress={onClose} />
          </View>

          { }
          <View className="px-4 pt-3">
            <View className="flex-row flex-wrap gap-1.5">
              {MEAL_FILTERS.concat(
                MEALS.map((m) => ({ id: m.id, label: m.id === 'snack' ? 'Перекус' : m.name })),
                [{ id: 'custom', label: 'Пользовательские перекусы' }]
              ).map((f) => {
                const active = mealFilter === f.id
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => setMealFilter(f.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Фильтр: ${f.label}`}
                    className={`rounded-full px-3 py-1.5 active:opacity-70 ${active ? 'bg-bear-accentFaint3' : 'bg-bear-card2'}`}
                  >
                    <Text
                      className={`font-semibold text-[15px] ${active ? 'text-bear-link' : 'text-bear-sub'}`}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                )
              })}
            </View>

            <View className="mt-2 flex-row items-center gap-2 rounded-2xl border border-bear-line bg-bear-card2 px-3 py-2">
              <Search size={17} color={themeColors.dim} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Поиск блюда…"
                placeholderTextColor={themeColors.dim}
                accessibilityLabel="Поиск блюда в истории"
                returnKeyType="search"
                className="min-w-0 flex-1 py-0 font-sans text-[17.5px] text-bear-text"
              />
              {query.length > 0 && (
                <Pressable
                  onPress={() => setQuery('')}
                  accessibilityRole="button"
                  accessibilityLabel="Очистить поиск"
                  hitSlop={8}
                  className="shrink-0 rounded-full bg-bear-card2 p-1 active:opacity-70"
                >
                  <X hitSlop={10} size={14} color={themeColors.soft} />
                </Pressable>
              )}
            </View>
            {query.trim().length > 0 && (
              <Text className="mt-1.5 px-1 font-sans text-[15px] text-bear-sub">
                {foundCount > 0
                  ? `Найдено блюд: ${foundCount}`
                  : 'Ничего не нашлось — попробуйте другое название или фильтр'}
              </Text>
            )}
          </View>

          { }
          <ScrollView showsVerticalScrollIndicator={false} className="flex-1 px-4 pt-3">
            {groups.length === 0 ? (
              mealFilter === 'custom' && !query.trim() ? (

                <Text className="px-5 py-8 text-center font-sans text-[15.5px] leading-snug text-bear-sub">
                  Здесь появятся записи в свои перекусы «Перекус 2», «Перекус 3»…
                  {'\n\n'}
                  Создать перекус: шапка «Приёмов пищи» — «Все» → «+ Добавить перекус» 🐻
                </Text>
              ) : (
                <Text className="py-10 text-center font-sans text-[16.5px] text-bear-sub">
                  {query.trim() ? 'Ничего не нашлось 🐻' : 'Пока пусто — добавьте первое блюдо 🐻'}
                </Text>
              )
            ) : (
              <View className="gap-4 pb-3">
                {groups.map(([day, rows]) => (
                  <View key={day} className="gap-1.5">
                    <Text className="px-1 font-bold text-[16.5px] text-bear-soft">
                      {dayTitle(day)}
                    </Text>
                    {rows.map((r) => (
                      <View key={r.id}>
                        <View className="flex-row items-center gap-2 rounded-xl bg-bear-card2 px-3 py-2">
                          <View className="min-w-0 flex-1">
                            <Text numberOfLines={1} className="font-medium text-[16.5px] text-bear-bright">
                              {r.name}
                            </Text>
                            <Text numberOfLines={1} className="font-sans text-[15px] text-bear-sub2">
                              { }
                              {`${r.mealName} · ${portionLabel(r) ? `${portionLabel(r)} · ` : ''}${formatNum(r.kcal)} ккал${
                                r.time ? ` · ${r.time}` : ''
                              }${r.note ? ` · 📝 ${r.note}` : ''}`}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => setReAddId((v) => (v === r.id ? null : r.id))}
                            accessibilityRole="button"
                            accessibilityLabel={`Записать «${r.name}» снова`}
                            className="shrink-0 rounded-full bg-bear-accentFaint2 p-1.5 active:bg-bear-accentFaint3"
                          >
                            <Plus size={16} color={themeColors.link} />
                          </Pressable>
                        </View>

                        { }
                        {reAddId === r.id && (
                          <View className="mt-1 flex-row gap-1 px-3">
                            {MEALS.map((m) => (
                              <Pressable
                                key={m.id}
                                onPress={() => reAdd(r, m)}
                                accessibilityRole="button"
                                accessibilityLabel={`Добавить «${r.name}» в «${m.name}»`}
                                className="flex-1 items-center rounded-lg border border-bear-accentBorder bg-bear-accentFaint py-1.5 active:bg-bear-accentFaint3"
                              >
                                <Text numberOfLines={1} className="font-semibold text-[15px] text-bear-link">
                                  {m.id === 'snack' ? 'Перекус' : m.name}
                                </Text>
                              </Pressable>
                            ))}
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            )}

            { }
            {!pro && (
              <View className="mb-2 mt-1 rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-3">
                <Text className="font-semibold text-[15px] text-amber-300">
                  👑 Вся история — в Premium
                </Text>
                <Text className="mt-1 font-sans text-[13.5px] leading-snug text-bear-sub">
                  Бесплатно журнал показывает последние {FREE_LIMITS.historyDays} дней.
                  Premium открывает всю историю и экспорт дневника в файл.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
