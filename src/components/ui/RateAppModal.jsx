

import { Modal, Pressable, Text, View } from 'react-native'
import { Linking } from 'react-native'
import ModalClose from '@/components/ui/ModalClose'
import { hapticFeedback } from '@/lib/haptics'
import { useThemeColors } from '@/lib/use-theme'
import { RATE_STORE_URL, rateTodayKey } from '@/lib/rate-app'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'

export function RateAppModal({ visible, onClose, diaryAge }) {
  const c = useThemeColors()
  const setRateAsked = useUiPrefsStore((s) => s.setRateAsked)
  const postponeRate = useUiPrefsStore((s) => s.postponeRate)

  const close = () => onClose?.()

  const onRate = () => {
    hapticFeedback('light')
    setRateAsked(true)
    close()
    Linking.openURL(RATE_STORE_URL).catch(() => {})
  }

  const onLater = () => {
    hapticFeedback('selection')
    postponeRate(rateTodayKey())
    close()
  }

  const onNever = () => {
    hapticFeedback('selection')
    setRateAsked(true)
    close()
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onLater}>
      <Pressable
        accessibilityLabel="Закрыть окно оценки"
        onPress={onLater}
        className="flex-1 justify-end"
        style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation?.()}
          className="mx-4 mb-6 overflow-hidden rounded-[24px]"
          style={{ backgroundColor: c.pop, borderWidth: 1, borderColor: c.accentBorder }}
        >
          <View className="flex-row items-center justify-between px-5 pt-4">
            <View className="flex-row items-center gap-3">
              <View
                className="h-10 w-10 items-center justify-center rounded-[14px]"
                style={{ backgroundColor: c.accentFaint }}
              >
                <Text className="text-[20px]">⭐</Text>
              </View>
              <Text
                maxFontSizeMultiplier={1.2}
                numberOfLines={1}
                className="font-extrabold text-[18px] text-bear-text"
              >
                Вам нравится NutriBear?
              </Text>
            </View>
            <ModalClose onPress={onLater} />
          </View>

          <Text
            maxFontSizeMultiplier={1.25}
            className="px-5 pt-3 font-sans text-[14.5px] leading-[20px] text-bear-sub"
          >
            {`Дневник ведётся ${Math.max(1, Number(diaryAge) || 1)}-й день. Оценка занимает 10 секунд и очень помогает развитию приложения.`}
          </Text>

          <View className="gap-2.5 px-5 pb-5 pt-4">
            <Pressable
              onPress={onRate}
              accessibilityRole="button"
              accessibilityLabel="Оценить приложение"
              className="items-center rounded-[16px] py-3.5 active:opacity-80"
              style={{ backgroundColor: c.accent }}
            >
              <Text
                maxFontSizeMultiplier={1.2}
                className="font-bold text-[15.5px]"
                style={{ color: c.accentOn }}
              >
                Оценить приложение
              </Text>
            </Pressable>
            <View className="flex-row gap-2.5">
              <Pressable
                onPress={onLater}
                accessibilityRole="button"
                accessibilityLabel="Оценить позже"
                className="flex-1 items-center rounded-[16px] py-3 active:opacity-70"
                style={{ backgroundColor: c.overlay2 }}
              >
                <Text maxFontSizeMultiplier={1.2} className="font-semibold text-[14.5px] text-bear-bright">
                  Позже
                </Text>
              </Pressable>
              <Pressable
                onPress={onNever}
                accessibilityRole="button"
                accessibilityLabel="Больше не спрашивать"
                className="flex-1 items-center rounded-[16px] py-3 active:opacity-70"
                style={{ backgroundColor: c.overlay2 }}
              >
                <Text maxFontSizeMultiplier={1.2} className="font-semibold text-[14.5px] text-bear-sub">
                  Не спрашивать
                </Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  )
}
