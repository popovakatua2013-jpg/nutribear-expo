

import { View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { blendHex } from '@/lib/themes'
import { useThemeColors, useThemePlain } from '@/lib/use-theme'

export function GradientTile({
  children,
  radius = 16,
  border = 1,
  className = '',
  style,
  innerStyle,
  accessibilityLabel,
  accessibilityRole,
}) {
  const c = useThemeColors()
  const plain = useThemePlain()

  if (plain) {
    return (
      <View
        style={[
          {
            backgroundColor: c.card2,
            borderRadius: radius,
            borderWidth: 1,
            borderColor: c.line,
          },
          style,
        ]}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole={accessibilityRole}
      >
        <View className={className} style={innerStyle}>
          {children}
        </View>
      </View>
    )
  }

  return (
    <View
      style={[{ position: 'relative' }, style]}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
    >
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        colors={[c.accentBright, c.accent, c.accentBright]}

        style={{ borderRadius: radius, padding: border, flex: 1 }}
      >
        <LinearGradient
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}

          colors={[blendHex(c.card, c.accentBright, 0.2), c.card, c.deep]}
          style={{ borderRadius: Math.max(0, radius - border), flex: 1 }}
        >
          <View className={className} style={innerStyle}>
            {children}
          </View>
        </LinearGradient>
      </LinearGradient>
    </View>
  )
}
