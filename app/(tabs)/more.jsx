

import { useEffect, useState } from 'react'
import { DeviceEventEmitter, Linking, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Constants from 'expo-constants'
import { Bell, ChevronRight, Crown, Heart, MessagesSquare, Settings } from 'lucide-react-native'
import { MenuGroup, MenuRow } from '@/components/more/MenuList'
import { ProfileEditor } from '@/components/more/ProfileEditor'
import { CycleCard } from '@/components/more/CycleCard'
import { NotificationsSection } from '@/components/more/NotificationsSection'
import { SupportModal } from '@/components/more/SupportModal'
import { DiarySettingsCard } from '@/components/more/DiarySettingsCard'
import { SyncCard } from '@/components/more/SyncCard'
import { CompanionCard } from '@/components/more/CompanionCard'
import { DataPortability } from '@/components/more/DataPortability'
import { DataActions } from '@/components/more/DataActions'
import { LegalDocModal } from '@/components/more/LegalDocModal'
import { PremiumCard, premiumStatusValue } from '@/components/more/PremiumCard'
import { ThemeCard } from '@/components/more/ThemeCard'
import { SoftGlow } from '@/components/ui/SoftGlow'
import { BodyChip } from '@/components/ui/BodyChip'
import { useCycleStore, daysToNext } from '@/store/useCycleStore'
import { useActivityStore } from '@/store/useActivityStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useCompanionStore } from '@/store/useCompanionStore'
import { useProStore } from '@/store/useProStore'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { THEMES, resolveThemeId } from '@/lib/themes'
import { BUILD_HASH } from '@/lib/version'
import { consumeOpenReminders } from '@/lib/navEvents'
import { AiChat } from '@/components/home/AiChat'
import { useThemeColors } from '@/lib/use-theme'
import { RATE_STORE_URL } from '@/lib/rate-app'

const VERSION = Constants?.expoConfig?.version || '1.0'

export default function MoreScreen() {
  const themeColors = useThemeColors()
  const insets = useSafeAreaInsets()

  const [legalDoc, setLegalDoc] = useState(null)

  const [supportOpen, setSupportOpen] = useState(false)

  const openRatePage = () => {
    Linking.openURL(RATE_STORE_URL).catch(() => {})
  }

  const [remindersOpen, setRemindersOpen] = useState(false)
  useEffect(() => {
    if (consumeOpenReminders()) setRemindersOpen(true)
    const sub = DeviceEventEmitter.addListener('nutribear/open-reminders', () => {
      setRemindersOpen(true)
    })
    return () => sub.remove()
  }, [])

  const cycleEnabled = useCycleStore((s) => s.enabled)
  const lastStart = useCycleStore((s) => s.lastStart)
  const cycleLength = useCycleStore((s) => s.length)
  const left = cycleEnabled && lastStart ? daysToNext(lastStart, cycleLength) : null
  const cycleValue = !cycleEnabled
    ? 'выключен'
    : left == null
      ? 'отметьте начало'
      : left < 0
        ? `задержка ${Math.abs(left)} дн`
        : left === 0
          ? 'ожидается сегодня'
          : `через ${left} дн`

  const reminder = useActivityStore((s) => s.reminder)
  const sleep = reminder?.sleep || { enabled: false, time: '22:30' }
  const exercise = reminder?.exercise || { enabled: false, time: '18:00' }
  const remCount = [
    reminder?.enabled,
    reminder?.meals?.enabled,
    reminder?.weigh?.enabled,
    exercise.enabled,
    sleep.enabled,
  ].filter(Boolean).length

  const countBurned = useGoalsStore((s) => Boolean(s.goals.countBurned))

  const pedometerEnabled = useActivityStore((s) => s.pedometerEnabled)
  const healthConnectEnabled = useActivityStore((s) => s.healthConnectEnabled)

  const companion = useCompanionStore((s) =>

    s.companionId
  )
  const companionName =

    ({ kedr: 'Кедр', kira: 'Кира', topaz: 'Топаз', businka: 'Бусинка', fit: 'Фит' })[companion] || 'Кедр'

  const pro = useProStore((s) => s.pro)
  const plan = useProStore((s) => s.plan)

  const themeId = useUiPrefsStore((s) => s.themeId)
  const themeTitle = THEMES[resolveThemeId(themeId, pro)].title

  return (
    <View className="flex-1 bg-bear-bg">
      { }
      <SoftGlow id="glowMoreTR" w={260} h={210} peak={0.32} color={themeColors.accent} style={{ top: -30, right: -60 }} />
      <SoftGlow id="glowMoreL" w={190} h={210} peak={0.12} color={themeColors.link} style={{ top: 80, left: -56 }} />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          gap: 20,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        { }
        <View className="flex-row items-center gap-3">
          <BodyChip icon={<Settings size={21} />} size={42} />
          <View className="min-w-0 flex-1">
            <Text className="font-extrabold text-[24px] tracking-tight text-bear-text">
              Ещё
            </Text>
            <Text maxFontSizeMultiplier={1.25} className="font-sans text-[16px] text-bear-dim">
              Профиль, здоровье и настройки
            </Text>
          </View>
        </View>

        { }
        <ProfileEditor />

        { }
        <MenuGroup title="ПРЕМИУМ" icon={Crown}>
          <MenuRow
            icon="👑"
            iconBg="rgba(251,191,36,0.16)"
            title="Премиум"
            value={premiumStatusValue(pro, plan)}
          >
            <PremiumCard embedded />
          </MenuRow>
        </MenuGroup>

        { }
        <MenuGroup title="ЗДОРОВЬЕ" icon={Heart}>
          <MenuRow
            icon="🌸"
            iconBg="rgba(244,114,182,0.16)"
            title="Цикл"
            value={cycleValue}
          >
            <CycleCard embedded />
          </MenuRow>
          <MenuRow
            icon="👟"
            iconBg="rgba(56,189,248,0.16)"
            title="Шаги и здоровье"
            value={
              pedometerEnabled
                ? 'шагомер вкл'
                : healthConnectEnabled
                  ? 'Health Connect'
                  : 'выключено'
            }
          >
            <SyncCard embedded />
          </MenuRow>
        </MenuGroup>

        { }
        <MenuGroup title="ПОМОЩНИК" icon={MessagesSquare}>
          <MenuRow
            icon="🐻"
            iconBg="rgba(16,185,129,0.16)"
            title="Напарник"
            value={companionName}
          >
            <CompanionCard embedded />
          </MenuRow>
        </MenuGroup>

        { }
        <MenuGroup title="НАПОМИНАНИЯ" icon={Bell}>
          <MenuRow
            icon="🔔"
            iconBg="rgba(251,191,36,0.16)"
            title="Напоминания"
            value={remCount > 0 ? `${remCount} вкл` : 'выключены'}
            open={remindersOpen}
            onOpenChange={setRemindersOpen}
          >
            <NotificationsSection />
          </MenuRow>
        </MenuGroup>

        { }
        <MenuGroup title="ДНЕВНИК">
          <MenuRow
            icon="🌅"
            iconBg="rgba(251,146,60,0.16)"
            title="Начать новый день"
            value="обнулить день"
          >
            <DataActions embedded variant="newday" />
          </MenuRow>
        </MenuGroup>

        { }
        <MenuGroup title="ПОДДЕРЖКА">
          <MenuRow
            icon="⭐"
            iconBg="rgba(250,204,21,0.16)"
            title="Оценить приложение"
            value="10 секунд — большое спасибо"
            onPress={openRatePage}
          />
          <MenuRow
            icon="💬"
            iconBg="rgba(52,211,153,0.16)"
            title="Поддержка"
            value="написать нам"
            onPress={() => setSupportOpen(true)}
          />
        </MenuGroup>

        { }
        <MenuGroup title="ПРИЛОЖЕНИЕ">
          <MenuRow
            icon="🍽"
            iconBg="rgba(251,146,60,0.16)"
            title="Настройки дневника"
            value={countBurned ? 'возврат ккал' : 'строгий остаток'}
          >
            <DiarySettingsCard embedded />
          </MenuRow>
          <MenuRow
            icon="🎨"
            iconBg={themeColors.accentFaint2}
            title="Оформление"
            value={themeTitle}
          >
            <ThemeCard embedded />
          </MenuRow>
          <MenuRow
            icon="🛡"
            iconBg="rgba(74,222,128,0.16)"
            title="Резервная копия"
            value="сохранить · восстановить"
          >
            <DataPortability embedded />
          </MenuRow>
        </MenuGroup>

        { }
        <MenuGroup title="ДОКУМЕНТЫ">
          <MenuRow
            icon="📚"
            iconBg="rgba(96,165,250,0.16)"
            title="Документы"
            value="4 документа"
          >
            <View className="gap-1">
              {[
                ['О приложении', 'about'],
                ['Приватность и данные', 'privacy'],
                ['Пользовательское соглашение', 'terms'],
                ['Медицинский дисклеймер', 'medical'],
              ].map(([label, doc]) => (
                <Pressable
                  key={doc}
                  onPress={() => setLegalDoc(doc)}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  className="flex-row items-center gap-2 rounded-2xl bg-bear-accentFaint px-4 py-3 active:opacity-70"
                >
                  <ChevronRight size={15} color={themeColors.sub} />
                  <Text maxFontSizeMultiplier={1.2} className="min-w-0 flex-1 font-sans text-[15.5px] text-bear-text">
                    {label}
                  </Text>
                </Pressable>
              ))}
              { }
              <DataActions embedded variant="wipe" />
            </View>
          </MenuRow>
        </MenuGroup>

        { }
        <View className="items-center" style={{ gap: 2 }}>
          <Text maxFontSizeMultiplier={1.25} className="font-sans text-[13px] text-bear-dim">
            Версия {VERSION}
          </Text>
          <Text
            maxFontSizeMultiplier={1.25}
            className="font-sans text-[12px] text-bear-dim"
            style={{ opacity: 0.7 }}
          >
            ID: {BUILD_HASH || 'dev'}
          </Text>
        </View>
      </ScrollView>

      { }
      <LegalDocModal doc={legalDoc} onClose={() => setLegalDoc(null)} />

      { }
      <SupportModal open={supportOpen} onClose={() => setSupportOpen(false)} />

      { }
      <AiChat />
    </View>
  )
}
