// Окно «Нутриент · подробнее» (запрос Кати 03.12: «в нутриентах сводка
// за день и за период — сколько не хватает или перебор; тап на блок и
// информация предоставляется»): открывается тапом по плитке нутриента —
// в сводке «Съедено за сегодня» (scope day) и в «Нутриентах» отчётов
// (scope period). Показывает: съедено/норма, сколько НЕ ХВАТАЕТ или
// ПЕРЕБОР (г и % от нормы), калории из этого нутриента и подсказку
// «зачем он и где взять».

import { Modal, Text, View } from 'react-native'
import { Hexagon, Flame, Droplet, Leaf } from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { formatNum } from '@/lib/format'
import { nutrientStatus } from '@/lib/data/bju'
import { useThemeColors } from '@/lib/use-theme'
import { useSheetPad } from '@/lib/useSheetPad'

// Метаданные нутриентов: подпись, иконка и токен цвета темы — те же,
// что в сводке дня и «Нутриентах» отчётов
const META = {
  p: { label: 'Белки', token: 'nutP', Icon: Hexagon, kcalPerG: 4 },
  f: { label: 'Жиры', token: 'nutF', Icon: Flame, kcalPerG: 9 },
  c: { label: 'Углеводы', token: 'nutC', Icon: Droplet, kcalPerG: 4 },
  fib: { label: 'Клетчатка', token: 'nutFib', Icon: Leaf, kcalPerG: 2 },
}

// Зачем нутриент и где брать — подсказка в нижней части окна
const HINTS = {
  p: {
    why: 'Строительный материал для мышц, кожи и иммунитета. В дефиците калорий белок спасает мышцы — потому при «Сушке» его доля выше.',
    sources: 'Где взять: мясо, рыба, яйца, творог, йогурт, бобовые, тофу.',
  },
  f: {
    why: 'Энергия длительного действия, материал гормонов; без жиров не усваиваются витамины A, D, E, K. Норма — не ниже ~20% калорий.',
    sources: 'Где взять: оливковое масло, орехи, авокадо, жирная рыба, яичные желтки.',
  },
  c: {
    why: 'Главное топливо мозга и тренировок. Клетчатка — тоже углевод, поэтому лучше выбирать крупы, овощи и фрукты, а не сахар.',
    sources: 'Где взять: крупы, цельнозерновой хлеб, картофель, фрукты, бобовые.',
  },
  fib: {
    why: 'Пищеварение, сытость и ровный сахар в крови. Норма ВОЗ — 25 г в день: у большинства её не хватает.',
    sources: 'Где взять: овощи, ягоды, цельнозерновой хлеб, отруби, бобовые, орехи.',
  },
}

// Статус к норме (не хватает/перебор) — чистая функция из lib/data/bju.js:
// одна на плитку «Нутриентов» и это окно (тестируется отдельно)

