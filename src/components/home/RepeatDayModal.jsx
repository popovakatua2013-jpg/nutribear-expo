// Модалка «Повторить день»: выбираешь любой из последних дней с записями
// (новые сверху) — и его блюда копируются в сегодняшний дневник, каждый
// в свой приём пищи. Замена старой кнопки «копировать вчера»:
// теперь день виден списком, с числом записей и калориями.
// Если в сегодняшнем дневнике уже есть еда — сначала спросим
// «добавить к имеющимся?», а в тосте «День повторён» есть кнопка
// «Отменить» — убирает только что скопированные блюда.
// Отзыв Кати 03.12: у каждого продукта в раскрытом дне — кружок-отметка
// СПРАВА (вместо картинок-эмодзи слева): тап по строке снимает/ставит
// галочку, копируются только отмеченные (по умолчанию отмечены все;
// свернутые строки «и ещё N» тоже отмечены и копируются).

import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { CalendarDays, Check, Copy } from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { useFoodStore } from '@/store/useFoodStore'
import { useToast } from '@/components/ui/Toast'
import { hapticFeedback } from '@/lib/haptics'
import { readdRow } from '@/lib/data/readd'
import { tapGuard } from '@/lib/tap-guard'
import { formatNum, portionLabel } from '@/lib/format'
import { MEALS } from '@/lib/data/meals'
import { useThemeColors } from '@/lib/use-theme'
import { useSheetPad } from '@/lib/useSheetPad'
// Русское склонение «N записей» — и медвежьи фразы не трогаем:
// импорт ОБЯЗАТЕЛЕН — без него релизный Hermes падает с
// «Property 'pluralRu' doesn't exist» при первом рендере шторки
// (в дев-режиме было бы видно ReferenceError, а в релизе — краш
// «Мишка споткнулся» на старте, APK v34/vc34, отзыв Кати 03.12)
import { pluralRu } from '@/lib/bearPhrases'


// Ключ дня «ГГГГ-ММ-ДД» — только такие попадают в список. Строки
// журнала из совсем старых версий приложения могли не иметь поля day —
// раньше они собирались под ключом undefined и ломали отрисовку списка
const VALID_DAY_RE = /^\d{4}-\d{2}-\d{2}$/

// Имя приёма пищи по id: стандартные из MEALS, свои перекусы — их
// название (customMeals), совсем неизвестные — «Приём»
function mealLabelOf(mealId, customMeals) {
  const m = MEALS.find((x) => x.id === mealId)
  if (m) return m.name
  const c = (customMeals || []).find((x) => x.id === mealId)
  return c ? c.name : 'Приём'
}

const DAY_MS = 86400000

// Сколько записей дня показывать в раскрытом списке «что я ела» —
// остальное сворачивается в «и ещё N» (все записи копируются при
// повторе дня независимо от лимита показа)
const MAX_SHOWN = 8

// Ключ дня по ЛОКАЛЬНЫМ часам — как в useHistoryStore и журнале
const dayKey = (date) => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

function dayTitle(key) {
  if (key === dayKey(Date.now())) return 'Сегодня'
  if (key === dayKey(Date.now() - DAY_MS)) return 'Вчера'
  const [, m, d] = key.split('-')
  return `${+d} ${['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'][+m - 1]}`
}

