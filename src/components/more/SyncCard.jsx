

import { useState } from 'react'
import { Platform, Switch, Text, View } from 'react-native'
import { Watch, Footprints, HeartPulse } from 'lucide-react-native'
import { Pedometer } from 'expo-sensors'
import { useOnboardingStore } from '@/store/useOnboardingStore'
import { useActivityStore } from '@/store/useActivityStore'
import {
  hcAvailability,
  hcOpenSettings,
  hcRequestStepsPermission,
  hcImportStepsHistory,
  HC_UNAVAILABLE,
  HC_UPDATE_REQUIRED,
} from '@/lib/healthConnect'
import { CollapsibleCard } from '../ui/CollapsibleCard'
import { useToast } from '../ui/Toast'
import { toastAndOpenSettings, openAppSettings } from '@/lib/appSettings'
import { useThemeColors } from '@/lib/use-theme'

const IS_ANDROID = Platform.OS === 'android'
const IS_IOS = Platform.OS === 'ios'
const IS_WEB = Platform.OS === 'web'
const ROWS = IS_IOS
  ? [{ key: 'ahealth', label: 'Apple Health', hint: 'шаги и тренировки с телефона и часов' }]
  : []

export function SyncCard({ embedded = false }) {
  const themeColors = useThemeColors()

  const switchColors = { true: themeColors.accent, false: themeColors.overlay2 }
  const sync = useOnboardingStore((s) => s.sync)
  const toggleSync = useOnboardingStore((s) => s.toggleSync)
  const pedometerEnabled = useActivityStore((s) => s.pedometerEnabled)
  const pedometerSteps = useActivityStore((s) => s.pedometerSteps)
  const setPedometerEnabled = useActivityStore((s) => s.setPedometerEnabled)
  const healthConnectEnabled = useActivityStore((s) => s.healthConnectEnabled)
  const setHealthConnectEnabled = useActivityStore((s) => s.setHealthConnectEnabled)
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)

  async function togglePedometer(v) {
    if (busy) return
    if (v) {
      setBusy(true)
      try {
        const available = await Pedometer.isAvailableAsync()
        if (!available) {
          toast({
            title: '👟 Шагомер недоступен',
            description: 'На этом устройстве нет системного счётчика шагов',
          })
          return
        }
        const perm = await Pedometer.requestPermissionsAsync()
        if (!perm?.granted) {

          toastAndOpenSettings(toast, {
            title: '👟 Нужно разрешение',
            description: 'Разрешите доступ к физической активности в настройках телефона',
          })
          return
        }
      } catch {
        toast({
          title: '👟 Шагомер недоступен',
          description: 'Не удалось получить данные с датчика',
        })
        return
      } finally {
        setBusy(false)
      }
    }
    setPedometerEnabled(v)
    toast({
      title: v ? '👟 Шагомер включён' : 'Шагомер выключен',
      description: v ? 'Шаги с датчика телефона прибавляются к дневной цели' : undefined,
    })
  }

  async function toggleHealthConnect(v) {
    if (busy) return
    if (!v) {
      setHealthConnectEnabled(false)
      toast({ title: 'Health Connect отключён' })
      return
    }
    setBusy(true)
    try {
      const avail = await hcAvailability()
      if (avail === HC_UNAVAILABLE) {
        toast({
          title: '🩺 Health Connect не найден',
          description:
            'Установите приложение Health Connect из Google Play — в нём хранятся шаги телефона и часов',
        })
        return
      }
      if (avail === HC_UPDATE_REQUIRED) {
        toast({
          title: '🩺 Обновите Health Connect',
          description: 'Открываем настройки — обновите приложение Health Connect и попробуйте снова',
        })
        await hcOpenSettings()
        return
      }
      const ok = await hcRequestStepsPermission()
      if (!ok) {
        toast({
          title: '🩺 Нужно разрешение',
          description: 'Разрешите чтение шагов в окне Health Connect (данные не покидают телефон)',
        })

        setTimeout(async () => {
          const opened = await hcOpenSettings()
          if (!opened) openAppSettings()
        }, 900)
        return
      }
      setHealthConnectEnabled(true)
      const imported = await hcImportStepsHistory({ days: 14 })
      toast({
        title: '🩺 Health Connect подключён',
        description:
          imported > 0
            ? `Шаги с системы — в фоне и с историей. Импортировано дней: ${imported}`
            : 'Шаги с системы — в фоне, даже когда приложение закрыто',
      })
    } finally {
      setBusy(false)
    }
  }

  const rows = (
    <View className="mt-1 gap-2">
      {ROWS.map((r) => (
        <View
          key={r.key}
          className="flex-row items-center justify-between rounded-2xl bg-bear-overlay px-4 py-3"
        >
          <View className="min-w-0 flex-1">
            <Text className="font-bold text-[17.5px] text-bear-text">{r.label}</Text>
            <Text className="font-sans text-[15px] text-bear-sub2">{r.hint}</Text>
          </View>
          <Switch
            value={sync[r.key]}
            onValueChange={() => toggleSync(r.key)}
            trackColor={switchColors}
            thumbColor={themeColors.accentOn}
            accessibilityLabel={r.label}
          />
        </View>
      ))}

      {Platform.OS === 'android' && (
        <View className="flex-row items-center justify-between rounded-2xl bg-bear-overlay px-4 py-3">
          <View className="min-w-0 flex-1">
            <View className="flex-row items-center gap-1.5">
              <HeartPulse size={18} color={themeColors.accentSoft} />
              <Text className="font-bold text-[17.5px] text-bear-text">Health Connect</Text>
            </View>
            <Text className="font-sans text-[15px] text-bear-sub2">
              {healthConnectEnabled
                ? 'шаги с системы: фон + история телефона и часов'
                : 'шаги телефона и часов — даже при закрытом приложении'}
            </Text>
          </View>
          <Switch
            value={healthConnectEnabled}
            onValueChange={toggleHealthConnect}
            trackColor={switchColors}
            thumbColor={themeColors.accentOn}
            accessibilityLabel="Health Connect"
          />
        </View>
      )}

      { }
      {!IS_WEB && (
        <View className="flex-row items-center justify-between rounded-2xl bg-bear-overlay px-4 py-3">
          <View className="min-w-0 flex-1">
            <View className="flex-row items-center gap-1.5">
              <Footprints size={18} color={themeColors.text} />
              <Text className="font-bold text-[17.5px] text-bear-text">Встроенный шагомер</Text>
            </View>
            <Text className="font-sans text-[15px] text-bear-sub2">
              {pedometerEnabled
                ? `сегодня с датчика: ${pedometerSteps} шагов + ручные`
                : 'считает шаги сам, плюс ручные добавления'}
            </Text>
          </View>
          <Switch
            value={pedometerEnabled}
            onValueChange={togglePedometer}
            trackColor={switchColors}
            thumbColor={themeColors.accentOn}
            accessibilityLabel="Встроенный шагомер"
          />
        </View>
      )}
    </View>
  )

  if (embedded) {
    return (
      <View accessibilityLabel="Шаги и здоровье">
        {rows}
      </View>
    )
  }

  return (
    <CollapsibleCard
      storageKey="sync"
      accessibilityLabel="Шаги и здоровье"
      icon={<Watch size={20} color={themeColors.accentSoft} />}
      title="Шаги и здоровье"
      summary={
        pedometerEnabled
          ? 'Шагомер вкл'
          : healthConnectEnabled
            ? 'Health Connect'
            : undefined
      }
    >
      {rows}
    </CollapsibleCard>
  )
}
