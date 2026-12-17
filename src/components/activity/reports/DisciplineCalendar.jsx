// Календарь дисциплины — ЗАЛИВКА ПО ПРОЦЕНТУ (уточнение Кати 09.12:
// «день выполнен полностью — весь квадрат заполнен цветом по теме,
// выполнено на 50% — квадрат заполнен цветом темы на 50%»: так она
// представляла «строгое заполнение»). Клетка = один день периода:
//   • день ВЁЛСЯ (есть любая запись) — клетка с бледной подложкой
//     акцента, у которой СНИЗУ ВВЕРХ поднимается заливка цветом темы
//     на долю dayGoalsPct (доля применимых целей дня, 0…1):
//       – заливка 100% — день выполнен (done, все цели достигнуты,
//         та же формула, что у чипа «выполнено X/Y · Z%») — вся клетка
//         акцент с белой галочкой;
//       – 0 < заливка < 100% — частичная заливка без значка: высота
//         сама показывает, сколько целей взято;
//       – заливка 0% (записи были, ни одна цель не взята) — БЕЛЫЙ
//         прочерк, как раньше;
//   • день пропущен (записей нет) — бледный bad-фон с БЕЛЫМ КРЕСТИКОМ
//     (X) — отличим от «вёлся без целей» (скрин Кати 08.12).
// Сегодняшний день обведён рамкой. Разметка: 7 дней — одна строка с
// буквами дней недели над клетками, 30 — по 6 в ряду, 90 — по 10.
// Тап по клетке — сводка дня (предложение Кати 07.12): готовое окно
// DayDetailsModal. Пустой день тоже открывается. Текстовой легенды под
// календарём больше нет (просьба Кати 09.12: «удали все подсказки») —
// состояния читаются по заливке; для голосового доступа у каждой
// клетки есть accessibilityLabel с процентом

import { Pressable, Text, View } from 'react-native'
import { Check } from 'lucide-react-native'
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
            // Пропущенный день — НЕЙТРАЛЬНЫЙ серый кружок (предложение
            // 16.12: красный крестик читался как «ошибка» и демотивировал
            // в первую неделю; серый — «ещё не было записей», без вины)
            if (!c.logged) {
              return (
                <Pressable
                  key={c.key}
                  onPress={onPickDay ? () => onPickDay(c.key) : undefined}
                  disabled={!onPickDay}
                  hitSlop={3}
                  accessibilityRole="button"
                  accessibilityLabel={`${c.d} числа: день пропущен${c.today ? ', сегодня' : ''} — открыть сводку дня`}
                  className="min-w-0 flex-1 items-center justify-center rounded-[9px] active:opacity-60"
                  style={[
                    {
                      aspectRatio: 1,
                      overflow: 'hidden',
                      backgroundColor: withAlpha(themeColors.sub, 0.10),
                      borderWidth: 1.5,
                      borderColor: withAlpha(themeColors.sub, c.today ? 0.55 : 0.22),
                    },
                  ]}
                >
                  <View
                    pointerEvents="none"
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: withAlpha(themeColors.sub, 0.45),
                    }}
                  />
                </Pressable>
              )
            }

            // Вёлся: подложка бледного акцента + заливка цветом темы
            // снизу вверх на долю pct (50% целей — полквадрата). Заливка
            // — акцент темы (сегодня — ярчайший accentBright), как у
            // полосы выполнения над календарём
            const pct = Math.max(0, Math.min(1, c.pct || 0))
            const fillDone = pct >= 1
            const fillColor = c.today ? themeColors.accentBright : themeColors.accent
            const stateLabel = fillDone
              ? 'день выполнен'
              : pct > 0
                ? `выполнено ${Math.round(pct * 100)}% целей`
                : 'записи есть, цели не выполнены'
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
                style={[
                  {
                    aspectRatio: 1,
                    overflow: 'hidden',
                    backgroundColor: withAlpha(themeColors.accent, 0.14),
                    borderWidth: 1.5,
                    borderColor: withAlpha(themeColors.accent, c.today ? 0.7 : 0.35),
                  },
                ]}
              >
                {/* Заливка дня цветом темы: снизу на pct высоты клетки;
                    у выполненного дня (100%) — вся клетка. Позиция
                    bottom:0 — квадрат «наполняется», как стакан */}
                <View
                  pointerEvents="none"
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: `${pct * 100}%`,
                    backgroundColor: fillColor,
                  }}
                />
                {/* Значки поверх заливки: галочка — день выполнен
                    (все цели взяты), белый прочерк — записи были, но ни
                    одна цель не достигнута; частичная заливка — значка
                    нет, высоту заливки видно без подписи */}
                {fillDone ? (
                  <Check size={13} color="#FFFFFF" strokeWidth={3.2} />
                ) : pct <= 0 ? (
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
                ) : null}
              </Pressable>
            )
          })}
        </View>
      ))}
    </View>
  )
}
