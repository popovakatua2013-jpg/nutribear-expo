// Модалка «История приёмов»: журнал добавленной еды по дням.
// История не сбрасывается «Новый день» — видно прошлые дни.
// Поиск по названию блюда + фильтр по приёму пищи — работают вместе,
// фильтруют журнал по всем дням. Есть фильтр «Пользовательские
// перекусы» — записи в свои дополнительные приёмы пищи («Перекус 2»,
// «Перекус 3»…, в том числе уже удалённые). Кнопка «+» у блюда —
// записать его снова в любой приём пищи. Кнопка скачивания — экспорт в CSV.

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

// Фильтр по приёму пищи: «Все» + встроенные приёмы (названия — как в списке)
const MEAL_FILTERS = [{ id: 'all', label: 'Все' }]

// Ключ дня по ЛОКАЛЬНЫМ часам (как в useHistoryStore и дневнике) —
// раньше был UTC, и записи после полуночи уходили «во вчера»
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

// Название приёма пищи: встроенный или пользовательский перекус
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
  // Premium: вся история + экспорт дневника в файл (задача Кати 23.11
  // «усилить Premium»). Бесплатно — последние FREE_LIMITS.historyDays
  // дней; данные при этом НЕ удаляются — режется только отображение,
  // после оплаты вся история видна сразу
  const pro = useProStore((s) => s.pro)
  const { toast } = useToast()
  // Отступ от полосы навигации — вся карточка выше системных кнопок;
  // при открытой клавиатуре — от клавиатуры (аудит Кати 09.12)
  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  const [reAddId, setReAddId] = useState(null) // блюдо, для которого открыт выбор приёма
  const [query, setQuery] = useState('') // поиск по названию блюда
  const [mealFilter, setMealFilter] = useState('all') // фильтр по приёму пищи
  // Защита от двойного тапа — иначе успевали записаться дубли
  // (урок из отзывов конкурента)
  const reAddOnce = useRef(tapGuard()).current

  // Записать блюдо из журнала снова — в выбранный приём пищи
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

  // Граница бесплатного просмотра: ключ самого старого видимого дня
  // (null у Premium). Считаем на каждом открытии — модалка может быть
  // открыта несколько дней подряд
  const cutoff = visible ? historyCutoffKey(new Date(), pro) : null

  // Группировка по дням, новые сверху. Поиск фильтрует по названию,
  // фильтр-пилюли — по приёму пищи; работают вместе, дни без совпадений
  // прячутся целиком. Бесплатный тариф: дни старше границы не показываются
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const map = new Map()
    for (const row of filterHistoryByCutoff(history, cutoff)) {
      if (q && !String(row.name || '').toLowerCase().includes(q)) continue
      if (mealFilter === 'custom') {
        // Свои приёмы пищи: всё, что не встроенный приём. Записи в уже
        // удалённые «Перекус 2/3» тоже здесь — журнал их помнит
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
    // Экспорт дневника в файл — часть Premium (задача Кати 23.11:
    // «усилить Premium — экспорт отчётов в файл»). Резервная копия
    // («Ещё») остаётся бесплатной целиком — это GDPR и сохранность данных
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
      {/* Отступ от полосы навигации — вся карточка выше системных кнопок;
          при открытой клавиатуре — от клавиатуры (guard следит за ужатием) */}
      <View
        className="flex-1 justify-end bg-black/60 px-3"
        style={{ paddingBottom: sheetPad }}
        onLayout={kb.onLayout}
      >
        <View className="h-[85%] overflow-hidden rounded-3xl border border-bear-line bg-bear-pop">
          {/* Шапка */}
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

          {/* Фильтр по приёму пищи + поиск — работают вместе.
              «Пользовательские перекусы» — записи в свои дополнительные
              приёмы пищи (в том числе в уже удалённые) */}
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

          {/* Список по дням */}
          <ScrollView showsVerticalScrollIndicator={false} className="flex-1 px-4 pt-3">
            {groups.length === 0 ? (
              mealFilter === 'custom' && !query.trim() ? (
                // Свои перекусы создаются в окне «Все приёмы пищи»
                // (на главной кнопки «+ Добавить перекус» больше нет —
                // отзыв Кати: «Перекус 2/3/4 туда не добавлять»)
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
                              {/* штучные записи: «2 яйца · 110 г» (штучный учёт) */}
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

                        {/* выбор приёма пищи для повторной записи */}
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

            {/* Бесплатный тариф: подсказка про лимит просмотра (усиление
                Premium 23.11). Данные не удаляются — Premium сразу
                открывает всю историю */}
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
