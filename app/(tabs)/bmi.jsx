

import { useEffect, useRef, useState } from 'react'
import { DeviceEventEmitter, Pressable, ScrollView, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChartColumn, ChevronRight, Scale, ShieldCheck } from 'lucide-react-native'
import { useProfileStore } from '@/store/useProfileStore'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { calcBmi, bmiCategory, normStreakWeeks } from '@/lib/data/bmi'
import { SoftGlow } from '@/components/ui/SoftGlow'
import { BmiDonut } from '@/components/bmi/BmiDonut'
import { BmiLegend } from '@/components/bmi/BmiLegend'
import { BmiAdvice } from '@/components/bmi/BmiAdvice'
import { BmiCalculator } from '@/components/bmi/BmiCalculator'
import { WeightCard } from '@/components/bmi/WeightCard'
import { MeasurementsCard } from '@/components/bmi/MeasurementsCard'
import { TipOfDay } from '@/components/bmi/TipOfDay'
import { ProgressPhotos } from '@/components/bmi/ProgressPhotos'
import { AdviceModal } from '@/components/bmi/AdviceCard'
import { NormCongrats } from '@/components/bmi/NormCongrats'
import { WeightNudge } from '@/components/bmi/WeightNudge'
import { StreakHistoryModal } from '@/components/bmi/StreakHistoryModal'
import { consumeScrollToWeight } from '@/lib/navEvents'
import { AiChat } from '@/components/home/AiChat'
import { useThemeColors } from '@/lib/use-theme'

function NavPill({ label, icon, chevron, onPress, accessibilityLabel }) {
  const themeColors = useThemeColors()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      className="flex-row items-center gap-1 rounded-full border px-2 py-[7px] active:opacity-70"
      style={{ backgroundColor: themeColors.accentFaint, borderColor: themeColors.line }}
    >
      {icon}
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} className="font-semibold text-[15px] text-bear-bright">
        {label}
      </Text>
      {chevron}
    </Pressable>
  )
}

