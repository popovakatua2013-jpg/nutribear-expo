// Календарь дисциплины — просит Катя 07.12: «в дисциплине не хватает
// сводки календаря… если день успешный заполняется, если нет — что
// день пропущен» + правка того же дня: «если выполнено — маленькая
// белая галочка, если нет — прочерк белый» (как в стандартных
// трекерах привычек). Клетка = один день периода: заполненная акцентом
// темы с белой галочкой, если в день была любая запись (шаги, еда,
// вода, тренировка, сон — те же правила, что у счётчика «дней с
// записями»), пропущенный — бледный bad-фон с БЕЛЫМ прочерком.
// Сегодняшний день обведён рамкой. Разметка: 7 дней — одна строка с
// буквами дней недели над клетками, 30 — по 6 в ряду, 90 — по 10
// (клетка ≈30dp — влезает на узкий экран 361dp).

import { Text, View } from 'react-native'
import { Check } from 'lucide-react-native'
import { calendarCols, disciplineCells, weekdayLetterRu } from '@/lib/data/reports'
import { useThemeColors } from '@/lib/use-theme'
import { withAlpha } from '@/lib/themes'

export function DisciplineCalendar({ rows }) {
  const themeColors = useThemeColors()
  // Последняя строка истории — сегодня (контракт history()): её ключ
  // обводит клетку рамкой «сегодня»
  const cells = disciplineCells(rows, rows?.[rows.length - 1]?.key || '')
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
            const style = c.logged
              ? {
                  backgroundColor: c.today ? themeColors.accentBright : themeColors.accent,
                  borderWidth: 1.5,
                  borderColor: c.today
                    ? withAlpha(themeColors.accentOn, 0.6)
                    : 'transparent',
                }
              : {
                  backgroundColor: withAlpha(themeColors.bad, 0.1),
                  borderWidth: 1.5,
                  borderColor: withAlpha(themeColors.bad, c.today ? 0.8 : 0.4),
                }
            return (
              <View
                key={c.key}
                accessibilityLabel={`${c.d} числа: ${c.logged ? 'день с записями' : 'день пропущен'}${c.today ? ', сегодня' : ''}`}
                className="min-w-0 flex-1 items-center justify-center rounded-[9px]"
                style={[{ aspectRatio: 1 }, style]}
              >
                {/* Белая галочка — день с записями; белый прочерк —
                    пропущен (просьба Кати 07.12) */}
                {c.logged ? (
                  <Check size={13} color="#FFFFFF" strokeWidth={3.2} />
                ) : (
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
                )}
              </View>
            )
          })}
        </View>
      ))}

      {/* Легенда отметок: короткая строка под сеткой */}
      <Text className="mt-1 px-1 font-sans text-[10.5px] leading-snug text-bear-sub">
        Галочка — день с записями, прочерк — день пропущен; рамка — сегодня
      </Text>
    </View>
  )
}
