

import { Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ConsentBlock, useAllConsent } from './ConsentBlock'

export function LegacyConsentScreen() {
  const insets = useSafeAreaInsets()
  const allChecked = useAllConsent()

  return (
    <View
      className="flex-1 justify-center bg-bear-bg px-5"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <Text style={{ fontSize: 34 }}>🐻</Text>
      <Text
        maxFontSizeMultiplier={1.2}
        className="mt-2 font-extrabold text-[19px] tracking-tight text-bear-text"
      >
        Согласие на обработку данных
      </Text>
      <Text
        maxFontSizeMultiplier={1.25}
        className="mt-1.5 font-sans text-[13px] leading-snug text-bear-sub2"
      >
        Данные хранятся только на устройстве. Отметьте согласия, чтобы
        продолжить пользоваться NutriBear.
      </Text>

      <View className="mt-4">
        <ConsentBlock />
      </View>

      { }
      {!allChecked ? (
        <Text
          maxFontSizeMultiplier={1.25}
          className="mt-3 font-sans text-[12px] leading-snug text-bear-dim"
        >
          Отметьте все четыре согласия — приложение откроется само.
        </Text>
      ) : null}
    </View>
  )
}