export function NutrientInfoModal({ visible, onClose, nutrientKey, amount = 0, goal = 0, scope = 'day', period = null }) {
  const themeColors = useThemeColors()
  // Отступ от полосы навигации — вся карточка выше системных кнопок
  const sheetPad = useSheetPad()
  const meta = META[nutrientKey]
  if (!meta) return null
  const color = themeColors[meta.token]
  const { Icon } = meta
  const status = nutrientStatus(amount, goal)
  const toneColor = status ? themeColors[status.tone === 'warn' ? 'warn' : status.tone === 'bad' ? 'bad' : 'good'] : color
  const fill = goal > 0 ? Math.min(100, Math.max(0, (amount / goal) * 100)) : 0
  const kcalFrom = Math.round(amount * meta.kcalPerG)
  const isPeriod = scope === 'period'

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* Отступ от полосы навигации — вся карточка выше системных кнопок */}
      <View className="flex-1 justify-end bg-black/60 px-3" style={{ paddingBottom: sheetPad }}>
        <View className="overflow-hidden rounded-3xl border border-bear-line bg-bear-pop">
          {/* Шапка: цветная иконка нутриента + подпись периода */}
          <View className="flex-row items-start justify-between border-b border-bear-line px-5 pb-3 pt-4">
            <View className="min-w-0 flex-1 flex-row items-center gap-2.5 pr-2">
              <View
                className="h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                style={{ backgroundColor: `${color}33` }}
              >
                <Icon size={19} color={color} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-bold text-[20px] leading-tight text-bear-text">{meta.label}</Text>
                <Text className="mt-0.5 font-sans text-[14.5px] leading-tight text-bear-dim">
                  {isPeriod ? 'в среднем за день с записями' : 'за сегодня'}
                </Text>
              </View>
            </View>
            <ModalClose onPress={onClose} />
          </View>

          <View className="px-5 pt-3">
            {/* Крупная строка «съедено / норма» */}
            <Text className="font-extrabold text-[26px] leading-tight text-bear-text">
              {`${formatNum(Math.round(amount * 10) / 10)} / ${formatNum(Math.round(goal))} г`}
            </Text>

            {/* Полоса к норме: доля выполнения, цвет — статус */}
            <View className="mt-2.5 h-2 overflow-hidden rounded-full bg-bear-overlay">
              <View className="h-full rounded-full" style={{ width: `${fill}%`, backgroundColor: toneColor }} />
            </View>

            {/* Сколько не хватает или перебор — главное по запросу Кати */}
            {status ? (
              <View className="mt-2 flex-row items-baseline gap-2">
                <Text className="font-bold text-[16.5px]" style={{ color: toneColor }}>
                  {status.title}
                </Text>
                <Text className="font-sans text-[14.5px] text-bear-dim">{status.sub}</Text>
              </View>
            ) : (
              <Text className="mt-2 font-sans text-[14.5px] text-bear-dim">
                Норма не задана — заполните цель по калориям в «Ещё → Моя цель»
              </Text>
            )}

            {/* Цифры: калории из нутриента; для периода — итог и дни */}
            <View className="mt-3 gap-1.5 rounded-2xl border border-bear-line bg-bear-overlay p-3.5">
              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-[15px] text-bear-sub">
                  {isPeriod ? 'Съедено за день с записями' : 'Съедено за сегодня'}
                </Text>
                <Text className="font-bold text-[15px] text-bear-text">
                  {`${formatNum(Math.round(amount * 10) / 10)} г`}
                </Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-[15px] text-bear-sub">
                  {isPeriod ? 'Норма в день' : 'Норма на день'}
                </Text>
                <Text className="font-bold text-[15px] text-bear-text">
                  {goal > 0 ? `${formatNum(Math.round(goal))} г` : '—'}
                </Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-[15px] text-bear-sub">Калорий из этого нутриента</Text>
                <Text className="font-bold text-[15px] text-bear-text">
                  {`≈ ${formatNum(kcalFrom)} ккал`}
                </Text>
              </View>
              {isPeriod && period ? (
                <View className="flex-row items-center justify-between">
                  <Text className="font-sans text-[15px] text-bear-sub">Дней с едой за период</Text>
                  <Text className="font-bold text-[15px] text-bear-text">
                    {`${formatNum(period.recorded)} из ${formatNum(period.days)}`}
                  </Text>
                </View>
              ) : null}
              {/* Сколько не доели (или перебрали) ЗА ВЕСЬ ПЕРИОД — запрос
                  Кати 05.12: «не видно сколько не доели нутриентов за весь
                  период». Норма на день × дни с едой − съеденное */}
              {isPeriod && period && status && status.tone !== 'good' ? (
                <View className="flex-row items-center justify-between">
                  <Text className="font-sans text-[15px] text-bear-sub">
                    {status.tone === 'warn' ? 'Не хватает за период' : 'Перебор за период'}
                  </Text>
                  <Text
                    className="font-bold text-[15px]"
                    style={{ color: themeColors[status.tone === 'warn' ? 'warn' : 'bad'] }}
                  >
                    {`${status.tone === 'bad' ? '+' : ''}${formatNum(Math.round(Math.abs(goal - amount) * Math.max(0, period.recorded)))} г`}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Подсказка: зачем нутриент и где взять */}
            <View className="mt-3">
              <Text className="font-sans text-[14.5px] leading-relaxed text-bear-sub2">
                {HINTS[nutrientKey]?.why}
              </Text>
              <Text className="mt-1.5 font-sans text-[14.5px] leading-relaxed text-bear-sub2">
                {HINTS[nutrientKey]?.sources}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  )
}
