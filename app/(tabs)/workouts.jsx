

import { useEffect, useState } from 'react'
import { DeviceEventEmitter, Modal, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { X } from 'lucide-react-native'
import { PlanScreen } from '@/components/planner/PlanScreen'
import { FastingScreen } from '@/components/planner/FastingScreen'
import { spacing } from '@/features/workouts/theme'

import { usePlanPalette } from '@/components/planner/planPalette'
import { AiChat } from '@/components/home/AiChat'
import { consumeOpenFasting } from '@/lib/navEvents'

export default function PlanTab() {
  const { P } = usePlanPalette()
  const [fastOpen, setFastOpen] = useState(false)
  const insets = useSafeAreaInsets()
  const closeRowStyle = [styles.closeRow, { paddingTop: insets.top + 6 }]

  useEffect(() => {
    if (consumeOpenFasting()) setFastOpen(true)
    const sub = DeviceEventEmitter.addListener('nutribear/open-fasting', () =>
      setFastOpen(true)
    )
    return () => sub.remove()
  }, [])

  return (
    <View style={{ flex: 1, backgroundColor: P.bg }}>
      { }
      <PlanScreen onOpenFasting={() => setFastOpen(true)} />

      { }
      <Modal
        visible={fastOpen}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setFastOpen(false)}
      >
        <View style={{ flex: 1, backgroundColor: P.bg }}>
          <View style={closeRowStyle}>
            <Pressable
              onPress={() => setFastOpen(false)}
              style={styles.xbtn}
              accessibilityRole="button"
              accessibilityLabel="Закрыть интервальное питание"
              hitSlop={8}
            >
              <X size={20} color={P.text2} />
            </Pressable>
          </View>
          <FastingScreen />
        </View>
      </Modal>

      { }
      <AiChat />
    </View>
  )
}

const styles = {
  closeRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.xl,
  },
  xbtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
}
