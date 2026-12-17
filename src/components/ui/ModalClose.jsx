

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
