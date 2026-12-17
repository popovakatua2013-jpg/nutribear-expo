

import { Pressable, Text, View } from 'react-native'
import { Check } from 'lucide-react-native'
import { calendarCols, disciplineCells, weekdayLetterRu } from '@/lib/data/reports'
import { useThemeColors } from '@/lib/use-theme'
import { withAlpha } from '@/lib/themes'

export function DisciplineCalendar({ rows, goals, onPickDay }) {
  const themeColors = useThemeColors()

  const cells = disciplineCells(rows, rows?.[rows.length - 1]?.key || '', goals)
  const cols = calendarCols(cells.length)
  const showWeekdays = cells.length > 0 && cells.length <= 7

  const grid = []
  for (let i = 0; i < cells.length; i += cols) grid.push(cells.slice(i, i + cols))

  return (
    <View accessibilityLabel="Календарь дисциплины" className="mt-3">
      { }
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
                { }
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
                { }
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
