

import { Platform } from 'react-native'
import { hapticFeedback } from './haptics'

let installed = false

export function installPressHaptics() {
  if (installed || Platform.OS === 'web') return
  installed = true
  try {
    const React = require('react')
    const RN = require('react-native')
    const Original = RN.Pressable
    if (!Original || Original.__nbHaptic) return

    const HapticPressable = React.forwardRef(function HapticPressable(props, ref) {
      const { onPress, ...rest } = props
      return React.createElement(
        Original,
        {
          ref,
          ...rest,

          onPress: (e) => {
            try { hapticFeedback('light') } catch {}
            if (onPress) onPress(e)
          },
        }
      )
    })
    HapticPressable.__nbHaptic = true
    HapticPressable.displayName = 'Pressable'

    Object.defineProperty(RN, 'Pressable', {
      value: HapticPressable,
      configurable: true,
      writable: true,
    })
  } catch (e) {

    console.warn('press-haptics не установлен:', e)
  }
}
