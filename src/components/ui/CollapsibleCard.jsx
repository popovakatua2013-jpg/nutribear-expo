

import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { ChevronDown } from 'lucide-react-native'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { BodyChip } from './BodyChip'
import { useThemeColors, useThemePlain } from '@/lib/use-theme'

export function CollapsibleCard({
  icon,
  title,
  summary,
  right,
  children,
  storageKey,
  accessibilityLabel,
  embedded = false,
}) {
  const themeColors = useThemeColors()
  const stored = useUiPrefsStore((s) => (storageKey ? s.expanded[storageKey] : undefined))
  const setExpanded = useUiPrefsStore((s) => s.setExpanded)
  const [localOpen, setLocalOpen] = useState(false)

  const open = storageKey ? (stored ?? false) : localOpen
  const toggle = () => {
    const next = !open
    if (storageKey) setExpanded(storageKey, next)
    else setLocalOpen(next)
  }

  if (embedded) {
    return <View accessibilityLabel={accessibilityLabel}>{children}</View>
  }

  const plain = useThemePlain()
  const surfaceStyle = plain
    ? {
        backgroundColor: themeColors.card,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: themeColors.accentBorder,
        overflow: 'hidden',
      }
    : {}
  const Surface = plain ? View : LinearGradient
  const surfaceProps = plain
    ? { style: surfaceStyle }
    : {
        start: { x: 0, y: 0 },
        end: { x: 1, y: 1 },
        colors: [themeColors.card, themeColors.deep],
        style: {
          borderRadius: 24,
          borderWidth: 1,
          borderColor: themeColors.accentBorder,
          overflow: 'hidden',
        },
      }
  return (
    <Surface {...surfaceProps} accessibilityLabel={accessibilityLabel}>
      <View className="flex-row items-center">
        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={`${title}${open ? ' — свернуть' : ' — раскрыть'}`}
          className="min-w-0 flex-1 flex-row items-center gap-2.5 px-4 py-3.5 active:opacity-70"
        >
          {icon ? <BodyChip icon={icon} /> : null}
          { }
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className="font-bold text-[20px] tracking-tight text-bear-text"
            >
              {title}
            </Text>
            {summary ? (
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                className="mt-0.5 font-sans text-[13px] text-bear-dim"
              >
                {summary}
              </Text>
            ) : null}
          </View>
          <ChevronDown
            size={20}
            color={themeColors.sub}
            style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}
          />
        </Pressable>
        {right ? <View className="pr-4">{right}</View> : null}
      </View>

      {open && <View className="px-4 pb-4">{children}</View>}
    </Surface>
  )
}