export default function BmiScreen() {
  const themeColors = useThemeColors()
  const insets = useSafeAreaInsets()
  const heightCm = useProfileStore((s) => s.heightCm)
  const weightKg = useProfileStore((s) => s.weightKg)
  const weights = useProfileStore((s) => s.weights)
  const haptics = useUiPrefsStore((s) => s.haptics)

  const adviceHidden = useUiPrefsStore((s) => s.bmiAdviceHidden)
  const setBmiAdviceHidden = useUiPrefsStore((s) => s.setBmiAdviceHidden)
  const [detailsOpen, setDetailsOpen] = useState(false)

  const [detailsCatId, setDetailsCatId] = useState(null)

  const bmi = calcBmi(weightKg, heightCm)

  const normWeeks = normStreakWeeks(weightKg, weights, heightCm)

  const openDetails = (catId = null) => {
    if (haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
    setDetailsCatId(catId)
    setDetailsOpen(true)
  }

  const lastBmiCat = useProfileStore((s) => s.lastBmiCat)
  const setLastBmiCat = useProfileStore((s) => s.setLastBmiCat)
  const [congratsOpen, setCongratsOpen] = useState(false)

  const [streakOpen, setStreakOpen] = useState(false)
  const [hydrated, setHydrated] = useState(useProfileStore.persist.hasHydrated())

  useEffect(() => {
    const unsub = useProfileStore.persist.onFinishHydration(() => setHydrated(true))
    return unsub
  }, [])

  const curCatId = bmiCategory(bmi).id
  useEffect(() => {
    if (!hydrated || !bmi) return
    if (lastBmiCat == null) {

      setLastBmiCat(curCatId)
      return
    }
    if (lastBmiCat !== curCatId) {
      if (curCatId === 'norm') setCongratsOpen(true)
      setLastBmiCat(curCatId)
    }
  }, [hydrated, bmi, lastBmiCat, curCatId, setLastBmiCat])

  const scrollRef = useRef(null)
  const weightY = useRef(0)
  const adviceY = useRef(0)

  const scrollToWeight = () => {
    DeviceEventEmitter.emit('nutribear/expand-weight-section')
    setTimeout(
      () => scrollRef.current?.scrollTo({ y: Math.max(0, weightY.current - 8), animated: true }),
      350
    )
  }

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('nutribear/goto-weight-chart', () =>
      setTimeout(scrollToWeight, 350)
    )
    if (consumeScrollToWeight()) setTimeout(scrollToWeight, 600)
    return () => sub.remove()

  }, [])

  return (
    <View className="flex-1 bg-bear-bg">
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          gap: 20,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        { }
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 4, paddingRight: 8 }}
          accessibilityLabel="Разделы: ИМТ и динамика веса"
        >
          <NavPill
            label="Динамика"
            icon={<ChartColumn size={14} color={themeColors.accentBright} />}
            onPress={scrollToWeight}
            accessibilityLabel="Перейти к динамике веса"
          />
          { }
          <View
            accessibilityLabel="ИМТ и состав тела — текущий раздел"
            accessibilityState={{ selected: true }}
            className="overflow-hidden rounded-full"
            style={{
              shadowColor: themeColors.accent,
              shadowOpacity: 0.55,
              shadowRadius: 12,
            }}
          >
            <LinearGradient
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              colors={[themeColors.accentBright, themeColors.accent]}
              style={{ paddingHorizontal: 9, paddingVertical: 7 }}
            >
              <View className="flex-row items-center gap-1">
                <Scale size={15} color={themeColors.accentOn} />
                <Text numberOfLines={1} maxFontSizeMultiplier={1.2} className="font-bold text-[15px]" style={{ color: themeColors.accentOn }}>
                  ИМТ и состав тела
                </Text>
              </View>
            </LinearGradient>
          </View>
          <NavPill
            label="Подробнее"
            chevron={<ChevronRight size={14} color={themeColors.sub} />}
            onPress={() => openDetails(null)}
            accessibilityLabel="Подробнее о категориях и рекомендациях"
          />
        </ScrollView>

        { }
        <View accessibilityLabel="ИМТ и состав тела">
          { }
          <SoftGlow id="nbsGlowTR" w={250} h={200} peak={0.32} color={themeColors.accent} style={{ top: -28, right: -55 }} />
          <SoftGlow id="nbsGlowR" w={180} h={260} peak={0.18} color={themeColors.accent} style={{ top: 90, right: -44 }} />
          <View className="gap-2.5">
            <View className="flex-row items-center gap-2">
              { }
              <View className="items-center gap-1.5">
                <Pressable
                  onPress={() => openDetails(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Что означает твой ИМТ — открыть подробности"
                  className="shrink-0 active:opacity-80"
                >
                  <BmiDonut bmi={bmi} />
                </Pressable>
                {normWeeks >= 1 && (
                  <Pressable
                    onPress={() => {
                      if (haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
                      setStreakOpen(true)
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`В норме ${normWeeks} недель — открыть историю ИМТ по неделям`}
                    className="flex-row items-center gap-1 rounded-full px-2.5 py-1 active:opacity-70"
                    style={{
                      backgroundColor: themeColors.accentFaint,
                      borderColor: themeColors.accentBorder,
                      borderWidth: 1,
                    }}
                  >
                    <ShieldCheck size={15} color={themeColors.accentBright} />
                    <Text
                      maxFontSizeMultiplier={1.1}
                      numberOfLines={1}
                      className="font-bold text-[15px]"
                      style={{ color: themeColors.accentBright }}
                    >
                      {`В норме ${normWeeks} нед.`}
                    </Text>
                  </Pressable>
                )}
              </View>
              <View className="min-w-0 flex-1" style={{ minWidth: 96 }}>
                <BmiLegend bmi={bmi} onRowPress={openDetails} />
              </View>
            </View>
          </View>
        </View>

        { }
        {adviceHidden ? null : (
          <View
            onLayout={(e) => {
              adviceY.current = e.nativeEvent.layout.y
            }}
          >
            <BmiAdvice bmi={bmi} onDetails={() => openDetails(null)} weightKg={weightKg} heightCm={heightCm} />
          </View>
        )}

        { }
        <BmiCalculator />

        { }
        <View
          onLayout={(e) => {
            weightY.current = e.nativeEvent.layout.y
          }}
        >
          <WeightNudge />
          <WeightCard />
        </View>

        { }
        <MeasurementsCard />

        { }
        <TipOfDay />

        <ProgressPhotos />
      </ScrollView>

      <AdviceModal
        bmi={bmi}
        catId={detailsCatId}
        weightKg={weightKg}
        heightCm={heightCm}
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        onRecommendations={() => {
          setDetailsOpen(false)

          setBmiAdviceHidden(false)
          setTimeout(
            () =>
              scrollRef.current?.scrollTo({
                y: Math.max(0, adviceY.current - 8),
                animated: true,
              }),
            350
          )
        }}
      />

      { }
      <NormCongrats open={congratsOpen} onClose={() => setCongratsOpen(false)} bmi={bmi} />

      { }
      <StreakHistoryModal
        open={streakOpen}
        onClose={() => setStreakOpen(false)}
        weightKg={weightKg}
        weights={weights}
        heightCm={heightCm}
      />

      { }
      <AiChat />
    </View>
  )
}
