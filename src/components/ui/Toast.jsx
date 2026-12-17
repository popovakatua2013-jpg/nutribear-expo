

import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { Animated, PanResponder, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { X } from 'lucide-react-native'
import { useThemeColors } from '@/lib/use-theme'

const ToastActions = createContext({ toast: () => {} })
const ToastState = createContext({ items: [], dismiss: () => {} })

export function useToast() {
  return useContext(ToastActions)
}

function ToastItem({ item, onDismiss }) {
  const themeColors = useThemeColors()
  const pos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current
  const fade = useRef(new Animated.Value(1)).current
  const closing = useRef(false)

  function close() {
    if (closing.current) return
    closing.current = true
    Animated.parallel([
      Animated.timing(pos, { toValue: { x: 0, y: -26 }, duration: 150, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start(() => onDismiss(item.id))
  }

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 || Math.abs(g.dy) > 10,
      onPanResponderMove: Animated.event([null, { dx: pos.x, dy: pos.y }]),
      onPanResponderRelease: (_, g) => {
        const far = Math.abs(g.dx) > 70 || g.dy < -48 || g.dy > 90
        if (far && !closing.current) {
          closing.current = true
          Animated.timing(pos, {
            toValue: { x: g.dx * 8, y: g.dy * 8 },
            duration: 180,
            useNativeDriver: true,
          }).start(() => onDismiss(item.id))
        } else {
          Animated.spring(pos, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: true }).start()
        }
      },
    })
  ).current

  return (
    <Animated.View
      style={{ transform: pos.getTranslateTransform(), opacity: fade }}
      {...pan.panHandlers}
    >
      { }
      <View
        className="flex-row items-start gap-2 rounded-2xl px-4 py-3 shadow-lg shadow-black/40"
        style={{ borderWidth: 1, borderColor: themeColors.line, backgroundColor: themeColors.pop }}
      >
        <View className="min-w-0 flex-1">
          <Text className="font-semibold text-[17.5px]" style={{ color: themeColors.text }}>{item.title}</Text>
          {item.description ? (
            <Text className="mt-0.5 font-sans text-[15px]" style={{ color: themeColors.sub }}>{item.description}</Text>
          ) : null}
          {item.action ? (
            <Pressable
              onPress={() => {
                try {
                  item.action.onPress?.()
                } catch {}
                onDismiss(item.id)
              }}
              accessibilityRole="button"
              accessibilityLabel={item.action.label}
              hitSlop={4}

              className="mt-2 self-start rounded-lg px-3 py-1.5 active:opacity-70"
              style={{ backgroundColor: themeColors.accentFaint2 }}
            >
              <Text className="font-bold text-[16px]" style={{ color: themeColors.accentBright }}>
                {item.action.label}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Закрыть уведомление"
          hitSlop={8}
          className="shrink-0 rounded-full p-1 active:opacity-70"
          style={{ backgroundColor: themeColors.accentFaint }}
        >
          <X hitSlop={10} size={15} color={themeColors.dim} />
        </Pressable>
      </View>
    </Animated.View>
  )
}

export function ToastLayer() {
  const { items, dismiss } = useContext(ToastState)
  if (!items.length) return null
  return (
    <SafeAreaView
      pointerEvents="box-none"
      edges={['top']}
      className="absolute inset-x-0 top-0 z-50 items-center px-4"
    >
      <View pointerEvents="box-none" className="w-full max-w-[380px] gap-2 pt-3">
        {items.map((t) => (
          <ToastItem key={t.id} item={t} onDismiss={dismiss} />
        ))}
      </View>
    </SafeAreaView>
  )
}

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const seq = useRef(0)

  const toast = useCallback(({ title, description, action, duration }) => {
    const id = ++seq.current

    const ttl = duration || (action ? 6000 : 2800)
    setItems((list) => [...list.slice(-2), { id, title, description, action }])
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), ttl)
  }, [])

  const dismiss = useCallback((id) => {
    setItems((list) => list.filter((t) => t.id !== id))
  }, [])

  return (

    <ToastActions.Provider value={{ toast }}>
      <ToastState.Provider value={{ items, dismiss }}>
        {children}
        <ToastLayer />
      </ToastState.Provider>
    </ToastActions.Provider>
  )
}
