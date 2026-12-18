

import { View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { withAlpha } from '@/lib/themes'
import { useThemeColors, useThemePlain } from '@/lib/use-theme'

const HALOS = [
  { inset: 8, alpha: 0.55 },
  { inset: 18, alpha: 0.32 },
  { inset: 32, alpha: 0.16 },
]

export function NeonCard({
  children,
  radius = 24,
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
            backgroundColor: c.card,
            borderRadius: radius,
            borderWidth: 1,
            borderColor: c.accentBorder,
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
      { }
      {HALOS.map(({ inset, alpha }) => (
        <LinearGradient
          key={inset}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          colors={[withAlpha(c.accentBright, alpha), withAlpha(c.accent, alpha)]}
          style={{
            position: 'absolute',
            top: -inset,
            left: -inset,
            right: -inset,
            bottom: -inset,
            borderRadius: radius + inset,
          }}
        />
      ))}
      { }
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        colors={[c.accentBright, c.accent, c.accentBright]}

        style={{ borderRadius: radius, padding: border, flex: 1 }}
      >
        <LinearGradient
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          colors={[withAlpha(c.accent, 0.12), c.card, c.deep]}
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
