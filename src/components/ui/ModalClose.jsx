// Единый крестик закрытия окон — эталон EditAiFoodModal (правка Кати
// 01.12: «крестики с той же проблемой остались ещё в ~20 окнах — вода,
// вес, рецепты и др.»). Раньше шапки собирали крестик вручную, и в части
// окон он оставался голой иконкой без подложки: мелкий тап-таргет,
// теряющийся на фоне шапки. Теперь одна кнопка на все окна: кружок 36×36
// с подложкой темы (bear-overlay), иконка X в цвете темы, hitSlop —
// по мушиному краю пальца. Цвет берётся из активной темы самостоятельно
// (useThemeColors) — компоненту не нужно знать палитру вызывающего экрана.
import { Pressable } from 'react-native'
import { X } from 'lucide-react-native'
import { useThemeColors } from '@/lib/use-theme'

export default function ModalClose({
  onPress,
  label = 'Закрыть',
  size = 20,
  hitSlop = 10,
}) {
  const c = useThemeColors()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={hitSlop}
      className="h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bear-overlay active:bg-bear-overlay2"
    >
      <X size={size} color={c.sub} />
    </Pressable>
  )
}
