

import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Text, View } from 'react-native'
import Svg, { Defs, LinearGradient as SvgGradient, Stop, Circle, Path } from 'react-native-svg'
import { Check } from 'lucide-react-native'
import { bmiCategory, fmtDecimal } from '@/lib/data/bmi'
import { bmiTones, withAlpha } from '@/lib/themes'
import { useThemeColors } from '@/lib/use-theme'

const BOX = 100
const RING_D = 84
const C = BOX / 2
const STROKE = 11
const R = (RING_D - STROKE) / 2

const SHORT_LABEL = {
  low: 'Дефицит',
  norm: 'Норма',
  over: 'Лишний вес',
  obese1: 'Ожирение',
  obese2: 'Ожирение',
}

const BMI_MIN = 15
const BMI_MAX = 40
const START_DEG = 262
const SWEEP_DEG = 270

const ZONES = [
  { from: 15, to: 18.5, tone: 'low' },
  { from: 18.5, to: 25, tone: 'norm' },
  { from: 25, to: 30, tone: 'over' },
  { from: 30, to: 40, tone: 'obese1' },
]

const ARC_LEN = 2 * Math.PI * R * (SWEEP_DEG / 360)

const rad = (d) => (d * Math.PI) / 180
const ptOnRing = (deg) => [C + R * Math.sin(rad(deg)), C - R * Math.cos(rad(deg))]
const angleFor = (v) =>
  START_DEG + ((Math.min(BMI_MAX, Math.max(BMI_MIN, v)) - BMI_MIN) / (BMI_MAX - BMI_MIN)) * SWEEP_DEG

const arcPath = (from, to) => {
  const [x1, y1] = ptOnRing(from)
  const [x2, y2] = ptOnRing(to)
  const large = to - from > 180 ? 1 : 0
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

const [SX, SY] = ptOnRing(START_DEG)
const [EX, EY] = ptOnRing(START_DEG + SWEEP_DEG)
const FULL_ARC = `M ${SX.toFixed(2)} ${SY.toFixed(2)} A ${R} ${R} 0 1 1 ${EX.toFixed(2)} ${EY.toFixed(2)}`

const AnimatedPath = Animated.createAnimatedComponent(Path)

export function BmiDonut({ bmi }) {
  const themeColors = useThemeColors()
  const tones = bmiTones(themeColors)
  const cat = bmiCategory(bmi)
  const tone = tones[cat.id] || tones.norm
  const target = Math.min(BMI_MAX, Math.max(BMI_MIN, bmi || BMI_MIN))
  const targetFrac = (target - BMI_MIN) / (BMI_MAX - BMI_MIN)

  const arcVal = useRef(new Animated.Value(0)).current
  const numVal = useRef(new Animated.Value(BMI_MIN)).current
  const [num, setNum] = useState(BMI_MIN)
  const firstRun = useRef(true)

  useEffect(() => {
    const sub = numVal.addListener(({ value }) => setNum(value))
    return () => numVal.removeListener(sub)
  }, [numVal])

  const pulseVal = useRef(new Animated.Value(0)).current
  const pulseLoop = useRef(null)

  useEffect(() => () => pulseLoop.current?.stop(), [])

  useEffect(() => {
    const dur = firstRun.current ? 1400 : 700
    firstRun.current = false
    Animated.parallel([
      Animated.timing(arcVal, {
        toValue: targetFrac,
        duration: dur,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(numVal, {
        toValue: target,
        duration: dur,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {

      if (!finished || pulseLoop.current) return
      pulseLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseVal, {
            toValue: 1,
            duration: 950,

            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
          Animated.timing(pulseVal, {
            toValue: 0,
            duration: 950,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
        ])
      )
      pulseLoop.current.start()
    })
  }, [target, targetFrac, arcVal, numVal, pulseVal])

  const dashOffset = arcVal.interpolate({
    inputRange: [0, 1],
    outputRange: [ARC_LEN, ARC_LEN * (1 - targetFrac)],
  })
  const brightOpacity = pulseVal.interpolate({ inputRange: [0, 1], outputRange: [1, 0.78] })
  const glowOpacity = pulseVal.interpolate({ inputRange: [0, 1], outputRange: [0.22, 0.4] })

  const [kx, ky] = ptOnRing(angleFor(target))

  return (
    <View className="items-center">
      <View style={{ width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={BOX} height={BOX} style={{ position: 'absolute' }}>
          <Defs>
            <SvgGradient id="nbsRing" x1="0" y1="0" x2="1" y2="1">
              { }
              <Stop offset="0" stopColor={themeColors.accentBright} />
              <Stop offset="1" stopColor={themeColors.accent} />
            </SvgGradient>
          </Defs>

          { }
          <Circle
            cx={C}
            cy={C}
            r={R}
            stroke="url(#nbsRing)"
            strokeOpacity={0.16}
            strokeWidth={26}
            fill="none"
          />
          { }
          <Circle cx={C} cy={C} r={R} stroke={themeColors.line} strokeWidth={STROKE} fill="none" />

          { }
          {ZONES.map((z) => (
            <Path
              key={z.tone}
              d={arcPath(angleFor(z.from), angleFor(z.to))}
              stroke={tones[z.tone]}
              strokeOpacity={0.4}
              strokeWidth={STROKE}
              fill="none"
            />
          ))}

          { }
          <AnimatedPath
            d={FULL_ARC}
            stroke="url(#nbsRing)"
            strokeOpacity={glowOpacity}
            strokeWidth={STROKE + 6}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={ARC_LEN}
            strokeDashoffset={dashOffset}
          />
          { }
          <AnimatedPath
            d={FULL_ARC}
            stroke="url(#nbsRing)"
            strokeOpacity={brightOpacity}
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={ARC_LEN}
            strokeDashoffset={dashOffset}
          />
          { }
          <Circle
            cx={kx}
            cy={ky}
            r={5.5}
            fill={themeColors.accentBright}
            stroke={themeColors.text}
            strokeWidth={2}
          />
        </Svg>

        { }
        <Text
          maxFontSizeMultiplier={1.1}
          className="font-extrabold text-[22px] leading-none tracking-tight text-bear-text"
        >
          {fmtDecimal(num)}
        </Text>
      </View>

      { }
      <View
        className="mt-1 flex-row items-center gap-[4px] rounded-full px-2 py-[3px]"
        style={{ backgroundColor: withAlpha(tone, 0.15) }}
      >
        <Text
          maxFontSizeMultiplier={1.1}
          numberOfLines={1}
          className="font-bold text-[11.5px] leading-none"
          style={{ color: tone }}
        >
          {SHORT_LABEL[cat.id] || cat.label}
        </Text>
        { }
        <View
          className="h-[14px] w-[14px] items-center justify-center rounded-full"
          style={{ backgroundColor: tone }}
        >
          <Check size={11} color={themeColors.card} strokeWidth={3.6} />
        </View>
      </View>
    </View>
  )
}
