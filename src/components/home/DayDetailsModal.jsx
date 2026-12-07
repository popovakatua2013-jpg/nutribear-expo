// Сводка дня по тапу на клетку календаря: вес, калории против цели,
// шаги, вода, тренировки, сон. Строку «Опыт» убрали (просьба Кати
// 08.12: «зачем тут опыт?» — геймификация была видна только здесь и
// смысла для неё не несла; xp в данных сохраняется, но не показывается).
// Кнопка «Закрыть» закреплена внизу окна — видна всегда, даже когда
// список строк не влезает на небольшом экране (крестик в шапке тоже
// остался). Прокручивается только список строк.

import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import ModalClose from '../ui/ModalClose'

import { formatNum } from '@/lib/format'
import { fmtSleep } from '@/lib/data/sleep'
import { dayData, dayStatus } from '@/lib/data/calendar'
import { dayKeyOf } from '@/store/useHistoryStore'
import { useThemeColors } from '@/lib/use-theme'
import { useSheetPad } from '@/lib/useSheetPad'


const MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]
const WD = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота']

function Row({ icon, label, value, tone }) {
  return (
    <View className="flex-row items-center justify-between border-b border-bear-line py-2.5">
      <Text className="font-medium text-[17.5px] text-bear-sub">
        {icon} {label}
      </Text>
      <Text className={`font-bold text-[17.5px] ${tone || 'text-bear-text'}`}>{value}</Text>
    </View>
  )
}

export function DayDetailsModal({ open, onClose, dayKey, history, goals, weights }) {
  const themeColors = useThemeColors()
  // Отступ от полосы навигации: закреплённая «Закрыть» не под системными
  // кнопками (скрин Кати 07.12)
  const sheetPad = useSheetPad()
  const d = dayData(history, dayKey, null)
  const status = dayStatus(d, goals.kcal)
  // Взвешивания хранятся с ISO-датой (UTC): сравнение по локальному
  // ключу дня — ночная запись (00:00–03:00) попадает в свой день,
  // а не в предыдущий
  const weight = (weights || []).find((w) => {
    const t = new Date(w.date)
    return !Number.isNaN(t.getTime()) && dayKeyOf(t) === dayKey
  })
  const empty = !d.kcal && !d.steps && !d.waterMl && !d.burned && !d.sleepMin && !weight

  const dt = dayKey ? new Date(`${dayKey}T00:00:00`) : null
  const title = dt ? `${dt.getDate()} ${MONTHS[dt.getMonth()]} · ${WD[dt.getDay()]}` : ''

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60 px-3" style={{ paddingBottom: sheetPad }}>
        <View className="max-h-[85%] overflow-hidden rounded-3xl border border-bear-line bg-bear-pop">
          {/* Шапка */}
          <View className="flex-row items-center justify-between border-b border-bear-line px-5 pb-3 pt-4">
            <View className="flex-1">
              <Text className="font-bold text-[20px] text-bear-text">{title}</Text>
            </View>
            <ModalClose onPress={onClose} label="Закрыть сводку дня" />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ flexShrink: 1 }}>
            <View className="px-5 pb-4 pt-1">
              {empty ? (
                <Text className="py-6 text-center font-sans text-[17.5px] leading-relaxed text-bear-sub">
                  Записей в этот день нет.{'\n'}
                  Как только что-то добавите — здесь появится сводка.
                </Text>
              ) : (
                <View>
                  <Row
                    icon="⚖️"
                    label="Вес"
                    value={weight ? `${weight.kg} кг` : '—'}
                  />
                  <Row
                    icon="🍽️"
                    label="Калории (цель — текущая)"
                    value={`${formatNum(d.kcal)} / ${formatNum(goals.kcal)}`}
                    tone={status === 'over' ? 'text-rose-400' : status === 'ok' ? 'text-emerald-400' : 'text-bear-text'}
                  />
                  <Row icon="👟" label="Шаги" value={formatNum(d.steps)} />
                  <Row icon="💧" label="Вода" value={`${formatNum(d.waterMl)} мл`} />
                  <Row
                    icon="🏋️"
                    label="Сожжено на тренировках"
                    value={d.burned ? `+${formatNum(d.burned)} ккал` : '—'}
                  />
                  {/* Сон за ночь этого дня (день пробуждения): «—» — ночей
                      не записано, как у остальных строк */}
                  <Row icon="😴" label="Сон" value={d.sleepMin ? fmtSleep(d.sleepMin) : '—'} />
                  {/* Строку «Опыт» убрали (просьба Кати 08.12: «зачем тут
                      опыт?») — игра не была видна больше нигде */}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Закрыть — закреплено внизу: на небольшом экране кнопка
              не прячется за краем вместе со списком строк */}
          <View className="border-t border-bear-line px-5 pb-4 pt-3">
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Закрыть сводку дня"
              className="items-center rounded-2xl bg-bear-card2 py-3 active:opacity-70"
            >
              <Text className="font-bold text-[17.5px] text-bear-text">Закрыть</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}