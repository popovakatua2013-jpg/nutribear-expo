

import { Pressable, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Lock } from 'lucide-react-native'
import { useThemeColors } from '@/lib/use-theme'

export function Pills({ items, value, onChange, size = 'sm', accessibilityLabel, color }) {
  const themeColors = useThemeColors()

  const pad = size === 'sm' ? { box: 'px-2.5 py-1.5', text: 'text-[15px]' } : { box: 'px-3 py-1.5', text: 'text-[16px]' }

  const grad = color
    ? [color, `${color}99`]
    : [themeColors.accentBright, themeColors.accent]
  const ink = themeColors.accentOn

  return (
    <View className="flex-row flex-wrap gap-1.5" accessibilityLabel={accessibilityLabel}>
      {items.map((it) => {
        const active = it.id === value
        const locked = !!it.disabled
        const pill = (
          <View
            className={`flex-row items-center gap-1 ${pad.box}`}
            style={locked ? { borderWidth: 1, borderColor: themeColors.accentBorder } : null}
          >
            {locked && <Lock size={11} color={active ? ink : themeColors.dim} />}
            <Text
              className={`${pad.text} font-semibold ${active ? '' : 'text-bear-dim'}`}
              style={active ? { color: ink } : null}
            >
              {it.label}
            </Text>
          </View>
        )
        return (
          <Pressable
            key={it.id}
            onPress={() => {
              if (!locked) onChange(it.id)
            }}
            accessibilityLabel={`${accessibilityLabel ? accessibilityLabel + ' ' : ''}${it.label}${locked ? ' — пока недоступно' : ''}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active, disabled: locked }}
            className="overflow-hidden rounded-full"
          >
            {active ? (
              <LinearGradient
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                colors={it.color ? [it.color, `${it.color}99`] : grad}
              >
                {pill}
              </LinearGradient>
            ) : (
              <View className="bg-bear-accentFaint">{pill}</View>
            )}
          </Pressable>
        )
      })}
    </View>
  )
}
