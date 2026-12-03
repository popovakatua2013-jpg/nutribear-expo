// Минимальные тосты в стиле sonner: провайдер + хук useToast.
// Каждый тост можно закрыть самому: крестиком или свайпом в любую
// сторону — списался и исчез. Автоскрытие через 2,8 с остаётся
// (тосты с кнопкой-действием висят дольше — 6 с, чтобы успеть нажать).
// Тост может нести action { label, onPress } — например,
// «Отменить» после копирования дня.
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

// Один тост: свайп в любую сторону или крестик — закрыть.
// Анимации — только native Animated (transform/opacity).
function ToastItem({ item, onDismiss }) {
  const themeColors = useThemeColors()
  const pos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current
  const fade = useRef(new Animated.Value(1)).current
  const closing = useRef(false)

  // Плавно спрятать и убрать из списка
  function close() {
    if (closing.current) return
    closing.current = true
    Animated.parallel([
      Animated.timing(pos, { toValue: { x: 0, y: -26 }, duration: 150, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start(() => onDismiss(item.id))
  }

  // Свайп: тянем свободно, отпустил далеко — тост улетает в сторону
  // свайпа, близко — мягко возвращается на место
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
      {/* Фон/рамка/текст — ТОКЕНАМИ ТЕМЫ через useThemeColors, а не
          классами bear-* (правка Кати 03.12: «на лаймовой теме
          уведомление чужой темы»): слой тостов (ToastLayer) рендерится
          вне обёртки Shell, которая задаёт CSS-переменные темы, поэтому
          класс bg-bear-pop резолвился в fallback «Классики» — тост
          оставался тёмно-синим на любой теме. useThemeColors — значения
          из стора темы, работают в любом поддереве */}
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
              // Кнопка-действие — акцент ТЕМЫ (правка Кати 25.11:
              // «все уведомления тоже подогнать по цвету тем»):
              // раньше была фиксированной сине-фиолетовой (#5B7FFF/#9DB4FF)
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

// Слой тостов — рисуется в корне приложения И внутри открытых окон
// <Modal>: нативное окно Modal перекрывает слой корня, поэтому без
// своего слоя тосты в открытых окнах не видны (отзыв Кати от 10.11:
// «топаю на быструю запись — нет уведомления „добавлено“» — тост
// всплывал ПОД окном «Воды»). Слоя два, но виден всегда один:
// при открытом окне — слой внутри него, в остальное время — корневой
// Позиция — ВВЕРХ экрана (отзыв Кати от 15.11: «при добавлении воды
// уведомление сливается с блоком» — внизу тост ложился на тёмные
// плитки воды и кнопку «Добавить еду» и сливался с ними; наверху
// свободно от блоков и читается отдельно)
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
    // С кнопкой-действием тост живёт дольше — нужно время дотянуться
    const ttl = duration || (action ? 6000 : 2800)
    setItems((list) => [...list.slice(-2), { id, title, description, action }])
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), ttl)
  }, [])

  // Ручное закрытие (крестик/свайп) — просто убираем из списка
  const dismiss = useCallback((id) => {
    setItems((list) => list.filter((t) => t.id !== id))
  }, [])

  return (
    // Два контекста: действия стабильны (useToast не перерисовывает
    // потребителей при каждом тосте), состояние — только для слоя
    <ToastActions.Provider value={{ toast }}>
      <ToastState.Provider value={{ items, dismiss }}>
        {children}
        <ToastLayer />
      </ToastState.Provider>
    </ToastActions.Provider>
  )
}
