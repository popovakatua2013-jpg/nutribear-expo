

import { Linking, Platform } from 'react-native'

export async function openAppSettings() {
  if (Platform.OS === 'web') return false
  try {
    await Linking.openSettings()
    return true
  } catch {
    return false
  }
}

export function openSettingsSoon(delay = 900) {
  setTimeout(() => { openAppSettings() }, delay)
}

export function toastAndOpenSettings(toast, { title, description }) {
  toast({ title, description })
  openSettingsSoon()
}
