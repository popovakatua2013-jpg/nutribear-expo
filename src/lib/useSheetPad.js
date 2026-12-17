

import { useSafeAreaInsets } from 'react-native-safe-area-context'

export function useSheetPad(kbPadBottom = 0) {
  const insets = useSafeAreaInsets()
  return kbPadBottom > 0 ? kbPadBottom + 12 : 12 + (insets.bottom || 0)
}
