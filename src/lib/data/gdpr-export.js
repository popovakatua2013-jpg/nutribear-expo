

import * as FileSystem from 'expo-file-system/legacy'
import * as Sharing from 'expo-sharing'
import { useFoodStore } from '@/store/useFoodStore'
import { useActivityStore } from '@/store/useActivityStore'
import { useProfileStore } from '@/store/useProfileStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useOnboardingStore } from '@/store/useOnboardingStore'
import { useExerciseStore } from '@/store/useExerciseStore'
import { useFastingStore } from '@/store/useFastingStore'
import { useRecipesStore } from '@/store/useRecipesStore'
import { useUserFoodsStore } from '@/store/useUserFoodsStore'
import { useCombosStore } from '@/store/useCombosStore'
import { useProgressPhotosStore } from '@/store/useProgressPhotosStore'
import { useHistoryStore } from '@/store/useHistoryStore'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { useCycleStore } from '@/store/useCycleStore'
import { useMealPlanStore } from '@/store/useMealPlanStore'
import { useShoppingStore } from '@/store/useShoppingStore'
import { collectPhotosForBackup } from '@/lib/photos'

export async function collectAll() {
  const photos = await collectPhotosForBackup(
    useProgressPhotosStore.getState().items
  )
  return {
    app: 'NutriBear',
    exportedAt: new Date().toISOString(),
    onboarding: useOnboardingStore.getState(),
    profile: useProfileStore.getState(),
    goals: useGoalsStore.getState(),
    food: useFoodStore.getState(),
    activity: useActivityStore.getState(),
    exercise: useExerciseStore.getState(),
    fasting: useFastingStore.getState(),
    recipes: useRecipesStore.getState(),
    userFoods: useUserFoodsStore.getState(),
    combos: useCombosStore.getState(),

    photos,

    history: useHistoryStore.getState(),

    uiPrefs: useUiPrefsStore.getState(),

    cycle: useCycleStore.getState(),

    mealPlan: useMealPlanStore.getState(),
    shopping: useShoppingStore.getState(),
  }
}

export async function shareBackupFile(data) {
  const stamp = new Date().toISOString().slice(0, 10)
  const filename = `nutribear-export-${stamp}.json`
  const fileUri = `${FileSystem.cacheDirectory}${filename}`
  await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(data), {
    encoding: FileSystem.EncodingType.UTF8,
  })
  if (!(await Sharing.isAvailableAsync())) {

    return fileUri
  }
  await Sharing.shareAsync(fileUri, {
    mimeType: 'application/json',
    dialogTitle: 'Резервная копия NutriBear',
    UTI: 'public.json',
  })

  try {
    await FileSystem.deleteAsync(fileUri, { idempotent: true })
  } catch {}
  return fileUri
}
