

import { cloneElement } from 'react'
import { View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useThemeColors, useThemePlain } from '@/lib/use-theme'

export function BodyChip({ icon, size = 28 }) {
  const c = useThemeColors()
  const plain = useThemePlain()
  const glyph = cloneElement(icon, {
    color: c.accentOn,
    size: Math.round(size * 0.55),
  })
  const box = {
    width: size,
    height: size,
    borderRadius: Math.round(size * 0.36),
    overflow: 'hidden',
  }

  if (plain) {
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[box, { backgroundColor: c.nutP, alignItems: 'center', justifyContent: 'center' }]}
      >
        {glyph}
      </View>
    )
  }
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={box}
    >
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        colors={[c.accentBright, c.accent]}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        {glyph}
      </LinearGradient>
    </View>
  )
}
