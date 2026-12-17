

import { useEffect, useRef, useState } from 'react'
import { Modal, Pressable, Text, TextInput, View } from 'react-native'
import { Calculator, Check, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { LinearGradient } from 'expo-linear-gradient'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useProfileStore } from '@/store/useProfileStore'
import { useOnboardingStore } from '@/store/useOnboardingStore'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { useToast } from '../ui/Toast'
import { NeonCard } from '../ui/NeonCard'
import {
  calcBmi,
  bmiCategory,
  healthyRange,
  fmtDecimal,
  TDEE_LEVELS,
  tdeeMult,
  bmrMifflin,
  tdeeKcal,
  idealWeightDevine,
  bodyFatPercent,
  bodyFatLevel,
  tdeeExplainer,
} from '@/lib/data/bmi'
import { useThemeColors } from '@/lib/use-theme'

const parseNum = (v) => Number(String(v).trim().replace(',', '.'))

export function BmiCalculator() {
  const themeColors = useThemeColors()
  const profileSex = useProfileStore((s) => s.sex)
  const profileAge = useProfileStore((s) => s.age)
  const profileHeight = useProfileStore((s) => s.heightCm)
  const profileWeight = useProfileStore((s) => s.weightKg)
  const profileActivity = useProfileStore((s) => s.activityId)
  const setProfile = useProfileStore((s) => s.setProfile)
  const addWeight = useProfileStore((s) => s.addWeight)
  const { toast } = useToast()

  const [sex, setSex] = useState(profileSex)
  const [age, setAge] = useState(String(profileAge))
  const [height, setHeight] = useState(String(profileHeight))
  const [weight, setWeight] = useState(String(profileWeight))
  const [activityId, setActivityId] = useState(profileActivity)
  const [showResult, setShowResult] = useState(false)

  const [open, setOpen] = useState(false)

  const [actOpen, setActOpen] = useState(false)

  const [hintOpen, setHintOpen] = useState(false)
  const haptics = useUiPrefsStore((s) => s.haptics)
  const insets = useSafeAreaInsets()

  const currentLevel = TDEE_LEVELS.find((l) => l.id === activityId) || null

  function pickActivity(id) {
    setActivityId(id)
    setActOpen(false)
    if (haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
  }

  const synced = useRef(false)
  useEffect(() => {
    if (synced.current) return
    const trySync = () => {
      if (synced.current) return
      if (!useProfileStore.persist.hasHydrated()) return
      if (!useOnboardingStore.persist.hasHydrated()) return
      synced.current = true
      const p = useProfileStore.getState()
      if (p.hasBio) return
      const ob = useOnboardingStore.getState()
      if (ob.status !== 'done') return
      const a = ob.answers || {}
      const patch = { hasBio: true }
      if (a.sex === 'female' || a.sex === 'male') patch.sex = a.sex
      const ageNum = Number(a.age)
      if (Number.isFinite(ageNum) && ageNum >= 10 && ageNum <= 90) patch.age = ageNum
      if (TDEE_LEVELS.some((l) => l.id === a.activity)) patch.activityId = a.activity
      p.setProfile(patch)
    }
    const unsubs = [
      useProfileStore.persist.onFinishHydration(trySync),
      useOnboardingStore.persist.onFinishHydration(trySync),
    ]
    trySync()
    return () => unsubs.forEach((u) => u())
  }, [])

  useEffect(() => {
    setSex(profileSex)
    setAge(String(profileAge))
    setHeight(String(profileHeight))
    setWeight(String(profileWeight))
    setActivityId(profileActivity)
  }, [profileSex, profileAge, profileHeight, profileWeight, profileActivity])

  const ageNum = Math.round(parseNum(age))
  const hNum = parseNum(height)
  const wNum = Math.round(parseNum(weight) * 10) / 10
  const valid =
    Number.isFinite(ageNum) && ageNum >= 10 && ageNum <= 90 &&
    Number.isFinite(hNum) && hNum >= 80 && hNum <= 250 &&
    Number.isFinite(wNum) && wNum >= 25 && wNum <= 300

  const bmi = valid ? calcBmi(wNum, hNum) : 0
  const cat = bmiCategory(bmi || 0)
  const hr = healthyRange(hNum)
  const ideal = idealWeightDevine(sex, hNum)
  const bmr = bmrMifflin(sex, ageNum, hNum, wNum)
  const tdee = tdeeKcal(bmr, tdeeMult(activityId))
  const fatPct = bodyFatPercent(bmi, ageNum, sex)

  const fatLevel = bodyFatLevel(fatPct, sex)

  function handleCalc() {
    if (!valid) {
      toast({
        title: '⚠️ Проверьте данные',
        description: 'Возраст 10–90 лет, рост 80–250 см, вес 25–300 кг',
      })
      return
    }
    setShowResult(true)
    const weightChanged = wNum !== profileWeight
    if (weightChanged) addWeight(wNum)
    setProfile({ sex, age: ageNum, heightCm: Math.round(hNum), activityId, hasBio: true })
    toast(
      weightChanged
        ? {
            title: '✅ Данные сохранены',
            description: `${fmtDecimal(wNum)} кг · ИМТ обновлён`,
          }
        : { title: '✅ Данные сохранены', description: 'Профиль обновлён — ИМТ пересчитан' }
    )
  }

  return (

    <NeonCard accessibilityLabel="Калькулятор ИМТ" className="p-4">
      { }
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={open ? 'Свернуть калькулятор ИМТ' : 'Развернуть калькулятор ИМТ'}
        className="flex-row items-center gap-2.5 active:opacity-80"
      >
        <View
          className="h-9 w-9 items-center justify-center rounded-xl border"
          style={{ backgroundColor: themeColors.accentFaint, borderColor: themeColors.accentBorder }}
        >
          <Calculator size={19} color={themeColors.accentSoft} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-bold text-[20.5px] tracking-tight text-bear-text">
            Калькулятор ИМТ
          </Text>
          <Text maxFontSizeMultiplier={1.2} className="font-sans text-[15px] text-bear-dim">
            Узнай свой индекс массы тела
          </Text>
        </View>
        <View className="shrink-0 rounded-full p-1.5" style={{ backgroundColor: themeColors.accentFaint }}>
          {open ? (
            <ChevronUp size={18} color={themeColors.accentSoft} />
          ) : (
            <ChevronDown size={18} color={themeColors.accentSoft} />
          )}
        </View>
      </Pressable>

      { }
      {open && (
      <View className="mt-3">
        { }
          <View className="flex-row gap-2">
            {[['female', '♀', 'Женский'], ['male', '♂', 'Мужской']].map(([id, glyph, label]) => {
              const active = sex === id
              return (
                <Pressable
                  key={id}
                  onPress={() => setSex(id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={label}
                  className="min-w-0 flex-1 overflow-hidden rounded-full border"
                  style={{ borderColor: active ? 'rgba(255,255,255,0)' : themeColors.line }}
                >
                  {active ? (
                    <LinearGradient start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}>
                      <View className="flex-row items-center justify-center gap-1.5 py-2.5">
                        <Text className="text-[17.5px]" style={{ color: themeColors.accentOn }}>{glyph}</Text>
                        <Text className="font-bold text-[17px]" style={{ color: themeColors.accentOn }}>{label}</Text>
                      </View>
                    </LinearGradient>
                  ) : (
                    <View className="flex-row items-center justify-center gap-1.5 bg-bear-card2 py-2.5">
                      <Text className="text-[17.5px] text-bear-sub">{glyph}</Text>
                      <Text className="font-medium text-[17px] text-bear-sub">{label}</Text>
                    </View>
                  )}
                </Pressable>
              )
            })}
          </View>

          { }
          <View className="mt-2.5 flex-row gap-2">
            <NumField label="Возраст, лет" value={age} onChange={setAge} />
            <NumField label="Рост, см" value={height} onChange={setHeight} />
            <NumField label="Вес, кг" value={weight} onChange={setWeight} decimal />
          </View>

          { }
          <Pressable
            onPress={handleCalc}
            accessibilityLabel="Рассчитать и сохранить индекс массы тела"
            className="mt-3 overflow-hidden rounded-2xl"
          >
            <LinearGradient start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}>
              <View className="flex-row items-center justify-center gap-2 py-3.5">
                <Calculator size={18} color={themeColors.accentOn} />
                <Text className="font-bold text-[19px]" style={{ color: themeColors.accentOn }}>Рассчитать</Text>
              </View>
            </LinearGradient>
          </Pressable>
      </View>
      )}

      { }
      {open && showResult && valid && (
        <View className="-mx-4 mt-3 border-t border-bear-line px-4 pt-3">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="font-medium text-[16px] text-bear-sub">Ваш ИМТ</Text>
            <Text className="font-semibold text-[16px]" style={{ color: cat.color }}>
              {cat.label} · {cat.range}
            </Text>
          </View>
          <Text maxFontSizeMultiplier={1.15} className="mt-1 font-extrabold text-[32px] leading-tight tracking-tight text-bear-text">
            {fmtDecimal(bmi)}
          </Text>

          <View className="mt-3 gap-2">
            <View className="flex-row gap-2">
              <Stat label="Норма веса" value={`${hr.min}–${hr.max} кг`} />
              <Stat label="Идеальный вес" value={`${fmtDecimal(ideal)} кг`} />
            </View>
            <View className="flex-row gap-2">
              <Stat label="Базовый обмен" value={`${bmr} ккал`} />
              <Stat label="Суточная норма" value={`${tdee} ккал`} accent />
            </View>
          </View>

          { }
          <View className="mt-2 flex-row items-center justify-between rounded-xl px-3 py-2.5" style={{ backgroundColor: themeColors.accentFaint }}>
            <Text className="font-medium text-[16.5px]" style={{ color: fatLevel.color }}>
              Жир в организме (оценка)
            </Text>
            <Text className="font-bold text-[17.5px]" style={{ color: fatLevel.color }}>
              ≈ {fmtDecimal(fatPct)} %
            </Text>
          </View>

          { }
          <Text className="mt-3 font-medium text-[16px] text-bear-sub">Уровень активности</Text>
          <Pressable
            onPress={() => setActOpen(true)}
            accessibilityRole="button"
            accessibilityState={{ expanded: actOpen }}
            accessibilityLabel={
              currentLevel
                ? `Уровень активности: ${currentLevel.label}. Открыть список`
                : 'Уровень активности — выбрать'
            }
            className="mt-1.5 flex-row items-center justify-between gap-2 rounded-xl border px-3 py-2.5 active:opacity-80"
            style={{ borderColor: themeColors.line, backgroundColor: themeColors.accentFaint }}
          >
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
              className="min-w-0 flex-1 font-semibold text-[16px] text-bear-text"
            >
              {currentLevel ? currentLevel.label : 'Выберите…'}
            </Text>
            <ChevronDown size={18} color={themeColors.accentSoft} />
          </Pressable>

          { }
          <Pressable
            onPress={() => setHintOpen((v) => !v)}
            accessibilityRole="button"
            accessibilityState={{ expanded: hintOpen }}
            accessibilityLabel={
              hintOpen
                ? 'Свернуть подсказку: как считается суточная норма'
                : 'Развернуть подсказку: как считается суточная норма'
            }
            className="mt-2.5 flex-row items-center gap-2 rounded-xl px-3 py-2.5 active:opacity-80"
            style={{ backgroundColor: themeColors.accentFaint }}
          >
            <Lightbulb size={16} color={themeColors.warn} />
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
              className="min-w-0 flex-1 font-semibold text-[14px] text-bear-soft"
            >
              Как считается суточная норма?
            </Text>
            {hintOpen ? (
              <ChevronUp size={16} color={themeColors.dim} />
            ) : (
              <ChevronDown size={16} color={themeColors.dim} />
            )}
          </Pressable>
          {hintOpen && (
            <Text
              accessibilityLabel="Пояснение: как активность участвует в суточной норме и как от неё считается цель"
              maxFontSizeMultiplier={1.25}
              className="mt-1.5 px-1 font-sans text-[13.5px] leading-snug text-bear-sub"
            >
              {tdeeExplainer(sex, bmr, tdeeMult(activityId), tdee)}
            </Text>
          )}
        </View>
      )}

      { }
      <Modal visible={actOpen} transparent animationType="fade" onRequestClose={() => setActOpen(false)}>
        <Pressable
          accessibilityLabel="Закрыть список уровней активности"
          className="flex-1 justify-end bg-black/60"
          onPress={() => setActOpen(false)}
        >
          <Pressable
            className="overflow-hidden rounded-t-[28px] border-t px-2 pb-2"
            style={{ backgroundColor: themeColors.deep, borderColor: themeColors.bodyLine }}
            onPress={(e) => e.stopPropagation()}
          >
            { }
            <View className="items-center pt-2.5">
              <View className="h-1 w-10 rounded-full" style={{ backgroundColor: themeColors.accentBorder }} />
            </View>
            <View className="flex-row items-center gap-2 px-3 pb-1 pt-2">
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} maxFontSizeMultiplier={1.15} className="font-bold text-[19px] tracking-tight text-bear-text">
                  Уровень активности
                </Text>
                <Text maxFontSizeMultiplier={1.2} className="font-sans text-[13.5px] text-bear-dim">
                  Умножает базовый обмен в суточной норме
                </Text>
              </View>
              <ModalClose onPress={() => setActOpen(false)} />
            </View>
            {TDEE_LEVELS.map((l) => {
              const active = l.id === activityId
              return (
                <Pressable
                  key={l.id}
                  onPress={() => pickActivity(l.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${l.label}, коэффициент ${String(l.mult).replace('.', ',')}`}
                  className="flex-row items-center gap-3 rounded-2xl px-3 py-3 active:opacity-80"
                  style={active ? { backgroundColor: themeColors.accentFaint2 } : null}
                >
                  <View
                    className="h-6 w-6 shrink-0 items-center justify-center rounded-full border"
                    style={
                      active
                        ? { backgroundColor: themeColors.accent, borderColor: themeColors.accent }
                        : { borderColor: themeColors.line }
                    }
                  >
                    {active && <Check size={15} color={themeColors.accentOn} />}
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text numberOfLines={1} maxFontSizeMultiplier={1.15} className="font-semibold text-[16px] text-bear-text">
                      {l.label}
                    </Text>
                    {l.hint ? (
                      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} className="mt-0.5 font-sans text-[12.5px] text-bear-dim">
                        {l.hint}
                      </Text>
                    ) : null}
                  </View>
                  <Text maxFontSizeMultiplier={1.1} className="shrink-0 font-bold text-[14px] text-bear-accentSoft">
                    {`×${String(l.mult).replace('.', ',')}`}
                  </Text>
                </Pressable>
              )
            })}
            { }
            <View style={{ height: Math.max(12, insets.bottom) }} />
          </Pressable>
        </Pressable>
      </Modal>
    </NeonCard>
  )
}

function NumField({ label, value, onChange, decimal }) {
  const themeColors = useThemeColors()
  return (
    <View className="min-w-0 flex-1">
      <Text maxFontSizeMultiplier={1.1} numberOfLines={1} className="font-medium text-[15px] text-bear-sub">
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
        textAlign="center"
        placeholder="—"
        placeholderTextColor={themeColors.dim}
        accessibilityLabel={label}
        className="mt-1 rounded-xl border bg-bear-card2 px-1 py-2.5 font-semibold text-[19px] text-bear-text"
        style={{ borderColor: themeColors.line }}
      />
    </View>
  )
}

function Stat({ label, value, accent }) {
  const themeColors = useThemeColors()
  return (
    <View className="min-w-0 flex-1 rounded-xl px-3 py-2.5" style={{ backgroundColor: themeColors.accentFaint }}>
      <Text className="font-medium text-[15px] text-bear-sub2">{label}</Text>
      <Text
        maxFontSizeMultiplier={1.2}
        className="mt-0.5 font-bold text-[19px]"
        style={{ color: accent ? themeColors.link : themeColors.text }}
      >
        {value}
      </Text>
    </View>
  )
}
