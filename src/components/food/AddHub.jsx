// Хаб способов добавления еды: компактная строка поиска, кнопка «Свой
// продукт» (отзыв Кати 20.11: «добавить вкладку “свой продукт” —
// проглядела у конкурента» — раньше форма была спрятана в «Базе
// продуктов»), карточки «Мои комбо», «Мои продукты» и «История» (журнал
// по дням, «перенести историю» — как у конкурента) и «Недавние и частые»
// со строками (название, калории, кнопка «Добавить», шеврон) — эмодзи-
// иконки продуктов убраны (отзыв Кати 21.11: «не нужны иконки нигде») —
// по умолчанию всегда свёрнуты (отзыв Кати), пунктирная кнопка «Сохранить
// приём», внизу — один ряд из 5 узких цветных плиток (сканер, фото,
// голос, галерея, этикетка).
// Плитка «Рецепты» переехала в ОТДЕЛЬНОЕ окно (RecipesModal) из
// раскрывающегося списка «Добавить еду» на Главной (отзыв Кати:
// «перенести со вкладки добавить приём пищи, где блоки с ИИ-
// распознаванием») — свои рецепты ищутся здесь же через поиск.
// «Только калории» перенесено на главную (под секциями
// дневника — запрос Кати), тут остались «Прошлый раз» и тонкая строка
// «База продуктов» — отдельное окно со своими продуктами.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import {
  Barcode,
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  History,
  Images,
  LayoutGrid,
  Mic,
  Pencil,
  Plus,
  RefreshCcw,
  ScanSearch,
  Search,
  Star,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { FoodList } from './FoodList'
import { BaseMode } from './BaseMode'
import { UserFoodForm } from './UserFoodForm'
import { HistoryModal } from '../home/HistoryModal'
import { FOODS } from '@/lib/data/foods'
import { foodMatchesQuery, foodMatchesQueryAnyAlias } from '@/lib/food-search'
import { toBuildItem } from '@/lib/data/to-item'
import { historyGroups } from '@/lib/data/history-groups'
import { useRecipesStore, gramsPerServing } from '@/store/useRecipesStore'
import { useUserFoodsStore } from '@/store/useUserFoodsStore'
import { useCombosStore } from '@/store/useCombosStore'
import { useFoodStore } from '@/store/useFoodStore'
import { useProStore } from '@/store/useProStore'
import { FREE_LIMITS } from '@/lib/entitlements'
import { dayKeyOf } from '@/store/useHistoryStore'
import { getMeal } from '@/lib/data/meals'
import { readdRow } from '@/lib/data/readd'
import { tapGuard } from '@/lib/tap-guard'
import { dishesWord, formatNum, portionLabel } from '@/lib/format'
import { useToast } from '../ui/Toast'
import { useThemeColors } from '@/lib/use-theme'
import { useSheetPad } from '@/lib/useSheetPad'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'


// 5 плиток — один компактный ряд (отзыв Кати: блоки 3×2 были крупными;
// «Рецепты» переехали в отдельное окно — отзыв Кати).
// Единый цвет всех плиток — акцент активной темы (отзыв Кати от 11.11:
// все кнопки и выборы — одного цвета; раньше у каждой плитки был свой
// цвет: #4D7CFE, #38BDF8, #A45BFF, #0EA5E9, #F59E0B)
const TILES = [
  { id: 'barcode', label: 'Сканер', Icon: Barcode },
  { id: 'scan', label: 'Фото', Icon: Camera },
  { id: 'voice', label: 'Голос', Icon: Mic },
  { id: 'gallery', label: 'Галерея', Icon: Images },
  { id: 'label', label: 'Этикетка', Icon: ScanSearch },
]

// Свой продукт в формате выбора блюда — тот же маппер, что в «Базе
// продуктов»: тап открывает экран порции, где можно поправить вес
function userFoodItem(f) {
  return {
    id: f.id,
    name: f.name,
    kcal100: f.kcal,
    emoji: f.emoji,
    p: f.p,
    f: f.f,
    c: f.c,
    fib: f.fib,
    sug: f.sug,
    defaultGrams: f.defaultGrams,
    source: 'user',
    sub: 'мой продукт',
  }
}

