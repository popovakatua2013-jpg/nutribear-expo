

import { useEffect, useRef, useState } from 'react'
import { Keyboard, Platform } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export function useKeyboardGuard() {
  const insets = useSafeAreaInsets()
  const [kbPad, setKbPad] = useState(0)

  const [winShrunk, setWinShrunk] = useState(false)
  const lastH = useRef(null)

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKbPad(e.endCoordinates.height))
    const hide = Keyboard.addListener('keyboardDidHide', () => setKbPad(0))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])

  const onLayout = (e) => {
    const h = Math.round(e.nativeEvent.layout.height)
    const prev = lastH.current
    lastH.current = h
    if (prev == null || Math.abs(h - prev) < 40) return
    setWinShrunk(h < prev)
    setKbPad(0)
  }

  return {
    onLayout,
    padBottom: Platform.OS !== 'android' || winShrunk || kbPad === 0 ? 0 : kbPad + insets.bottom,

    shrunk: winShrunk,
  }
}
