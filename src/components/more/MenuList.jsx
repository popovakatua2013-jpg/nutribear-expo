

import { Children, cloneElement, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ChevronRight } from 'lucide-react-native'
import { hapticFeedback } from '@/lib/haptics'
import { NeonCard } from '../ui/NeonCard'
import { useThemeColors, useThemePlain } from '@/lib/use-theme'

export function MenuGroup({ title, icon: Icon, children }) {
  const items = Children.toArray(children)
  const themeColors = useThemeColors()
  const plain = useThemePlain()
  return (
    <View className="gap-2">
      {title ? (
        plain ? (
          <Text
            maxFontSizeMultiplier={1.2}
            accessibilityRole="header"
            className="px-1.5 font-bold text-[12.5px] text-bear-dim"
          >
            {title}
          </Text>
        ) : (
          <View className="flex-row items-center gap-2 px-1.5">
            {Icon ? (
              <Icon size={15} color={themeColors.accent} strokeWidth={2.4} />
            ) : null}
            <Text
              maxFontSizeMultiplier={1.2}
              accessibilityRole="header"
              className="font-bold text-[12.5px] text-bear-dim"
            >
              {title}
            </Text>
            <View
              className="h-px flex-1"
              style={{ backgroundColor: themeColors.accentBorder }}
            />
          </View>
        )
      ) : null}
      <NeonCard>
        {items.map((child, i) =>
          i === 0 ? child : cloneElement(child, { bordered: true })
        )}
      </NeonCard>
    </View>
  )
}

export function MiniToggle({ value, onChange, label }) {
  const themeColors = useThemeColors()
  return (
    <Pressable
      onPress={() => {
        hapticFeedback('selection')
        onChange(!value)
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      hitSlop={6}
      className="h-[22px] w-[40px] shrink-0 justify-center rounded-full"
      style={{
        backgroundColor: value ? themeColors.accent : themeColors.overlay2,
        alignItems: value ? 'flex-end' : 'flex-start',
        paddingHorizontal: 2,
      }}
    >
      <View
        className="h-[18px] w-[18px] rounded-full"
        style={{ backgroundColor: value ? themeColors.accentOn : '#FFFFFF' }}
      />
    </Pressable>
  )
}

export function PillPicker({ options, value, onChange, accessibilityLabel }) {
  const themeColors = useThemeColors()
  return (
    <View accessibilityLabel={accessibilityLabel} className="flex-row flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.key === value
        return (
          <Pressable
            key={String(o.key)}
            onPress={() => {
              hapticFeedback('selection')
              onChange(o.key)
            }}
            accessibilityRole="button"
            accessibilityLabel={o.a11y || o.label}
            accessibilityState={{ selected: active }}
            className={`rounded-full px-3 py-1.5 active:opacity-70 ${active ? '' : 'bg-bear-overlay'}`}
            style={active ? { backgroundColor: themeColors.accent } : null}
          >
            <Text
              maxFontSizeMultiplier={1.1}
              className={`font-semibold text-[14.5px] ${active ? '' : 'text-bear-sub'}`} style={active ? { color: themeColors.accentOn } : null}
            >
              {o.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function MenuRow({
  icon,
  iconBg,
  title,
  value,
  children,
  onPress,
  toggle,
  accessibilityLabel,
  bordered = false,
  open: openProp,
  onOpenChange,
}) {
  const themeColors = useThemeColors()
  const [openLocal, setOpenLocal] = useState(false)
  const open = openProp !== undefined ? openProp : openLocal
  const setOpen = (v) => {
    if (openProp === undefined) setOpenLocal(v)
    onOpenChange?.(v)
  }

  const handlePress = toggle
    ? () => {
        hapticFeedback('selection')
        toggle.onChange(!toggle.value)
      }
    : onPress
      ? onPress
      : () => {
          hapticFeedback('light')
          setOpen(!open)
        }

  const valueInline =
    !toggle && value != null && String(value).length > 0 && title.length + String(value).length <= 26

  return (
    <View accessibilityLabel={accessibilityLabel || title} className={bordered ? 'border-t border-bear-accentBorder' : ''}>
      <Pressable
        onPress={handlePress}
        accessibilityRole={toggle ? 'switch' : 'button'}
        accessibilityState={toggle ? { checked: toggle.value } : onPress ? undefined : { expanded: open }}
        accessibilityLabel={
          toggle
            ? accessibilityLabel || title
            : onPress
              ? title
              : open
                ? `Свернуть: ${title}`
                : `Раскрыть: ${title}`
        }
        className="min-w-0 flex-row items-center gap-3 px-4 py-3 active:opacity-70"
      >
        { }
        <View
          className="h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[13px]"
          style={{ backgroundColor: iconBg || themeColors.overlay }}
        >
          <Text className="text-[18px]">{icon}</Text>
        </View>

        { }
        <View
          className="min-w-0"
          style={{ flexGrow: 1, flexShrink: 1, flexBasis: 'auto' }}
        >
          <Text
            maxFontSizeMultiplier={1.1}
            className="font-bold text-[16.5px] text-bear-text"
          >
            {title}
          </Text>
          {!valueInline && !toggle && value ? (
            <Text
              maxFontSizeMultiplier={1.1}
              className="mt-0.5 font-sans text-[13px] leading-[16px] text-bear-dim"
            >
              {value}
            </Text>
          ) : null}
        </View>

        {toggle ? (
          <MiniToggle value={toggle.value} onChange={toggle.onChange} label={toggle.label || title} />
        ) : (
          <>
            { }
            {valueInline && value ? (
              <Text
                numberOfLines={2}
                maxFontSizeMultiplier={1.1}
                className="font-sans text-[13.5px] text-bear-dim"
                style={{ flexShrink: 1, maxWidth: '55%', textAlign: 'right' }}
              >
                {value}
              </Text>
            ) : null}

            <ChevronRight
              size={17}
              color={themeColors.sub}
              style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}
            />
          </>
        )}
      </Pressable>

      {open && children != null && <View className="px-4 pb-4">{children}</View>}
    </View>
  )
}