export function AddHub({ mealId, dayOff = 0, onPick, onSelect, onSearchActiveChange }) {
  const themeColors = useThemeColors()
  const recipes = useRecipesStore((s) => s.items)
  const userFoods = useUserFoodsStore((s) => s.items)
  const removeUserFood = useUserFoodsStore((s) => s.remove)
  const combos = useCombosStore((s) => s.items)
  const addComboItem = useCombosStore((s) => s.add)
  const removeCombo = useCombosStore((s) => s.remove)
  const history = useFoodStore((s) => s.history)
  const mealEntries = useFoodStore((s) => s.entries[mealId]) || []
  const customMeals = useFoodStore((s) => s.customMeals)
  const addEntry = useFoodStore((s) => s.addEntry)
  // Premium: комбо без ограничений (задача Кати 23.11 «усилить Premium»),
  // бесплатно — FREE_LIMITS.combos сохранённых комбо
  const pro = useProStore((s) => s.pro)
  const { toast } = useToast()
  // Клавиатура не накрывает окна базы и комбо на Android: окно Modal само
  // не ужмётся — отступ считает useKeyboardGuard (как в «Записать вес»;
  // аудиат клавиатуры Кати 09.12 — «клавиатура закрывает поле ввода»)
  const kb = useKeyboardGuard()
  // Отступ от полосы навигации — нижние кнопки шторки базы не под системными;
  // при открытой клавиатуре — от клавиатуры
  const sheetPad = useSheetPad(kb.padBottom)

  const [query, setQuery] = useState('')
  const [baseOpen, setBaseOpen] = useState(false)
  const [comboOpen, setComboOpen] = useState(false)
  const [comboName, setComboName] = useState('')
  // Сворачивание карточек «Мои комбо», «Мои продукты», «История» и
  // «Недавние и частые» — по умолчанию всегда свёрнуты (отзыв Кати):
  // окно каждый раз открывается компактным, разворачиваются только
  // по тапу; состояние сбрасывается при закрытии
  const [combosOpen, setCombosOpen] = useState(false)
  const [mineOpen, setMineOpen] = useState(false)
  const [histOpen, setHistOpen] = useState(false)
  const [recentOpen, setRecentOpen] = useState(false)
  // Форма «Свой продукт» (создание/правка) и полное окно «История
  // приёмов» поверх хаба
  const [ufOpen, setUfOpen] = useState(false)
  const [ufEdit, setUfEdit] = useState(null)
  const [histModalOpen, setHistModalOpen] = useState(false)

  const mealName = getMeal(mealId, customMeals).name
  const q = query.trim().toLowerCase()

  // Пока в строке поиска есть текст — шапка окна сжимается в компактную
  // строку (отзыв Кати 21.11: «строка поиска вообще ничего не ищет» —
  // при открытой клавиатуре окно ужималось и списку результатов доставалась
  // нулевая высота: не было видно ни результатов, ни заглушки).
  // Сообщаем родителю (AddFoodModal), что поиск активен
  const searchActive = q.length > 0
  useEffect(() => {
    onSearchActiveChange?.(searchActive)
  }, [searchActive, onSearchActiveChange])

  // Выбор блюда из поиска или базы — окно базы закрываем сами
  function pick(item) {
    setBaseOpen(false)
    onPick(item)
  }

  // Быстрый поиск: свои рецепты + свои продукты + вся база (без фильтра по приёму).
  // Понимает формы слов и ё/е (отзыв Кати 21.11: «не ищет йогуртов,
  // творожков, батон, бургеры») — см. foodMatchesQuery.
  // У рецепта — граммовка одной порции (выход, делённый на число порций)
  const results = useMemo(() => {
    if (!q) return null
    const rec = recipes
      .filter((r) => foodMatchesQuery(r.name, q))
      .map((r) => {
        const sv = Math.max(1, Math.round(r.servings || 1))
        return {
          id: r.id,
          name: r.name,
          photo: r.photo,
          kcal100: r.kcal100,
          emoji: '🍴',
          p: r.p100,
          f: r.f100,
          c: r.c100,
          source: 'recipe',
          defaultGrams: gramsPerServing(r) || r.grams,
          sub: sv > 1 ? `свой рецепт · ${sv} порции по ${gramsPerServing(r)} г` : 'свой рецепт',
        }
      })
    const mine = userFoods
      .filter((f) => foodMatchesQuery(f.name, q))
      .map(userFoodItem)
    const foods = FOODS.filter((f) => foodMatchesQueryAnyAlias(f, q)).map((f) =>
      toBuildItem(f)
    )
    return [...rec, ...mine, ...foods]
  }, [q, recipes, userFoods])

  // Недавние и частые: топ блюд из журнала — свои для этого приёма выше,
  // дальше по числу повторений, при равенстве — более свежие
  const recent = useMemo(() => {
    if (!history.length) return []
    const acc = new Map()
    history.forEach((h, i) => {
      const key = (h.name || '').toLowerCase()
      if (!key) return
      const prev = acc.get(key)
      acc.set(key, {
        row: h, // журнал «новые сверху» — остаётся последняя запись
        count: (prev?.count || 0) + 1,
        fresh: h.mealId === mealId ? 1 : 0,
        idx: i,
      })
    })
    return [...acc.values()]
      .sort((a, b) => b.fresh - a.fresh || b.count - a.count || a.idx - b.idx)
      .slice(0, 8)
  }, [history, mealId])

  // Последний приём этого вида пищи (не сегодня) — для кнопки «Прошлый раз»
  const lastMeal = useMemo(() => {
    const today = dayKeyOf()
    const rows = history.filter((h) => h.mealId === mealId && h.day < today)
    if (!rows.length) return null
    const list = history.filter((h) => h.mealId === mealId && h.day === rows[0].day)
    return { day: rows[0].day, list }
  }, [history, mealId])

  // Свои продукты для карточки «Мои продукты» (сворачиваемой)
  const mineRows = useMemo(() => userFoods.map(userFoodItem), [userFoods])

  // «История»: журнал по дням («Сегодня», «Вчера», дата) — тап по строке
  // записывает блюдо снова; «Открыть всю историю» — полное окно журнала
  const histGroups = useMemo(() => historyGroups(history, 20), [history])

  // Добавить запись из журнала с той же граммовкой (1 тап по чипу).
  // dayOff — выбранный в шапке день (сегодня/вчера).
  // Защита от двойного тапа: чипы не закрывают окно, и повторный тап
  // успевал добавить дубль (урок из отзывов конкурента — отзыв Елены:
  // «сохраняются сразу три дублирующиеся записи»); намеренный повтор
  // возможен — окно пропуска в 1,2 с истекает
  const addOnce = useRef(tapGuard()).current

  function addFromRow(row, silent) {
    if (silent) {
      // из repeatLast — он уже под защитой, дублировать её не надо
      readdRow(addEntry, mealId, row, dayOff)
      return
    }
    addOnce(() => {
      readdRow(addEntry, mealId, row, dayOff)
      toast({
        title: `${row.name} — в «${mealName}»`,
        description: `${portionLabel(row) ? `${portionLabel(row)} · ` : ''}≈${formatNum(row.kcal)} ккал${
          dayOff ? ' · записано за вчера' : ''
        }`,
      })
    })
  }

  function repeatLast() {
    if (!lastMeal) return
    addOnce(() => {
      lastMeal.list.forEach((row) => addFromRow(row, true))
      const [, m, d] = lastMeal.day.split('-')
      toast({
        title: `↻ Повторён прошлый «${mealName}»`,
        description: `${lastMeal.list.length} блюд(а) · ${d}.${m}`,
      })
    })
  }

  // Комбо: весь набор одним тапом; долгий тап по чипу — удалить.
  // Тоже под защитой от двойного тапа — иначе комбо задваивалось
  function addCombo(combo) {
    addOnce(() => {
      combo.items.forEach((row) => readdRow(addEntry, mealId, row, dayOff))
      toast({
        title: `${combo.name} — в «${mealName}»`,
        description: `${combo.items.length} блюд(а) из комбо${dayOff ? ' · записано за вчера' : ''}`,
      })
    })
  }

  function confirmDeleteCombo(combo) {
    Alert.alert('Удалить комбо?', combo.name, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: () => {
          removeCombo(combo.id)
          toast({ title: '🗑 Комбо удалено', description: combo.name })
        },
      },
    ])
  }

  // Удалить свой продукт из карточки «Мои продукты» (с подтверждением —
  // удаление безвозвратное, в отличие от комбо тут нет дубля в «Базе»)
  function confirmDeleteUserFood(f) {
    Alert.alert('Удалить продукт?', f.name, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: () => {
          removeUserFood(f.id)
          toast({ title: '🗑 Продукт удалён', description: f.name })
        },
      },
    ])
  }

  function saveCombo() {
    if (!mealEntries.length) {
      toast({ title: '💾 Сначала добавьте блюда', description: `В «${mealName}» пока пусто` })
      setComboOpen(false)
      return
    }
    // Лимит бесплатного тарифа: уже сохранённые комбо НЕ удаляются —
    // просто нельзя добавить новое, пока не освободится слот (удаление —
    // долгий тап) или не включится Premium
    if (!pro && combos.length >= FREE_LIMITS.combos) {
      toast({
        title: `👑 Комбо — максимум ${FREE_LIMITS.combos} на бесплатном`,
        description: 'Premium снимает лимит: сохраняйте сколько нужно',
      })
      setComboOpen(false)
      return
    }
    const name = comboName.trim() || `Мой ${mealName.toLowerCase()}`
    addComboItem({ name, emoji: mealEntries[0]?.emoji || '⭐', items: mealEntries })
    toast({ title: '💾 Комбо сохранено', description: `${name} · ${mealEntries.length} блюд(а)` })
    setComboName('')
    setComboOpen(false)
  }

  return (
    <View style={{ flex: 1 }}>
      {/* строка поиска — ЖЁСТКО та же высота, что у кнопки «Сохранить
          приём» ниже: у обеих h-[42px]. Прежняя «одинаковость» через
          py-2.5 не работала: нативная высота TextInput на Android
          раздувала поле выше кнопки (отзыв Кати: «по прежнему
          габаритная»). py-0 и textAlignVertical — текст по центру */}
      <View className="h-[42px] flex-row items-center gap-2 rounded-2xl border border-bear-line bg-bear-overlay px-3.5">
        <Search size={16} color={themeColors.dim} />
        <TextInput
          accessibilityLabel="Поиск продукта или рецепта"
          placeholder="Найти продукт или рецепт…"
          placeholderTextColor={themeColors.dim}
          value={query}
          onChangeText={setQuery}
          className="min-w-0 flex-1 py-0 font-sans text-[15.5px] text-bear-text"
          style={{ textAlignVertical: 'center' }}
        />
        {query.length > 0 && (
          <Pressable
            onPress={() => setQuery('')}
            accessibilityRole="button"
            accessibilityLabel="Очистить поиск"
            className="active:opacity-60"
          >
            <X hitSlop={10} size={15} color={themeColors.dim} />
          </Pressable>
        )}
      </View>

      {/* «Свой продукт» — заметная кнопка сразу под поиском (отзыв Кати
          20.11: «добавить вкладку “свой продукт” — проглядела у
          конкурента», раньше форма пряталась в «Базе продуктов»).
          Видна и в режиме поиска: не нашлось — создай свой продукт.
          Форма та же, что в базе: название, картинка, ккал/БЖУ на 100 г,
          клетчатка/сахар, обычная порция */}
      <Pressable
        onPress={() => setUfOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Добавить свой продукт"
        className="mt-2.5 h-[42px] flex-row items-center justify-center gap-1.5 rounded-2xl border border-dashed border-bear-accentBorder active:bg-bear-accentFaint"
      >
        <Star size={16} color={themeColors.accentSoft} />
        <Text className="font-semibold text-[15.5px] text-bear-accentSoft">Свой продукт</Text>
      </Pressable>

      {results ? (
        <>
          {/* результаты поиска: min-h — страховка, чтобы даже при
              сжатом контейнере несколько строк были видны (отзыв Кати
              21.11: список вообще не появлялся при открытой клавиатуре) */}
          <View className="mt-3 min-h-[150px] flex-1">
            <FoodList
              items={results}
              emptyText="Ничего не нашлось 🤷 Попробуйте изменить запрос или создайте свой продукт"
              onPick={pick}
            />
          </View>
          <Pressable
            onPress={() => setBaseOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Ручной поиск по всей базе продуктов"
            className="mt-2 flex-row items-center justify-center gap-1.5 rounded-xl bg-bear-overlay py-2.5 active:bg-bear-overlay2"
          >
            <LayoutGrid size={16} color={themeColors.accentBright} />
            <Text className="font-semibold text-[15px] text-bear-soft">
              Ручной поиск · вся база продуктов
            </Text>
          </Pressable>
        </>
      ) : (
        <ScrollView
          className="mt-3 min-h-0 flex-1"
          contentContainerStyle={{ paddingBottom: 6 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Мои комбо: сохранённые наборы блюд — вертикальная карточка
              со строками (как на референс-скриншоте): эмодзи, название,
              «ккал · N блюд», кнопка «Добавить»; тап — добавить набор,
              долгий тап — удалить комбо. Карточку прячем, когда комбо нет */}
          {combos.length > 0 && (
            <View className="overflow-hidden rounded-2xl border border-bear-line bg-bear-overlay">
              <Pressable
                onPress={() => setCombosOpen((s) => !s)}
                accessibilityRole="button"
                accessibilityLabel={combosOpen ? 'Свернуть мои комбо' : 'Развернуть мои комбо'}
                className="flex-row items-center gap-2 px-3.5 py-3 active:opacity-80"
              >
                <UtensilsCrossed size={17} color={themeColors.accentBright} />
                <Text className="min-w-0 flex-1 font-bold text-[16px] text-bear-text">
                  Мои комбо
                </Text>
                {combosOpen ? (
                  <ChevronUp size={16} color={themeColors.dim} />
                ) : (
                  <ChevronDown size={16} color={themeColors.dim} />
                )}
              </Pressable>
              {combosOpen && (
                <View className="gap-0.5 px-2 pb-2">
                  {combos.map((c) => {
                    const total = c.items.reduce((s, e) => s + e.kcal, 0)
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => addCombo(c)}
                        onLongPress={() => confirmDeleteCombo(c)}
                        delayLongPress={400}
                        accessibilityRole="button"
                        accessibilityLabel={`Добавить комбо ${c.name} (${c.items.length} блюд). Долгий тап — удалить`}
                        className="flex-row items-center gap-2.5 rounded-xl bg-bear-overlay px-2 py-2 active:bg-bear-overlay2"
                      >
                        <View className="min-w-0 flex-1">
                          <Text
                            numberOfLines={1}
                            maxFontSizeMultiplier={1.2}
                            className="font-semibold text-[15.5px] text-bear-text"
                          >
                            {c.name}
                          </Text>
                          <Text
                            numberOfLines={1}
                            maxFontSizeMultiplier={1.2}
                            className="font-sans text-[13px] text-bear-sub2"
                          >
                            {`${formatNum(total)} ккал · ${c.items.length} ${dishesWord(c.items.length)}`}
                          </Text>
                        </View>
                        <View className="shrink-0 rounded-full border border-bear-accentBorder px-3 py-1">
                          <Text className="font-semibold text-[13.5px] text-bear-accentSoft">
                            Добавить
                          </Text>
                        </View>
                        <ChevronRight size={15} color={themeColors.dim} />
                      </Pressable>
                    )
                  })}
                  {/* Напоминание о лимите бесплатного тарифа (усиление
                      Premium 23.11) — только у бесплатников */}
                  {!pro && (
                    <Text className="px-2 pb-1 pt-1 font-sans text-[12px] leading-snug text-bear-dim">
                      Комбо: {combos.length} из {FREE_LIMITS.combos} бесплатно · Premium — без лимита 👑
                    </Text>
                  )}
                </View>
              )}
            </View>
          )}

          {/* Сохранить текущий приём как комбо — пунктирная кнопка на всю
              ширину (как на референс-скриншоте) */}
          {mealEntries.length > 0 && (
            <Pressable
              onPress={() => setComboOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Сохранить текущий приём как комбо"
              className={`h-[42px] flex-row items-center justify-center gap-1.5 rounded-2xl border border-dashed border-bear-accentBorder active:bg-bear-accentFaint ${
                combos.length > 0 ? 'mt-2.5' : ''
              }`}
            >
              <Plus size={16} color={themeColors.accentSoft} />
              <Text className="font-semibold text-[15.5px] text-bear-accentSoft">
                Сохранить приём
              </Text>
            </Pressable>
          )}

          {/* Мои продукты (отзыв Кати 20.11: «добавить вкладку “свой
              продукт”» — список своих продуктов, как у конкурента):
              тап по строке — добавить в приём (экран порции), карандаш —
              изменить, корзина — удалить. Создание — кнопкой «Свой
              продукт» над списком или «+» в «Базе продуктов» */}
          {mineRows.length > 0 && (
            <View
              className={`overflow-hidden rounded-2xl border border-bear-line bg-bear-overlay ${
                combos.length > 0 || mealEntries.length > 0 ? 'mt-2.5' : ''
              }`}
            >
              <Pressable
                onPress={() => setMineOpen((s) => !s)}
                accessibilityRole="button"
                accessibilityLabel={mineOpen ? 'Свернуть мои продукты' : 'Развернуть мои продукты'}
                className="flex-row items-center gap-2 px-3.5 py-3 active:opacity-80"
              >
                <Star size={17} color={themeColors.warn} />
                <Text className="min-w-0 flex-1 font-bold text-[16px] text-bear-text">
                  {`Мои продукты · ${mineRows.length}`}
                </Text>
                {mineOpen ? (
                  <ChevronUp size={16} color={themeColors.dim} />
                ) : (
                  <ChevronDown size={16} color={themeColors.dim} />
                )}
              </Pressable>
              {mineOpen && (
                <View className="gap-0.5 px-2 pb-2">
                  {mineRows.map((f) => (
                    <View
                      key={f.id}
                      className="flex-row items-center gap-2 rounded-xl bg-bear-accentFaint px-2 py-2"
                    >
                      <Pressable
                        onPress={() => pick(f)}
                        accessibilityRole="button"
                        accessibilityLabel={`Добавить «${f.name}» (${f.kcal100} ккал на 100 г)`}
                        className="min-w-0 flex-1 flex-row items-center gap-2.5"
                      >
                        <View className="min-w-0 flex-1">
                          <Text
                            numberOfLines={1}
                            maxFontSizeMultiplier={1.2}
                            className="font-semibold text-[15.5px] text-bear-text"
                          >
                            {f.name}
                          </Text>
                          <Text
                            numberOfLines={1}
                            maxFontSizeMultiplier={1.2}
                            className="font-sans text-[13px] text-bear-sub2"
                          >
                            {`${f.kcal100} ккал/100 г${f.defaultGrams ? ` · порция ${f.defaultGrams} г` : ''}`}
                          </Text>
                        </View>
                        <View className="shrink-0 rounded-full bg-bear-accentStrong px-3 py-1">
                          <Text className="font-semibold text-[13.5px]" style={{ color: themeColors.accentOn }}>
                            Добавить
                          </Text>
                        </View>
                      </Pressable>
                      <Pressable
                        onPress={() => setUfEdit(f)}
                        accessibilityLabel={`Изменить продукт «${f.name}»`}
                        accessibilityRole="button"
                        hitSlop={6}
                        className="rounded p-1"
                      >
                        <Pencil size={15} color={themeColors.dim} />
                      </Pressable>
                      <Pressable
                        onPress={() => confirmDeleteUserFood(f)}
                        accessibilityLabel={`Удалить продукт «${f.name}»`}
                        accessibilityRole="button"
                        hitSlop={6}
                        className="rounded p-1"
                      >
                        <Trash2 size={16} color={themeColors.sub2} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* Недавние и частые: карточка со строками — блюдо в один тап,
              как на референс-скриншоте */}
          {recent.length > 0 && (
            <View
              className={`overflow-hidden rounded-2xl border border-bear-line bg-bear-overlay ${
                combos.length > 0 || mealEntries.length > 0 || mineRows.length > 0 ? 'mt-2.5' : ''
              }`}
            >
              <Pressable
                onPress={() => setRecentOpen((s) => !s)}
                accessibilityRole="button"
                accessibilityLabel={recentOpen ? 'Свернуть недавние и частые' : 'Развернуть недавние и частые'}
                className="flex-row items-center gap-2 px-3.5 py-3 active:opacity-80"
              >
                <Clock size={17} color={themeColors.accentBright} />
                <Text className="min-w-0 flex-1 font-bold text-[16px] text-bear-text">
                  Недавние и частые
                </Text>
                {recentOpen ? (
                  <ChevronUp size={16} color={themeColors.dim} />
                ) : (
                  <ChevronDown size={16} color={themeColors.dim} />
                )}
              </Pressable>
              {recentOpen && (
                <View className="gap-0.5 px-2 pb-2">
                  {recent.map(({ row }) => (
                    <Pressable
                      key={row.id}
                      onPress={() => addFromRow(row)}
                      accessibilityRole="button"
                      accessibilityLabel={`Добавить ${row.name} как в прошлый раз`}
                      className="flex-row items-center gap-2.5 rounded-xl bg-bear-overlay px-2 py-2 active:bg-bear-overlay2"
                    >
                      <View className="min-w-0 flex-1">
                        <Text
                          numberOfLines={1}
                          maxFontSizeMultiplier={1.2}
                          className="font-semibold text-[15.5px] text-bear-text"
                        >
                          {row.name}
                        </Text>
                        <Text
                          numberOfLines={1}
                          maxFontSizeMultiplier={1.2}
                          className="font-sans text-[13px] text-bear-sub2"
                        >
                          {`${portionLabel(row) ? `${portionLabel(row)} · ` : ''}${formatNum(row.kcal)} ккал`}
                        </Text>
                      </View>
                      <View className="shrink-0 rounded-full bg-bear-accentStrong px-3 py-1">
                        <Text className="font-semibold text-[13.5px]" style={{ color: themeColors.accentOn }}>
                            Добавить
                          </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* История (отзыв Кати 20.11: «нужно перенести историю» — у
              конкурента ранее съеденное видно прямо из окна добавления):
              журнал по дням — «Сегодня», «Вчера», «дд.мм.гггг». Тап по
              строке записывает блюдо снова (с тем же комментарием и
              граммовкой), внизу — переход к полному окну «История
              приёмов» */}
          {histGroups.length > 0 && (
            <View
              className={`overflow-hidden rounded-2xl border border-bear-line bg-bear-overlay ${
                combos.length > 0 ||
                mealEntries.length > 0 ||
                mineRows.length > 0 ||
                recent.length > 0
                  ? 'mt-2.5'
                  : ''
              }`}
            >
              <Pressable
                onPress={() => setHistOpen((s) => !s)}
                accessibilityRole="button"
                accessibilityLabel={histOpen ? 'Свернуть историю' : 'Развернуть историю'}
                className="flex-row items-center gap-2 px-3.5 py-3 active:opacity-80"
              >
                <History size={17} color={themeColors.accentBright} />
                <Text className="min-w-0 flex-1 font-bold text-[16px] text-bear-text">
                  История
                </Text>
                {histOpen ? (
                  <ChevronUp size={16} color={themeColors.dim} />
                ) : (
                  <ChevronDown size={16} color={themeColors.dim} />
                )}
              </Pressable>
              {histOpen && (
                <View className="gap-1 px-2 pb-2">
                  {histGroups.map((g) => (
                    <View key={g.day} className="gap-0.5">
                      <Text
                        maxFontSizeMultiplier={1.2}
                        className="px-1 pt-1 font-semibold text-[13px] uppercase tracking-wide text-bear-sub2"
                      >
                        {g.label}
                      </Text>
                      {g.rows.map((row) => (
                        <Pressable
                          key={row.id}
                          onPress={() => addFromRow(row)}
                          accessibilityRole="button"
                          accessibilityLabel={`Добавить ${row.name} из истории (${g.label})`}
                          className="flex-row items-center gap-2.5 rounded-xl bg-bear-overlay px-2 py-2 active:bg-bear-overlay2"
                        >
                          <View className="min-w-0 flex-1">
                            <Text
                              numberOfLines={1}
                              maxFontSizeMultiplier={1.2}
                              className="font-semibold text-[15.5px] text-bear-text"
                            >
                              {row.name}
                            </Text>
                            {row.note ? (
                              <Text
                                numberOfLines={1}
                                maxFontSizeMultiplier={1.2}
                                className="font-sans text-[13px] text-bear-sub2"
                              >
                                {`📝 ${row.note}`}
                              </Text>
                            ) : null}
                            <Text
                              numberOfLines={1}
                              maxFontSizeMultiplier={1.2}
                              className="font-sans text-[13px] text-bear-sub2"
                            >
                              {`${getMeal(row.mealId, customMeals).name} · ${
                                portionLabel(row) ? `${portionLabel(row)} · ` : ''
                              }${formatNum(row.kcal)} ккал`}
                            </Text>
                          </View>
                          <View className="shrink-0 rounded-full bg-bear-accentStrong px-3 py-1">
                            <Text className="font-semibold text-[13.5px]" style={{ color: themeColors.accentOn }}>
                            Добавить
                          </Text>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                  ))}
                  <Pressable
                    onPress={() => setHistModalOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Открыть всю историю приёмов"
                    className="mt-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-bear-overlay py-2 active:bg-bear-overlay2"
                  >
                    <History size={14} color={themeColors.accentSoft} />
                    <Text className="font-semibold text-[14px] text-bear-accentSoft">
                      Открыть всю историю приёмов
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          )}

          {/* плитки способов — один компактный ряд из 6 узких плиток
              (отзыв Кати: прежние крупные блоки 3×2 занимали пол-окна):
              иконка по центру, подпись под ней с подгонкой размера,
              чтобы «Этикетка» и «Галерея» не переносились */}
          <View className="mt-3 flex-row gap-1.5">
            {TILES.map(({ id, label, Icon }) => (
              <Pressable
                key={id}
                onPress={() => onSelect(id)}
                accessibilityRole="button"
                accessibilityLabel={label}
                className="h-[64px] min-w-0 flex-1 overflow-hidden rounded-xl active:opacity-90"
                style={{ backgroundColor: themeColors.accent }}
              >
                <View className="flex-1 items-center justify-center">
                  <Icon size={21} color={themeColors.accentOn} strokeWidth={2} />
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  maxFontSizeMultiplier={1.2}
                  className="pb-1.5 text-center font-bold text-[11px]"
                  style={{ color: themeColors.accentOn }}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* повтор прошлого приёма: тап — весь приём с той же граммовкой */}
          {lastMeal && (
            <Pressable
              onPress={repeatLast}
              accessibilityRole="button"
              accessibilityLabel={`Повторить прошлый приём: ${lastMeal.list.length} блюд(а)`}
              className="mt-2 flex-row items-center justify-center gap-1.5 rounded-2xl border border-bear-line bg-bear-overlay px-3 py-3 active:bg-bear-overlay2"
            >
              <RefreshCcw size={17} color={themeColors.soft} />
              <Text numberOfLines={1} className="font-semibold text-[16.5px] text-bear-text">
                Прошлый раз
              </Text>
            </Pressable>
          )}

          {/* база продуктов — заметнее прежнего (отзыв Кати:
              «крупнее и значок фиолетовый»): фиолетовая иконка и
              покрупнее шрифт, чуть выше строка */}
          <Pressable
            onPress={() => setBaseOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Открыть базу продуктов"
            className="mt-1 flex-row items-center justify-center gap-1.5 py-2.5 active:opacity-60"
          >
            <LayoutGrid size={16} color={themeColors.accentBright} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.2} className="font-semibold text-[15px] text-bear-soft">
              База продуктов · ручной поиск
            </Text>
            <ChevronRight size={14} color={themeColors.accentBright} />
          </Pressable>
        </ScrollView>
      )}

      {/* отдельное окно базы продуктов */}
      <Modal
        visible={baseOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setBaseOpen(false)}
      >
        {/* Клавиатура не съедает список: панель поднимается над ней целиком */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          onLayout={kb.onLayout}
          className="flex-1 justify-end bg-black/60 px-3"
          style={{ paddingBottom: sheetPad }}
        >
          <View className="h-[88%] overflow-hidden rounded-3xl border border-bear-line bg-bear-pop">
            <View className="flex-row items-center justify-between border-b border-bear-line px-5 pb-3 pt-4">
              {/* flex-1: крестик не выталкивается за край */}
              <View className="min-w-0 flex-1 flex-row items-center gap-2">
                <View
                  className="h-9 w-9 items-center justify-center rounded-lg"
                  style={{ backgroundColor: themeColors.accent }}
                >
                  <LayoutGrid size={16} color={themeColors.accentOn} />
                </View>
                <Text className="font-bold text-[20px] text-bear-text">База продуктов</Text>
              </View>
              <ModalClose onPress={() => setBaseOpen(false)} label="Закрыть базу продуктов" />
            </View>
            <View className="min-h-0 flex-1 px-5 pb-4 pt-3">
              <BaseMode mealId={mealId} onPick={pick} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* сохранение текущего приёма как комбо */}
      <Modal
        visible={comboOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setComboOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          onLayout={kb.onLayout}
          className="flex-1 items-center justify-center bg-black/60 px-8"
          style={{ paddingBottom: sheetPad }}
        >
          <View className="w-full rounded-3xl border border-bear-line bg-bear-pop p-5">
            <View className="flex-row items-center justify-between">
              <Text className="font-bold text-[20px] text-bear-text">Сохранить как комбо</Text>
              <Pressable
                onPress={() => setComboOpen(false)}
                accessibilityLabel="Закрыть"
                className="p-1"
              >
                <X hitSlop={10} size={20} color={themeColors.sub} />
              </Pressable>
            </View>
            <Text className="mt-1 font-sans text-[15px] text-bear-sub">
              {`«${mealName}» · ${mealEntries.length} блюд(а) — набор можно будет добавить одним тапом`}
            </Text>
            <Text className="mt-3 font-sans text-[15px] font-semibold uppercase text-bear-sub">
              Название комбо
            </Text>
            <TextInput
              value={comboName}
              onChangeText={setComboName}
              maxLength={40}
              placeholder={`Мой ${mealName.toLowerCase()}`}
              placeholderTextColor={themeColors.dim}
              accessibilityLabel="Название комбо"
              autoFocus
              className="mt-1.5 rounded-2xl border border-bear-line bg-bear-overlay px-4 py-2.5 text-[19px] text-bear-text"
            />
            <Pressable
              onPress={saveCombo}
              accessibilityRole="button"
              accessibilityLabel="Сохранить комбо"
              className="mt-4 rounded-2xl py-3 active:opacity-80"
              style={{ backgroundColor: themeColors.accent }}
            >
              <Text className="text-center font-bold text-[19px]" style={{ color: themeColors.accentOn }}>
                Сохранить комбо
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Форма «Свой продукт» (создание по кнопке под поиском / правка
          из карточки «Мои продукты») — та же, что в «Базе продуктов» */}
      {(ufOpen || ufEdit) && (
        <UserFoodForm
          open
          initial={ufEdit || undefined}
          onClose={() => {
            setUfOpen(false)
            setUfEdit(null)
          }}
        />
      )}

      {/* Полное окно «История приёмов» — из карточки «История» */}
      <HistoryModal visible={histModalOpen} onClose={() => setHistModalOpen(false)} />
    </View>
  )
}
