// Модалка добавления блюда: выбор приёма пищи и способа добавления.
// В хабе — скруглённое поле поиска и отдельное окно базы продуктов.
// Тело монтируется с key = mealId — состояние поиска сбрасывается само.
// Под вкладками приёмов — две пилюли с иконками «Сегодня / Вчера»
// (как на референс-скриншоте): приём после полуночи уходит во вчера,
// а не в чужой день. Подсказка под заголовком удалена по запросу —
// плитки говорят сами за себя.
// Во время активного поиска шапка сжимается в одну строку «Запись в
// „Обед“» (вкладки приёмов и дни прячутся), а окно раскрывается на всю
// высоту — иначе при открытой клавиатуре списку результатов доставалась
// нулевая высота (отзыв Кати 21.11: «строка поиска вообще ничего не ищет»)

import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { Calendar, ChevronDown, ChevronLeft, Clock } from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'
import { useSheetPad } from '@/lib/useSheetPad'
import { MealTabs } from './MealTabs'
import { AddHub } from './AddHub'
import { BaseMode } from './BaseMode'
import { BarcodeMode } from './BarcodeMode'
import { LabelMode } from './LabelMode'
import { PhotoMode } from './PhotoMode'
import { VoiceMode } from './VoiceMode'
import { SelectedFood } from './SelectedFood'
import { MEALS } from '@/lib/data/meals'
import { useFoodStore } from '@/store/useFoodStore'
import { useThemeColors } from '@/lib/use-theme'


// Пилюля выбора дня с иконкой и шевроном — как на референс-скриншоте:
// календарь «Сегодня», часы «Вчера»; активная подсвечена фиолетовым
function DayPill({ active, icon: Icon, label, onPress }) {
  const themeColors = useThemeColors()
  const tint = active ? themeColors.accentSoft : themeColors.dim
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`Записать за: ${label}`}
      className={`flex-row items-center gap-1.5 rounded-full border px-3.5 py-2 active:opacity-80 ${
        active ? 'border-bear-accentBorder bg-bear-accentFaint3' : 'border-bear-line bg-bear-overlay'
      }`}
    >
      <Icon size={15} color={tint} />
      <Text
        className={`font-semibold text-[14.5px] ${active ? 'text-bear-text' : 'text-bear-sub'}`}
      >
        {label}
      </Text>
      <ChevronDown size={14} color={tint} />
    </Pressable>
  )
}

