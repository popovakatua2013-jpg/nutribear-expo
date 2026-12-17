// Экран подтверждения: граммовка выбранной еды и добавление в приём.
// Для распознанного ИИ (фото/голос/открытая база) — кнопка ✏️ «Исправить»:
// окно правки названия/ккал/БЖУ на 100 г, если распознавание ошиблось.
// Комментарий («без масла», «на воде»…) пишется прямо здесь — отзыв
// Кати 20.11: «с возможностью добавить комментарий» (как у конкурента).
// Выбор приёма пищи пилюлями (просьба Кати 07.12: «чтобы рецепт можно
// было записать — выбрать — завтрак, обед, ужин, перекус»): рецепт из
// окна «Рецепты» падает сразу на этот экран, где вкладок приёмов нет —
// раньше всё молча уходило в перекус. Выбор виден и на кнопке —
// «Добавить в „Завтрак“», и в тосте после записи

import { useRef, useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { ChevronLeft, MessageSquare, Pencil, X } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { kcalForPortion, exactPieces } from '@/lib/data/foods'
import { piecesFor, pieceWord } from '@/lib/data/pieces'
import { buildFood } from '@/lib/data/pick'
import { bjuForPortion, bjuLine } from '@/lib/data/bju'
import { formatNum } from '@/lib/format'
import { tapGuard } from '@/lib/tap-guard'
import { useFoodStore } from '@/store/useFoodStore'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { useToast } from '../ui/Toast'
import { GramsPicker } from '../home/GramsPicker'
import { Pills } from '../ui/Pills'
import { MealTabs } from './MealTabs'
import { toBuildItem } from '@/lib/data/to-item'
import { EditAiFoodModal } from './EditAiFoodModal'
import { useThemeColors } from '@/lib/use-theme'


// Что можно править кнопкой ✏️: ИИ, этикетка, Open Food Facts и свои
// продукты ошибаются редко, но поправить под себя можно всегда
const EDITABLE_SOURCES = ['ai', 'off', 'base', 'user', 'label']

export function SelectedFood({ mealId, meal, meals = [], onMealChange, item, dayOff = 0, onDayOffChange, onBack, onClose }) {
  const themeColors = useThemeColors()
  const insets = useSafeAreaInsets()
  const addEntry = useFoodStore((s) => s.addEntry)
  const { toast } = useToast()
  const [grams, setGrams] = useState(() => {
    // Последняя граммовка этого продукта — подставляем сразу (просьба Кати
    // 16.12: повторное добавление молока не должно сбрасывать граммовку)
    const remembered = useUiPrefsStore.getState().lastGrams[item.id]
    return String(remembered || item.defaultGrams || 100)
  })
  const setLastGrams = useUiPrefsStore((s) => s.setLastGrams)
  // Комментарий к записи — показывается в дневнике с 📝 и переносится
  // при повторном добавлении из «Истории»/«Недавних»
  const [note, setNote] = useState('')
  // Защита от двойного тапа: второй тап успевал сработать до перерисовки
  // — в дневнике оказывались дубли (урок из отзывов конкурента, отзыв
  // Елены: «сохраняются сразу три дублирующиеся записи»)
  const addOnce = useRef(tapGuard()).current

  // Рецепты и внешние источники уже в формате kcal100, база — в формате kcal
  const baseItem = item.kcal100 != null ? item : toBuildItem(item)
  const canEdit = EDITABLE_SOURCES.includes(baseItem.source)

  // Черновик правок распознанного (null = показываем как распозналось)
  const [draft, setDraft] = useState(null)
  const [editOpen, setEditOpen] = useState(false)
  const eff = draft ? { ...baseItem, ...draft } : baseItem

  const food = buildFood(eff)
  const gramsNum = Math.max(1, Math.min(2000, Math.round(Number(grams) || 0)))
  const previewKcal = kcalForPortion(food, gramsNum)
  const previewBju = bjuForPortion(food, gramsNum)
  // Штучный учёт (просьба Кати 29.11): сколько ЦЕЛЫХ штук в порции
  // (яйцо 55 г → 110 г = 2 яйца; 100 г = некратно — штук не пишем).
  // pieceGrams/pw пишутся в запись — дневник покажет «2 яйца · 110 г»,
  // повтор из истории и правка веса их сохранят
  const piece = piecesFor(food)
  const piecesNum = piece ? exactPieces({ pieceGrams: piece.grams }, gramsNum) : 0

  // Применяем правки из окна «Исправить блюдо» — предпросмотр пересчитается сам
  function applyEdit(next) {
    setDraft({
      name: next.name,
      kcal100: next.kcal100,
      p: next.p,
      f: next.f,
      c: next.c,
      fib: next.fib, // клетчатка/сахар — для рейтинга питания
      sug: next.sug,
      desc: next.desc,
    })
    // «Порция = выход» из окна правки: чип перенёс выход по составу
    // в грамм порции (отзыв Кати 19.11: «выход блюда один, а порция
    // другая может быть» — теперь их видно и синхронизировать легко)
    if (Number(next.grams) > 0) setGrams(String(Math.round(Number(next.grams))))
    toast({
      title: '✏️ Исправлено',
      description: `${next.name}: ${next.kcal100} ккал / 100 г`,
    })
  }

  function handleAdd() {
    addOnce(() => {
      // Запоминаем граммовку — при следующем открытии этого продукта
      // порция подставится той же (молоко 250 г не придётся выбирать заново)
      setLastGrams(item.id, gramsNum)
      addEntry(
        mealId,
        {
          food,
          grams: gramsNum,
          kcal: previewKcal,
          desc: eff.desc,
          note,
          ...(piecesNum > 0 && piece
            ? { pieceGrams: piece.grams, pieces: piecesNum, pw: piece.w }
            : {}),
        },
        dayOff
      )
      toast({
        title: `${food.name} — в «${meal.name}»`,
        description: `${piecesNum > 0 && piece ? `${piecesNum} ${pieceWord(piecesNum, piece.w)} · ` : ''}${gramsNum} г · ≈${formatNum(previewKcal)} ккал · ${bjuLine(
          previewBju
        )}${dayOff ? ' · записано за вчера' : ''}`,
      })
      onClose()
    })
  }

  return (
    <View className="flex-1">
      <ScrollView contentContainerClassName="px-5 pt-4 pb-4" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Назад к списку"
            className="h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bear-overlay"
          >
            <ChevronLeft size={22} color={themeColors.soft} />
          </Pressable>
          <View className="min-w-0 flex-1">
            <Text numberOfLines={1} className="font-bold text-[21px] text-bear-text">
              {food.name}
            </Text>
            <Text className="font-sans text-[16.5px] leading-snug text-bear-sub">
              {`${food.kcal} ккал / 100 г · Б ${food.p} · Ж ${food.f} · У ${food.c}`}
            </Text>
          </View>
          {canEdit && (
            <Pressable
              onPress={() => setEditOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Исправить распознанное блюдо"
              className="h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bear-overlay active:bg-bear-overlay2"
            >
              <Pencil size={18} color={themeColors.soft} />
            </Pressable>
          )}
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Закрыть"
            className="h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bear-overlay active:bg-bear-overlay2"
          >
            <X size={20} color={themeColors.soft} />
          </Pressable>
        </View>

        {canEdit && (
          <Text className="mt-2 text-[15px] leading-[18px] text-bear-sub">
            Распознал(и) неверно? Нажмите ✏️ — исправьте название, калории и БЖУ
            перед добавлением.
          </Text>
        )}

        {eff.desc ? (
          <Text className="mt-2 rounded-2xl border border-bear-line bg-bear-overlay px-3 py-2 text-[16.5px] leading-[19px] text-bear-sub">
            📝 {eff.desc}
          </Text>
        ) : null}

        {/* Комментарий к записи (отзыв Кати: «с возможностью добавить
            комментарий») — виден в дневнике с 📝, правится в «Изменить
            запись», повторяется вместе с блюдом из «Истории» */}
        <View className="mt-3">
          <Text className="font-sans text-[15px] font-semibold uppercase text-bear-sub">
            Комментарий (необязательно)
          </Text>
          <View className="mt-1.5 h-[42px] flex-row items-center gap-2 rounded-2xl border border-bear-line bg-bear-overlay px-3.5">
            <MessageSquare size={15} color={themeColors.dim} />
            <TextInput
              value={note}
              onChangeText={setNote}
              maxLength={200}
              placeholder="Например: без масла, на воде"
              placeholderTextColor={themeColors.dim}
              accessibilityLabel="Комментарий к записи"
              className="min-w-0 flex-1 py-0 font-sans text-[15.5px] text-bear-text"
              style={{ textAlignVertical: 'center' }}
            />
            {note.length > 0 && (
              <Pressable
                onPress={() => setNote('')}
                accessibilityRole="button"
                accessibilityLabel="Очистить комментарий"
                className="active:opacity-60"
              >
                <X hitSlop={10} size={15} color={themeColors.dim} />
              </Pressable>
            )}
          </View>
        </View>

        <View className="mt-4">
          <GramsPicker grams={grams} onChange={setGrams} food={food} />
        </View>

        <View className="mt-4 rounded-2xl border border-bear-accentBorder bg-bear-accentFaint px-4 py-3">
          <View className="flex-row items-center justify-between">
            <Text className="font-sans text-[16px] text-bear-soft">Итого калорий</Text>
            <Text className="font-extrabold text-[22px] text-white">
              ≈ {formatNum(previewKcal)} <Text className="font-medium text-[16px] text-bear-sub">ккал</Text>
            </Text>
          </View>
          <Text className="mt-1 text-right font-sans text-[15px] text-bear-sub">
            {bjuLine(previewBju)}
          </Text>
        </View>
      </ScrollView>

      <View
        className="border-t border-bear-line p-5 pt-3.5"
        style={{ paddingBottom: 20 + insets.bottom }}
      >
        {/* В какой приём записываем (просьба Кати 07.12): те же вкладки,
            что в шапке окна добавления (MealTabs — равные кнопки одной
            строкой, «Перекус» вместо длинного имени); подпись отдельной
            строкой. Свои перекусы («Перекус 2»…) видны только когда окно
            открыто именно в них — как и в шапке */}
        {meals.length > 1 && onMealChange ? (
          <View className="mb-3">
            <Text className="font-sans text-[15px] text-bear-sub">В какой приём?</Text>
            {/* mt-3 — собственный отступ MealTabs, как в шапке окна */}
            <MealTabs meals={meals} mealId={mealId} onChange={onMealChange} />
          </View>
        ) : null}

        {/* За какой день: выбор из шапки виден и здесь — приём после
            полуночи уходит во вчера, поменять можно прямо перед добавлением */}
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="font-sans text-[15px] text-bear-sub">За какой день?</Text>
          <Pills
            items={[
              { id: 0, label: 'Сегодня' },
              { id: 1, label: 'Вчера' },
            ]}
            value={dayOff}
            onChange={onDayOffChange}
            size="sm"
            accessibilityLabel="День приёма пищи"
          />
        </View>
        <Pressable
          onPress={handleAdd}
          className="rounded-2xl py-3.5 active:opacity-80"
          style={{ backgroundColor: themeColors.accent }}
        >
          <Text className="text-center font-bold text-[19px]" style={{ color: themeColors.accentOn }}>
            {dayOff ? `Добавить за вчера в «${meal.name}»` : `Добавить в «${meal.name}»`}
          </Text>
        </Pressable>
      </View>

      {/* Окно правки распознанного (монтируется только при открытии —
          поля всегда показывают актуальные значения) */}
      {editOpen && (
        <EditAiFoodModal
          open
          onClose={() => setEditOpen(false)}
          item={eff}
          grams={gramsNum}
          onApply={applyEdit}
        />
      )}
    </View>
  )
}
