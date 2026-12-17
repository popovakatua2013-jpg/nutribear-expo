

import { Pressable, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import {
  Check,
  Dumbbell,
  Droplets,
  Flame,
  Footprints,
} from 'lucide-react-native'
import { formatNum } from '@/lib/format'
import { formatLiters } from '@/lib/data/reports'
import { useThemeColors } from '@/lib/use-theme'
import { GradientTile } from '../ui/GradientTile'

function FitLine({ className, maxFontSizeMultiplier = 1.25, style, children }) {
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.8}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      className={className}
      style={style}
    >
      {children}
    </Text>
  )
}

function StatCard({ colors, Icon, LabelIcon, label, value, sub, foot, onPress, onLongPress, longHint }) {
  const Root = onPress || onLongPress ? Pressable : View
  return (
    <Root
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={450}
      accessibilityRole={onPress || onLongPress ? 'button' : undefined}
      accessibilityLabel={
        onLongPress && !onPress
          ? `${label}. ${longHint || 'Долгий тап — изменить цель'}`
          : onPress
            ? `Открыть: ${label}`
            : undefined
      }
      className={`min-w-0 flex-1 ${onPress || onLongPress ? 'active:opacity-80' : ''}`}
    >
      <GradientTile radius={16} className="items-center px-1.5 pb-2.5 pt-2">
      { }
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
        className="font-sans text-[10px] leading-tight text-bear-sub2"
      >
        Сегодня
      </Text>

      { }
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        colors={colors.icon}
        style={{
          width: 38,
          height: 38,
          borderRadius: 19,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 6,
        }}
      >
        <Icon size={20} color="#FFFFFF" strokeWidth={2.2} />
      </LinearGradient>

      { }
      <FitLine
        maxFontSizeMultiplier={1.2}
        className="mt-2 text-center font-extrabold text-[23px] leading-tight tracking-tight text-bear-text"
      >
        {value}
      </FitLine>
      <FitLine
        maxFontSizeMultiplier={1.15}
        className="mt-0.5 text-center font-sans text-[11.5px] leading-tight text-bear-dim"
      >
        {sub}
      </FitLine>

      { }
      <View className="mt-2 w-full flex-row items-center justify-center gap-1">
        {LabelIcon ? (
          <LabelIcon size={12} color={colors.tint} strokeWidth={2.2} />
        ) : null}
        <FitLine
          maxFontSizeMultiplier={1.15}
          className="min-w-0 shrink text-center font-semibold text-[12.5px] text-bear-soft"
        >
          {label}
        </FitLine>
      </View>

      { }
      {foot}
      </GradientTile>
    </Root>
  )
}

function Foot({ tone = 'muted', children }) {

  const themeColors = useThemeColors()
  const map = {
    good: { dot: themeColors.good, text: themeColors.good },
    warn: { dot: themeColors.bad, text: themeColors.bad },
    accent: { dot: themeColors.accentBright, text: themeColors.accentBright },
    sky: { dot: themeColors.accentSoft, text: themeColors.accentSoft },
    muted: { dot: themeColors.dim, text: themeColors.sub2 },
  }
  const t = map[tone] || map.muted
  return (
    <View className="mt-2 w-full flex-row items-center gap-1 rounded-full bg-bear-overlay px-1 py-1">
      <View className="h-3 w-3 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: t.dot }}>
        <Check size={8} color={themeColors.bg} strokeWidth={3.5} />
      </View>
      <FitLine maxFontSizeMultiplier={1.15} className="min-w-0 flex-1 font-bold text-[11px]" style={{ color: t.text }}>
        {children}
      </FitLine>
    </View>
  )
}

export function ActivityStats({
  steps, burned, minutes, minutesGoal, minutesPct, waterPct, waterMl,
  stepsGoal, waterGoalMl, burnGoal, onEditBurnGoal,
  onOpenWater, onEditWaterGoal,
  onOpenStepsInput,
  onOpenActivity,
}) {
  const themeColors = useThemeColors()

  const stepsLeft = stepsGoal - steps
  const stepsFoot = stepsGoal > 0 ? (
    steps > stepsGoal ? (
      <Foot tone="good">сверх +{formatNum(steps - stepsGoal)}</Foot>
    ) : steps === stepsGoal ? (
      <Foot tone="good">цель достигнута</Foot>
    ) : (
      <Foot tone="accent">осталось {formatNum(stepsLeft)}</Foot>
    )
  ) : (
    <Foot>цель не задана</Foot>
  )

  const minutesDone = minutesGoal > 0 && minutes >= minutesGoal
  const minutesFoot = (
    <View className="mt-2 w-full flex-row items-center gap-1 rounded-full bg-bear-overlay px-1 py-1">
      <View
        className="h-3 w-3 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: minutesDone ? themeColors.good : themeColors.accent }}
      >
        <Check size={8} color={themeColors.bg} strokeWidth={3.5} />
      </View>
      <FitLine
        maxFontSizeMultiplier={1.15}
        className="min-w-0 flex-1 font-bold text-[11px]"
        style={{
          color: minutesGoal > 0
            ? minutesDone ? themeColors.good : themeColors.accent
            : themeColors.sub2,
        }}
      >
        {minutesGoal > 0 ? `${minutesPct}% от цели` : 'цель не задана'}
      </FitLine>
    </View>
  )

  const waterLeft = waterGoalMl - waterMl
  const waterFoot = waterGoalMl > 0 ? (
    waterMl > waterGoalMl ? (
      <Foot tone="sky">сверх +{formatNum(waterMl - waterGoalMl)} мл</Foot>
    ) : waterMl === waterGoalMl ? (
      <Foot tone="good">цель достигнута</Foot>
    ) : (
      <Foot tone="sky">осталось {formatNum(waterLeft)} мл</Foot>
    )
  ) : (
    <Foot>цель не задана</Foot>
  )

  const cards = [
    {

      colors: {
        border: 'border-bear-accentBorder',
        icon: [themeColors.accentBright, themeColors.accent],
        tint: themeColors.accentBright,
      },
      Icon: Footprints,
      LabelIcon: Footprints,
      label: 'Шаги сегодня',
      value: formatNum(steps),
      sub: `/ ${formatNum(stepsGoal)}`,
      foot: stepsFoot,
      onPress: onOpenStepsInput,
    },
    {
      colors: {
        border: 'border-bear-accentBorder',
        icon: [themeColors.accentSoft, themeColors.accent],
        tint: themeColors.accentSoft,
      },
      Icon: Droplets,
      LabelIcon: Droplets,
      label: 'Вода',
      value: `${waterPct}%`,
      sub: `из ${formatLiters(waterGoalMl)} · ${formatNum(waterMl)} мл`,
      foot: waterFoot,
      onPress: onOpenWater,
      onLongPress: onEditWaterGoal,
    },
    {
      colors: {

        border: 'border-bear-accentBorder',

        icon: [themeColors.accentBright, themeColors.accent],
        tint: themeColors.accentBright,
      },
      Icon: Dumbbell,
      LabelIcon: Flame,
      label: 'Активность',
      value: `${minutes} мин`,
      sub: `из ${formatNum(minutesGoal)} мин`,

      foot: minutesFoot,

      onPress: onOpenActivity,
      onLongPress: onEditBurnGoal,
      longHint: 'Долгий тап — изменить цель сжигания',
    },
  ]

  return (
    <View className="flex-row gap-2">
      {cards.map((c) => <StatCard key={c.label} {...c} />)}
    </View>
  )
}
