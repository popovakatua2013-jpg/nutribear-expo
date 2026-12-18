

import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Tabs } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CalendarDays, ChartColumn, House, Menu, PersonStanding } from 'lucide-react-native'
import { useThemeVars, useThemeColors } from '@/lib/use-theme'
import { RateAppModal } from '@/components/ui/RateAppModal'
import { rateDecision } from '@/lib/rate-app'
import { useHistoryStore } from '@/store/useHistoryStore'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { diaryAgeDays } from '@/lib/data/reports'

const TABS = [
  { name: 'index', label: 'Главная', Icon: House },
  { name: 'activity', label: 'Отчёты', Icon: ChartColumn },
  { name: 'bmi', label: 'Тело', Icon: PersonStanding },

  { name: 'workouts', label: 'План', Icon: CalendarDays },
  { name: 'more', label: 'Ещё', Icon: Menu },
]

function TabIcon({ Icon, color, focused }) {
  const themeColors = useThemeColors()
  return (
    <View
      className="items-center justify-center"
      style={{
        width: 46,
        height: 30,
        borderRadius: 15,
        backgroundColor: focused ? themeColors.accentFaint3 : 'transparent',
        borderWidth: focused ? 1 : 0,
        borderColor: themeColors.accentBorder,
      }}
    >
      <Icon size={22} color={color} />
    </View>
  )
}

export default function TabsLayout() {
  const themeColors = useThemeColors()

  const insets = useSafeAreaInsets()

  const { theme } = useThemeVars()

  const [rateVisible, setRateVisible] = useState(false)
  const [rateDiaryAge, setRateDiaryAge] = useState(1)

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const days = useHistoryStore.getState().days
        const age = diaryAgeDays(days)
        const prefs = useUiPrefsStore.getState()
        const decision = rateDecision({
          diaryAge: age,
          asked: prefs.rateAsked,
          postponedAt: prefs.ratePostponedAt,
        })
        if (decision.show) {
          setRateDiaryAge(age)
          setRateVisible(true)
        }
      } catch {}
    }, 3500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: themeColors.accentBright,
        tabBarInactiveTintColor: themeColors.dim,
        tabBarStyle: {
          backgroundColor: theme.colors.deep,
          borderTopColor: theme.colors.line,
          height: 68 + insets.bottom,
          paddingBottom: 7 + insets.bottom,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11.5, fontFamily: 'Inter_600SemiBold' },
        sceneStyle: { backgroundColor: theme.colors.bg },
      }}
    >
      {TABS.map(({ name, label, Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: label,
            tabBarIcon: ({ color, focused }) => <TabIcon Icon={Icon} color={color} focused={focused} />,
          }}
        />
      ))}
    </Tabs>
    <RateAppModal visible={rateVisible} onClose={() => setRateVisible(false)} diaryAge={rateDiaryAge} />
    </>
  )
}