export function AddFoodModal({ open, onClose, mealId, onMealIdChange, initialPick = null, onPickConsumed = () => {} }) {
  const themeColors = useThemeColors()
  const insets = useSafeAreaInsets()
  // Клавиатура не накрывает окно на Android: собственное окно Modal не
  // ужмётся системой само (edge-to-edge) — нижний отступ считает
  // useKeyboardGuard, как в «Записать вес». Прежний KeyboardAvoidingView
  // с behavior="height" внутри Modal на Android не срабатывал — поле
  // описания тарелки оставалось под клавиатурой (скрин Кати 09.12)
  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  const customMeals = useFoodStore((s) => s.customMeals)
  // Базовые приёмы; свои перекусы («Перекус 2», «Перекус 3»…) в пилюли
  // НЕ добавляем (отзыв Кати: «Перекус 2 встаёт криво — если можно, туда
  // не добавлять перекус 2, 3, 4 и т.д.») — пять пилюль в строке
  // ломали вёрстку, а запись в свои перекусы и так идёт через «+» их
  // секции на Главной. Исключение: если окно открыто ЦЕЛЬНО в свой
  // перекус (тап по «+» его секции) — показываем его одной пилюлей,
  // чтобы цель записи была видна
  const selectedCustom = customMeals.find((m) => m.id === mealId)
  const meals = selectedCustom
    ? [...MEALS, { id: selectedCustom.id, name: selectedCustom.name, short: selectedCustom.name }]
    : MEALS
  const [mode, setMode] = useState('hub')
  const [picked, setPicked] = useState(null)
  // Поиск активен (в строке есть текст): AddHub сообщает через колбэк —
  // шапка сжимается, окно раскрывается на всю высоту, список результатов
  // виден над клавиатурой
  const [searching, setSearching] = useState(false)
  // За какой день записываем: 0 = сегодня, 1 = вчера. Выбор действует
  // на все способы добавления из этого окна (чипы, комбо, быстрая
  // запись, подтверждение порции); при закрытии сбрасывается на сегодня
  const [dayOff, setDayOff] = useState(0)

  const meal = meals.find((m) => m.id === mealId) || meals[0]

  // Рецепт, выбранный в отдельном окне «Рецепты» («Записать»): окно
  // добавления открывается сразу на экране порции этого рецепта
  useEffect(() => {
    if (open && initialPick) {
      setPicked(initialPick)
      onPickConsumed()
    }
  }, [open, initialPick, onPickConsumed])

  function close() {
    setMode('hub')
    setPicked(null)
    setDayOff(0)
    onClose()
  }

  function back() {
    setMode('hub')
    setPicked(null)
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      {/* Клавиатура не накрывает окно: iOS — behavior="padding", Android —
          ручной отступ из useKeyboardGuard (окно Modal само не ужмётся) */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={kb.onLayout}
        className="flex-1 justify-end bg-black/60 px-3"
        style={{ paddingBottom: sheetPad }}
      >
        <View
          className={`overflow-hidden rounded-3xl border border-bear-line bg-bear-pop ${
            searching ? 'h-full' : 'h-[85%]'
          }`}
          // Полноэкранный режим (поиск) начинается ниже «шторы» телефона:
          // без отступа шапка с крестиком уходила под вырез/статус-бар
          // (отзыв Кати 28.11: «штора телефона мешает»)
          style={searching ? { paddingTop: insets.top } : undefined}
        >
          {picked ? (
            <SelectedFood
              key={picked.name}
              mealId={mealId}
              meal={meal}
              // Список приёмов + смена прямо на экране порции (просьба
              // Кати 07.12: «чтобы рецепт можно было записать — выбрать —
              // завтрак, обед, ужин, перекус»): рецепт из окна «Рецепты»
              // попадает на этот экран, минуя вкладки шапки, — без
              // пилюль выбор приёма был бы невозможен. meal пересчитается
              // сам — кнопка и тост всегда называют выбранный приём
              meals={meals}
              onMealChange={onMealIdChange}
              item={picked}
              dayOff={dayOff}
              onDayOffChange={setDayOff}
              onBack={back}
              onClose={close}
            />
          ) : (
            <>
              {/* Заголовок + вкладки приёмов */}
              <View className="border-b border-bear-line px-5 pb-3 pt-4">
                <View className="flex-row items-center justify-between">
                  <View className="min-w-0 flex-1 pr-2">
                    <Text className="font-bold text-[20px] text-bear-text">
                      Добавить приём пищи
                    </Text>
                  </View>
                  <ModalClose onPress={close} />
                </View>
                {searching ? (
                  // Во время поиска вкладки приёмов прячем: каждая dp на счету,
                  // пока открыта клавиатура; место записи видно компактной строкой
                  <Text
                    numberOfLines={1}
                    className="mt-1.5 font-sans text-[14.5px] text-bear-sub"
                  >
                    {`Запись в «${meal.name}» · ${dayOff ? 'вчера' : 'сегодня'}`}
                  </Text>
                ) : (
                  <MealTabs meals={meals} mealId={mealId} onChange={onMealIdChange} />
                )}

                {/* За какой день записываем: две пилюли с иконками (календарь
                    «Сегодня», часы «Вчера») — как на референс-скриншоте.
                    Действует на все способы ниже, на экране порции выбор
                    можно поменять */}
                {!searching && (
                  <View className="mt-2.5 flex-row items-center gap-2">
                    <DayPill
                      active={dayOff === 0}
                      icon={Calendar}
                      label="Сегодня"
                      onPress={() => setDayOff(0)}
                    />
                    <DayPill
                      active={dayOff === 1}
                      icon={Clock}
                      label="Вчера"
                      onPress={() => setDayOff(1)}
                    />
                  </View>
                )}
              </View>

              {/* Тело: хаб способов / выбранный режим */}
              <View className="min-h-0 flex-1 px-5 pb-4 pt-3">
                {mode !== 'hub' && (
                  <Pressable
                    onPress={() => setMode('hub')}
                    accessibilityRole="button"
                    className="mb-3 flex-row items-center gap-1 self-start"
                  >
                    <ChevronLeft size={18} color={themeColors.sub} />
                    <Text className="font-semibold text-[16.5px] text-bear-sub">
                      Все способы
                    </Text>
                  </Pressable>
                )}

                {mode === 'hub' && (
                  <AddHub
                    mealId={mealId}
                    dayOff={dayOff}
                    onPick={setPicked}
                    onSelect={setMode}
                    /* Без этого пропа «сжатый режим» поиска был мёртвым
                       кодом: searching всегда false, шапка оставалась
                       полной, окно h-[85%], и при открытой клавиатуре
                       списку результатов доставалась нулевая высота
                       (отзыв Кати 21.11 16:38, скрины: «Каша», «Батон»,
                       «Чай» — между «Свой продукт» и «Ручной поиск» пусто) */
                    onSearchActiveChange={setSearching}
                  />
                )}
                {mode === 'barcode' && <BarcodeMode onPick={setPicked} onSwitchLabel={() => setMode('label')} />}
                {mode === 'scan' && <PhotoMode source="camera" onPick={setPicked} />}
                {mode === 'voice' && (
                  /* dayOff/mealName/onClose — для закреплённой кнопки
                     «Добавить всё» (отзыв Кати 27.11: «текст распознает,
                     но отсутствует кнопка добавить»): весь распознанный
                     список записывается одним тапом, окно закрывается */
                  <VoiceMode onPick={setPicked} mealId={mealId} mealName={meal?.name || ''} dayOff={dayOff} onClose={close} />
                )}
                {mode === 'gallery' && <PhotoMode source="library" onPick={setPicked} />}
                {mode === 'label' && <LabelMode onPick={setPicked} />}
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
