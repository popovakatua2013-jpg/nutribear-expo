

import { useState } from 'react'
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import ModalClose from '../ui/ModalClose'

import { LinearGradient } from 'expo-linear-gradient'

import { useToast, ToastLayer } from '../ui/Toast'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'
import { useSheetPad } from '@/lib/useSheetPad'
import {
  fmtDecimal,
  healthyRange,
} from '@/lib/data/bmi'
import { recommendedKcal } from '@/lib/goal'
import { useProfileStore } from '@/store/useProfileStore'
import { useOnboardingStore } from '@/store/useOnboardingStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useThemeColors } from '@/lib/use-theme'

export function WeightModal({ open, onClose, height, weight, goalWeight, onSave }) {

  const kb = useKeyboardGuard()

  const sheetPad = useSheetPad(kb.padBottom)
  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      { }
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={kb.onLayout}
        className="flex-1 justify-end bg-black/60 px-3"
        style={{ paddingBottom: sheetPad }}
      >
        {open && (
          <WeightBody
            key={`${height}-${weight}-${goalWeight ?? 'x'}`}
            height={height}
            weight={weight}
            goalWeight={goalWeight}
            onSave={onSave}
            onClose={onClose}
          />
        )}
        { }
        <ToastLayer />
      </KeyboardAvoidingView>
    </Modal>
  )
}

function WeightBody({ height, weight, goalWeight, onSave, onClose }) {
  const themeColors = useThemeColors()
  const { toast } = useToast()
  const [kg, setKg] = useState(String(weight))
  const [goal, setGoal] = useState(goalWeight == null ? '' : String(goalWeight))

  const parseNum = (v) => Number(String(v).trim().replace(',', '.'))
  const hRaw = Number(height)
  const wRaw = parseNum(kg)
  const valid = Number.isFinite(wRaw) && wRaw >= 25 && wRaw <= 300
  const w = Math.round(wRaw * 10) / 10

  const hasGoalText = goal.trim() !== ''
  const goalRaw = parseNum(goal)
  const goalValid =
    !hasGoalText || (Number.isFinite(goalRaw) && goalRaw >= 25 && goalRaw <= 300)
  const goalKg = hasGoalText ? Math.round(goalRaw * 10) / 10 : null
  const goalChanged = hasGoalText ? goalKg !== goalWeight : goalWeight != null

  const suggestRange =
    Number.isFinite(hRaw) && hRaw >= 80 && hRaw <= 250 ? healthyRange(hRaw) : null
  const suggestKg = suggestRange ? Math.round((suggestRange.min + suggestRange.max) / 2) : 0

  function maybeRecalcKcal(goal, weight, height) {
    try {
      const prof = useProfileStore.getState()
      const ob = useOnboardingStore.getState().answers || {}
      const pace = Number(ob.pace) || 0.5

      const special = Array.isArray(ob.special) ? ob.special : []
      const noDeficit = special.includes('pregnant') || special.includes('lactating')
      const target = recommendedKcal({
        sex: prof.sex,
        age: prof.age,
        heightCm: height,
        weightKg: weight,
        activityId: prof.activityId,
        goalId: goal < weight ? 'lose' : goal > weight ? 'gain' : 'keep',
        paceKgPerWeek: pace,
        workouts: ob.workouts || null,
        noDeficit,
      })
      const current = useGoalsStore.getState().goals.kcal
      if (Math.abs(current - target) < 10) return
      Alert.alert(
        'Пересчитать норму калорий?',
        `Для цели ${fmtDecimal(goal)} кг рекомендуем около ${target} ккал в день. Сейчас в целях ${current} ккал.`,
        [
          { text: 'Не менять', style: 'cancel' },
          {
            text: 'Пересчитать',
            onPress: () => useGoalsStore.getState().setGoals({ kcal: target }),
          },
        ]
      )
    } catch (e) {
      console.warn('Пересчёт нормы калорий пропущен:', e)
    }
  }

  function handleSave() {
    if (!valid || !goalValid) return

    onSave({ heightCm: Math.round(hRaw), weightKg: w, weightChanged: true, goalKg: goalChanged ? goalKg : undefined })
    const sameWeight = w === weight
    let description = sameWeight
      ? `${fmtDecimal(w)} кг — записан в журнал веса`
      : `${fmtDecimal(w)} кг · ИМТ обновлён`
    if (goalChanged && goalKg != null) description += ` · цель ${fmtDecimal(goalKg)} кг`
    toast({
      title: '⚖️ Вес записан!',
      description,
    })
    onClose()
    if (goalChanged && goalKg != null) maybeRecalcKcal(goalKg, w, Math.round(hRaw))
  }

  return (
    <View className="max-h-[85%] overflow-hidden rounded-3xl border border-bear-line bg-bear-pop p-5">
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="font-bold text-[20px] text-bear-text">Записать вес</Text>
          <Text className="mt-0.5 font-sans text-[15px] text-bear-sub">
            Обновите текущий вес — ИМТ пересчитается сам
          </Text>
        </View>
        <ModalClose onPress={onClose} />
      </View>

      { }
      <ScrollView showsVerticalScrollIndicator={false} style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled">
        <Text className="mt-4 font-medium text-[16px] text-bear-sub">Вес, кг</Text>
        <TextInput
          value={kg}
          onChangeText={setKg}
          keyboardType="decimal-pad"
          textAlign="center"
          accessibilityLabel="Вес в килограммах"
          className="mt-1.5 rounded-2xl border border-bear-line bg-bear-card2 px-4 py-3 font-semibold text-[19px] text-bear-text"
        />

        <View className="mt-3 flex-row items-center justify-between">
          <Text className="font-medium text-[16px] text-bear-sub">Цель, кг (необязательно)</Text>
          {goalWeight != null && goal.trim() === '' && (
            <Text className="font-sans text-[15px] text-bear-dim">пусто — цель будет убрана</Text>
          )}
        </View>
        <TextInput
          value={goal}
          onChangeText={setGoal}
          keyboardType="decimal-pad"
          textAlign="center"
          placeholder="—"
          placeholderTextColor={themeColors.dim}
          accessibilityLabel="Целевой вес в килограммах"
          className="mt-1.5 rounded-2xl border border-bear-line bg-bear-card2 px-4 py-3 font-semibold text-[19px] text-bear-text"
        />

        { }
        {suggestRange && goal.trim() === '' && (
          <View className="mt-2 mb-2 flex-row items-center justify-between rounded-xl bg-bear-card2 px-3 py-2">
            <Text className="min-w-0 flex-1 font-sans text-[15px] leading-snug text-bear-sub2">
              Норма при росте {Math.round(hRaw)} см: {suggestRange.min}–{suggestRange.max} кг
            </Text>
            <Pressable
              onPress={() => setGoal(String(suggestKg))}
              accessibilityRole="button"
              accessibilityLabel={`Подставить цель около ${suggestKg} килограммов`}
              className="ml-2 rounded-full bg-bear-accentFaint px-2.5 py-1.5 active:opacity-70"
            >
              <Text className="font-semibold text-[15px] text-bear-link">≈ {suggestKg} кг</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      { }
      <Pressable
        onPress={handleSave}
        disabled={!valid || !goalValid}
        className={`mt-3 overflow-hidden rounded-2xl ${!valid || !goalValid ? 'opacity-50' : ''}`}
      >
        <LinearGradient start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}>
          <Text className="py-3.5 text-center font-bold text-[19px]" style={{ color: themeColors.accentOn }}>Сохранить</Text>
        </LinearGradient>
      </Pressable>
    </View>
  )
}
