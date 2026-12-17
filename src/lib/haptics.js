

import * as Haptics from 'expo-haptics'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'

export function hapticFeedback(kind = 'light') {
  if (!useUiPrefsStore.getState().haptics) return
  const call =
    kind === 'success'
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : kind === 'medium'
        ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
        : kind === 'selection'
          ? Haptics.selectionAsync()
          : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  call.catch(() => {})
}
