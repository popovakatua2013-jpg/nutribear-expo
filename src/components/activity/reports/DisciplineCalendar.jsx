// Календарь дисциплины — СТРОГИЙ зачёт (просьба Кати 08.12: «сделать
// строгое заполнение… выполнено/не выполнено на сколько процентов» —
// раньше галочкой отмечался день с ЛЮБОЙ записью). Клетка = один день
// периода, три состояния:
//   • день ВЫПОЛНЕН (done — все применимые цели достигнуты: шаги, вода,
//     калории в пределах нормы, сожжённые — формула dayGoalsMet в
//     reports.js, та же, что у чипа «выполнено X/Y · Z%») — заполненная
//     акцентом клетки с белой галочкой;
//   • записи были, но цели не достигнуты (logged без done) — бледная
//     клетка акцента с БЕЛЫМ прочерком;
//   • день пропущен (записей нет) — бледный bad-фон с БЕЛЫМ КРЕСТИКОМ
//     (прочерк у «пропущен» не различался с «вёлся» — скрин Кати 08.12).
// Сегодняшний день обведён рамкой. Разметка: 7 дней — одна строка с
// буквами дней недели над клетками, 30 — по 6 в ряду, 90 — по 10.
// Тап по клетке — сводка дня (предложение Кати 07.12): открывается
// готовое окно DayDetailsModal. Пустой день тоже открывается

import { Pressable, Text, View } from 'react-native'
import { Check, X } from 'lucide-react-native'
import { calendarCols, disciplineCells, weekdayLetterRu } from '@/lib/data/reports'
import { useThemeColors } from '@/lib/use-theme'
import { withAlpha } from '@/lib/themes'

export function DisciplineCalendar({ rows, goals, onPickDay }) {
  const themeColors = useThemeColors()
  // Последняя строка истории — сегодня (контракт history()): её ключ
  // обводит клетку рамкой «сегодня»
  const cells = disciplineCells(rows, rows?.[rows.length - 1]?.key || '', goals)
  const cols = calendarCols(cells.length)
  const showWeekdays = cells.length > 0 && cells.length <= 7

  // Разбивка на ряды: строка = flex-ряд равных клеток (flex-1 в ряду,
  // aspectRatio 1 — клетка квадратная на любой ширине экрана)
  const grid = []
  for (let i = 0; i < cells.length; i += cols) grid.push(cells.slice(i, i + cols))

  return (
    <View accessibilityLabel="Календарь дисциплины" className="mt-3">
      {/* Буквы дней недели — только у однострочной недели (у 30/90
          клеток много, подписи превратились бы в шум) */}
      {showWeekdays && (
        <View className="mb-1 flex-row gap-[4px]">
          {cells.map((c) => (
            <Text
              key={`w-${c.key}`}
              className="min-w-0 flex-1 text-center font-sans text-[9.5px] text-bear-sub"
            >
              {weekdayLetterRu(c.key)}
            </Text>
          ))}
        </View>
      )}

      {grid.map((row, ri) => (
        <View key={ri} className="mb-[4px] flex-row gap-[4px]">
          {row.map((c) => {
            // Три состояния клетки (строгий зачёт 08.12): выполнен —
            // акцент + галочка; записи были без целей — бледный акцент
            // + прочерк; пропущен — бледный bad + прочерк
            const style = c.done
              ? {
                  backgroundColor: c.today ? themeColors.accentBright : themeColors.accent,
                  borderWidth: 1.5,
                  borderColor: c.today
                    ? withAlpha(themeColors.accentOn, 0.6)
                    : 'transparent',
                }
              : c.logged
                ? {
                    backgroundColor: withAlpha(themeColors.accent, 0.18),
                    borderWidth: 1.5,
                    borderColor: withAlpha(themeColors.accent, c.today ? 0.7 : 0.35),
                  }
                : {
                    backgroundColor: withAlpha(themeColors.bad, 0.1),
                    borderWidth: 1.5,
                    borderColor: withAlpha(themeColors.bad, c.today ? 0.8 : 0.4),
                  }
            const stateLabel = c.done
              ? 'день выполнен'
              : c.logged
                ? 'записи есть, цели не выполнены'
                : 'день пропущен'
            return (
              <Pressable
                key={c.key}
                // Тап по клетке — сводка дня (предложение Кати 07.12);
                // hitSlop чуть увеличивает зону тапа у мелких клеток 90-дневки
                onPress={onPickDay ? () => onPickDay(c.key) : undefined}
                disabled={!onPickDay}
                hitSlop={3}
                accessibilityRole="button"
                accessibilityLabel={`${c.d} числа: ${stateLabel}${c.today ? ', сегодня' : ''} — открыть сводку дня`}
                className="min-w-0 flex-1 items-center justify-center rounded-[9px] active:opacity-60"
                style={[{ aspectRatio: 1 }, style]}
              >
                {/* Белая галочка — день выполнен (цели достигнуты);
                    белый прочерк — вёлся без целей; белый крестик —
                    пропущен (раньше прочерк был и у «вёлся», и у
                    «пропущен» — состояния не различались на глаз,
                    скрин Кати 08.12: «веду дневник, а тут всё прочерками») */}
                {c.done ? (
                  <Check size={13} color="#FFFFFF" strokeWidth={3.2} />
                ) : c.logged ? (
                  <View
                    pointerEvents="none"
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={{
                      width: 10,
                      height: 2,
                      borderRadius: 1,
                      backgroundColor: 'rgba(255,255,255,0.92)',
                    }}
                  />
                ) : (
                  <X size={13} color="#FFFFFF" strokeWidth={3.2} />
                )}
              </Pressable>
            )
          })}
        </View>
      ))}

      {/* Легенда отметок: три состояния + как открыть сводку */}
      <Text className="mt-1 px-1 font-sans text-[10.5px] leading-snug text-bear-sub">
        Галочка — день выполнен (цели достигнуты), прочерк — записи были без целей, крестик — день пропущен; рамка — сегодня. Тап по клетке — сводка дня
      </Text>
    </View>
  )
}
