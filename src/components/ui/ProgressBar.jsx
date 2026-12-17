

import { View } from 'react-native'
import { useThemeColors } from '@/lib/use-theme'

export function ProgressBar({ pct = 0, h = 6, tone = 'grad', color }) {
  const themeColors = useThemeColors()
  const w = Math.max(0, Math.min(100, pct))
  const bg =
    color ||
    (tone === 'emerald' ? themeColors.good : tone === 'amber' ? themeColors.warn : themeColors.accent)
  return (
    <View
      accessibilityRole="progressbar"
      className="overflow-hidden rounded-full"
      style={{ height: h, backgroundColor: themeColors.line }}
    >
      <View className="h-full rounded-full" style={{ width: `${w}%`, backgroundColor: bg }} />
    </View>
  )
}