export function RepeatDayModal({ visible, onClose, onCopied }) {
  const themeColors = useThemeColors()
  const history = useFoodStore((s) => s.history)
  const entries = useFoodStore((s) => s.entries)
  const customMeals = useFoodStore((s) => s.customMeals)
  const diaryDay = useFoodStore((s) => s.dayKey) // локальный день дневника
  const addEntry = useFoodStore((s) => s.addEntry)
  const removeEntry = useFoodStore((s) => s.removeEntry)
  const { toast } = useToast()
  // Отступ от полосы навигации — вся карточка выше системных кнопок
  const sheetPad = useSheetPad()
  const [picked, setPicked] = useState(null)
  // Отмеченные записи выбранного дня (запрос Кати 03.12): Set id,
  // по умолчанию ВСЕ строки дня отмечены — тап по строке снимает/ставит.
  // При выборе другого дня отмечаем его строки заново
  const [checkedIds, setCheckedIds] = useState(() => new Set())
  useEffect(() => {
    setCheckedIds(new Set(rowsOfDay(picked).map((r) => r.id)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, history])

  const todayKey = dayKey(Date.now())

  // Журнал читается из AsyncStorage с задержкой: если открыть модалку
  // сразу после запуска приложения, список ещё пуст и выглядит как
  // «записей нет», хотя они есть (отзыв Кати: «выбрать вчерашний день
  // нет возможности хотя записи есть»). Ждём гидратацию — пустой
  // список показываем только после неё
  const [hydrated, setHydrated] = useState(useFoodStore.persist.hasHydrated())
  useEffect(() => {
    if (hydrated) return
    const off = useFoodStore.persist.onFinishHydration(() => setHydrated(true))
    return off
  }, [hydrated])

  // Записи конкретного дня: из журнала, а если в нём пусто — из живых
  // entries дневника (день не сбросился после полуночи, или это
  // «повторить сегодняшний набор» при пустом журнале). Для просмотра
  // раскрываем в хронологическом порядке
  function rowsOfDay(key) {
    let rows = history.filter((h) => h.day === key)
    if (!rows.length && key === diaryDay) {
      rows = Object.values(entries || {})
        .flat()
        .map((e) => ({ ...e, mealId: e.mealId || 'snack' }))
    }
    return rows
  }

  // Дни с записями, новые сверху. Сегодня НЕ предлагаем (повторять день
  // сам в себя бессмысленно), исключаем его из журнала. Если дневник ещё
  // живёт вчерашним днём (день не сбросился — например, приложение не
  // открывали после полуночи), его еда лежит в entries под ключом
  // diaryDay ≠ сегодня: предлагаем и её. Если после всего список пуст,
  // но в сегодняшнем дневнике есть блюда — предлагаем повторить
  // сегодняшний набор
  const days = useMemo(() => {
    const map = new Map()
    for (const row of history) {
      if (!VALID_DAY_RE.test(row?.day || '')) continue
      if (row.day === todayKey) continue
      if (!map.has(row.day)) map.set(row.day, { count: 0, kcal: 0, names: [] })
      const agg = map.get(row.day)
      agg.count += 1
      agg.kcal += row.kcal || 0
      if (agg.names.length < 4 && row.name) agg.names.push(row.name)
    }
    // Дневник остался на прошлом дне: его записи — тоже «вчерашняя еда»,
    // которую можно повторить (в журнале они есть, но сумма/число
    // записей из entries полнее)
    if (diaryDay && VALID_DAY_RE.test(diaryDay) && diaryDay !== todayKey) {
      const own = Object.values(entries || {}).flat()
      if (own.length) {
        if (!map.has(diaryDay)) map.set(diaryDay, { count: 0, kcal: 0, names: [] })
        const agg = map.get(diaryDay)
        agg.count += own.length
        agg.kcal += own.reduce((s, e) => s + (e.kcal || 0), 0)
        for (const e of own) {
          if (agg.names.length >= 4 || !e.name) break
          if (!agg.names.includes(e.name)) agg.names.push(e.name)
        }
      }
    }
    if (map.size === 0) {
      const todays = Object.values(entries || {}).flat()
      if (todays.length) {
        map.set(todayKey, {
          count: todays.length,
          kcal: todays.reduce((s, e) => s + (e.kcal || 0), 0),
          names: todays.map((e) => e.name).filter(Boolean).slice(0, 4),
        })
      }
    }
    return [...map.entries()]
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([key, agg]) => ({ key, ...agg }))
  }, [history, entries, diaryDay, todayKey])

  // Скопировать ОТМЕЧЕННЫЕ записи выбранного дня (запрос Кати 03.12:
  // кружки-отметки — копируются не все подряд, а отмеченные). Источник —
  // тот же rowsOfDay, что рисует список (id строк совпадают с отметками).
  // Если в сегодняшнем дневнике уже есть еда — сначала подтверждение:
  // добавляем к имеющимся, ничего не затирая
  function repeatPicked() {
    const display = rowsOfDay(picked)
    const rows = display.filter((r) => checkedIds.has(r.id))
    if (!rows.length) return

    // Записи из живого дневника «сегодня» получают свежие id при копировании
    const toCopy =
      picked === dayKey(Date.now())
        ? rows.map((e, i) => ({ ...e, id: `${e.id}-rp-${i}`, mealId: e.mealId || 'snack' }))
        : rows

    const hasFoodToday = Object.values(entries || {}).some((arr) => (arr || []).length > 0)
    if (hasFoodToday) {
      Alert.alert(
        'В сегодняшних приёмах уже есть еда',
        `Добавить ${rows.length} скопированных записей к имеющимся? Ничего не будет затёрто.`,
        [
          { text: 'Отмена', style: 'cancel' },
          { text: 'Добавить', onPress: () => doCopy(toCopy) },
        ]
      )
      return
    }
    doCopy(toCopy)
  }

  // Защита от двойного тапа — двойной тап по «Повторить день» успевал
  // скопировать весь день второй раз (урок из отзывов конкурента)
  const copyOnce = useRef(tapGuard()).current

  function doCopy(rows) {
    copyOnce(() => {
      // Собираем id только что добавленных записей — по ним работает «Отменить»
      const added = []
      rows.forEach((r) => {
        try {
          const e = readdRow(addEntry, r.mealId, r)
          if (e?.id) added.push({ mealId: r.mealId, id: e.id })
        } catch {}
      })
      // Приёмы, куда пришла еда, — карточка раскроет их, чтобы результат
      // был виден сразу (иначе всё спрятано в свёрнутых секциях)
      const mealIds = [...new Set(added.map((a) => a.mealId).filter(Boolean))]
      if (mealIds.length && typeof onCopied === 'function') onCopied(mealIds)
      toast({
        title: '📋 День повторён',
        description: `Добавлено записей: ${added.length}`,
        action: added.length
          ? { label: 'Отменить', onPress: () => undoCopy(added) }
          : undefined,
      })
      setPicked(null)
      onClose()
    })
  }

  // «Отменить» в тосте: убираем только что скопированные блюда —
  // и из дневника, и из журнала (removeEntry чистит обе стороны)
  function undoCopy(added) {
    added.forEach(({ mealId, id }) => {
      try {
        removeEntry(mealId, id)
      } catch {}
    })
    toast({
      title: '↩ Копирование отменено',
      description: `Убрано записей: ${added.length}`,
    })
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* Отступ от полосы навигации — вся карточка выше системных кнопок */}
      <View className="flex-1 justify-end bg-black/60 px-3" style={{ paddingBottom: sheetPad }}>
        <View className="max-h-[80%] overflow-hidden rounded-3xl border border-bear-line bg-bear-pop">
          {/* Шапка */}
          <View className="flex-row items-start justify-between border-b border-bear-line px-5 pb-3 pt-4">
            <View className="min-w-0 flex-1 pr-2">
              <View className="flex-row items-center gap-2">
                <CalendarDays size={19} color={themeColors.link} />
                <Text className="font-bold text-[20px] text-bear-text">Повторить день</Text>
              </View>
              <Text className="mt-0.5 font-sans text-[15px] text-bear-sub">
                Выбери день — его еда скопируется в сегодня
              </Text>
            </View>
            <ModalClose onPress={onClose} />
          </View>

          {/* Список дней: новые сверху. flexShrink, а НЕ flex-1: у авторазмерной
              шторки flex-1 (basis 0) СХЛОПЫВАЛ список в нулевую высоту — шапка
              и кнопка оставались, а дней не видно (скрин Кати 02.12: шторка
              «Повторить день» без списка, кнопка «Выбери день выше» не
              реагирует — она disabled при пустом списке). flexShrink: 1 —
              шторка под размер контента, длинный список ужимается до
              max-h шторки и скроллится (так же живут шторки веса и дня) */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={{ flexShrink: 1 }}
            className="px-4 pt-3"
          >
            {days.length === 0 ? (
              <Text className="py-10 text-center font-sans text-[16.5px] text-bear-sub">
                {!hydrated
                  ? 'Загружаем журнал приёмов…'
                  : `Пока нет прошлых дней с записями — повторять нечего 🐻\nЗаписи появляются, когда добавляешь еду`}
              </Text>
            ) : (
              <View className="gap-1.5 pb-3">
                {days.map((d) => {
                  const isToday = d.key === todayKey
                  const isPicked = picked === d.key
                  return (
                    <View
                      key={d.key}
                      // Выбор подсвечен рамкой И заливкой — раньше только
                      // слабая заливка, и выбранный день визуально не менялся
                      // (отзыв Кати: «выбрать вчерашний день нет возможности»)
                      className={`rounded-xl border px-3 py-2.5 ${
                        isPicked
                          ? 'border-bear-accentSoft bg-bear-accentFaint2'
                          : 'border-transparent bg-bear-overlay'
                      }`}
                    >
                      <Pressable
                        onPress={() => setPicked(isPicked ? null : d.key)}
                        accessibilityRole="button"
                        accessibilityLabel={`День ${dayTitle(d.key)}: ${d.count} ${pluralRu(d.count, ['запись', 'записи', 'записей'])}, около ${Math.round(d.kcal)} калорий. Нажмите, чтобы увидеть блюда и выбрать для копирования`}
                        className="flex-row items-center gap-2.5"
                      >
                        <View
                          className={`h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            isPicked ? 'border-bear-accentSoft bg-bear-accentFaint3' : 'border-bear-line'
                          }`}
                        >
                          {isPicked && <Check size={14} color={themeColors.link} strokeWidth={3} />}
                        </View>
                        <View className="min-w-0 flex-1">
                          <Text
                            numberOfLines={1}
                            className={`font-bold text-[17px] ${isPicked ? 'text-bear-bright' : 'text-bear-text'}`}
                          >
                            {dayTitle(d.key)}
                            {isToday ? ' · сегодня' : ''}
                          </Text>
                          {/* Что ела в этот день — первые названия блюд; полный
                              список раскрывается тапом (отзыв Кати 02.12:
                              «не видно что ела вчера, или пару тройку дней
                              назад — добавить возможность») */}
                          <Text numberOfLines={1} className="font-sans text-[14.5px] text-bear-sub2">
                            {d.names.length > 0
                              ? d.names.join(' · ')
                              : `${d.count} ${pluralRu(d.count, ['запись', 'записи', 'записей'])}`}
                          </Text>
                        </View>
                        <View className="shrink-0 items-end">
                          <Text className="font-bold text-[15px] text-bear-text">
                            {`${formatNum(Math.round(d.kcal))} ккал`}
                          </Text>
                          <Text className="font-sans text-[12.5px] text-bear-sub2">
                            {`${d.count} ${pluralRu(d.count, ['запись', 'записи', 'записей'])}`}
                          </Text>
                        </View>
                      </Pressable>

                      {/* Раскрытый день: что именно ела — по приёмам пищи;
                          кружки-отметки справа у каждого продукта (запрос
                          Кати 03.12) — копируются только отмеченные */}
                      {isPicked && (
                        <DayEntries
                          rows={rowsOfDay(d.key)}
                          customMeals={customMeals}
                          checkedIds={checkedIds}
                          onToggle={(id) => {
                            hapticFeedback('selection')
                            setCheckedIds((prev) => {
                              const next = new Set(prev)
                              if (next.has(id)) next.delete(id)
                              else next.add(id)
                              return next
                            })
                          }}
                        />
                      )}
                    </View>
                  )
                })}
              </View>
            )}
          </ScrollView>

          {/* Кнопка копирования — активна, когда день выбран и есть
              хоть одна отмеченная запись */}
          <View className="border-t border-bear-line px-4 pt-3">
            <Pressable
              onPress={repeatPicked}
              disabled={!picked || checkedIds.size === 0}
              accessibilityRole="button"
              accessibilityLabel="Скопировать отмеченные записи выбранного дня в сегодняшние приёмы пищи"
              accessibilityState={{ disabled: !picked || checkedIds.size === 0 }}
              className={`flex-row items-center justify-center gap-2 rounded-2xl py-3 ${
                picked && checkedIds.size > 0 ? 'bg-bear-accent active:opacity-80' : 'bg-bear-overlay'
              }`}
            >
              <Copy size={17} color={picked && checkedIds.size > 0 ? '#FFFFFF' : themeColors.dim} />
              <Text
                className={`font-bold text-[17.5px] ${picked && checkedIds.size > 0 ? 'text-white' : 'text-bear-sub2'}`}
              >
                {picked && checkedIds.size > 0
                  ? `Скопировать в сегодня (${checkedIds.size} ${pluralRu(checkedIds.size, ['запись', 'записи', 'записей'])})`
                  : picked
                    ? 'Отметьте хотя бы одну запись'
                    : 'Выбери день выше'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

// Раскрытый день — «что я ела»: записи дня по приёмам пищи в
// хронологическом порядке (отзыв Кати 02.12: «не видно что ела вчера,
// или пару тройку дней назад»). Больше MAX_SHOWN строк — сворачивается
// в «и ещё N».
// Отзыв Кати 03.12: вместо картинок-эмодзи — кружок-отметка СПРАВА у
// каждого продукта: тап по строке снимает/ставит галочку, копируются
// только отмеченные (по умолчанию — все; свернутые строки тоже
// отмечены и копируются)
function DayEntries({ rows, customMeals, checkedIds, onToggle }) {
  const themeColors = useThemeColors()
  const groups = useMemo(() => {
    const byMeal = new Map()
    for (const r of rows) {
      const k = r.mealId || 'snack'
      if (!byMeal.has(k)) byMeal.set(k, [])
      byMeal.get(k).push(r)
    }
    const knownIds = [
      ...MEALS.map((m) => m.id),
      ...(customMeals || []).map((c) => c.id),
    ]
    // Стандартные приёмы по порядку дня, затем свои перекусы, затем
    // неизвестные id (записи из старых версий)
    const ids = [
      ...knownIds.filter((id) => byMeal.has(id)),
      ...[...byMeal.keys()].filter((id) => !knownIds.includes(id)),
    ]
    return ids.map((id) => ({
      id,
      label: mealLabelOf(id, customMeals),
      rows: (byMeal.get(id) || [])
        .slice()
        .sort((a, b) => String(a.time || '').localeCompare(String(b.time || ''))),
    }))
  }, [rows, customMeals])

  if (!rows.length) {
    return (
      <Text className="mt-2 border-t border-bear-line pt-2 font-sans text-[14px] text-bear-sub2">
        Записей в этот день не нашлось
      </Text>
    )
  }

  const shown = []
  let more = 0
  for (const g of groups) {
    for (const r of g.rows) {
      if (shown.length < MAX_SHOWN) shown.push({ ...r, mealLabel: g.label })
      else more += 1
    }
  }

  return (
    <View className="mt-2 gap-1 border-t border-bear-line pt-2">
      {shown.map((r) => {
        const isOn = checkedIds.has(r.id)
        return (
          <Pressable
            key={r.id}
            onPress={() => onToggle(r.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isOn }}
            accessibilityLabel={`${r.name}, ${formatNum(Math.round(Number(r.kcal) || 0))} калорий. ${isOn ? 'Отмечено — будет скопировано' : 'Не отмечено'}. Нажмите, чтобы переключить`}
            className="flex-row items-center gap-2 rounded-lg px-1 py-1 active:opacity-70"
          >
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} className="font-medium text-[15px] text-bear-text">
                {r.name}
              </Text>
              <Text numberOfLines={1} className="font-sans text-[13px] text-bear-sub2">
                {[r.mealLabel, portionLabel(r), r.time].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <Text className="shrink-0 font-semibold text-[14px] text-bear-sub">
              {`${formatNum(Math.round(Number(r.kcal) || 0))} ккал`}
            </Text>
            {/* Кружок-отметка справа (запрос Кати 03.12): тап по строке
                снимает/ставит галочку */}
            <View
              className={`h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border ${
                isOn ? 'border-bear-accentSoft bg-bear-accentFaint3' : 'border-bear-line'
              }`}
            >
              {isOn && <Check size={14} color={themeColors.link} strokeWidth={3} />}
            </View>
          </Pressable>
        )
      })}
      {more > 0 && (
        <Text className="font-sans text-[13.5px] text-bear-sub2">
          {`… и ещё ${more} ${pluralRu(more, ['запись', 'записи', 'записей'])} — тоже отмечены и скопируются`}
        </Text>
      )}
    </View>
  )
}
