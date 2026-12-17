

import { Pressable, Text, View } from 'react-native'
import { useThemeColors } from '@/lib/use-theme'

export function MealTabs({ meals, mealId, onChange }) {
  const themeColors = useThemeColors()

  const dense = meals.length > 4

  return (
    <View
      className={`mt-3 flex-row ${dense ? 'gap-1' : 'gap-1.5'}`}
      accessibilityRole="tablist"
    >
      {meals.map((m) => {
        const active = m.id === mealId
        return (
          <Pressable
            key={m.id}
            onPress={() => onChange(m.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className={`min-w-0 flex-1 items-center rounded-xl ${dense ? 'px-0.5 py-2' : 'px-1 py-2.5'} ${
              active ? '' : 'border border-bear-line bg-bear-overlay'
            }`}
            style={active ? { backgroundColor: themeColors.accent, color: themeColors.accentOn } : null}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              className={`font-semibold ${dense ? 'text-[13px]' : 'text-[15px]'} ${
                active ? '' : 'text-bear-sub'
              }`}
            >
              {m.short || m.name}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
