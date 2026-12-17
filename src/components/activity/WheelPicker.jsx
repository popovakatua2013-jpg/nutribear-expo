

import { useCallback, useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useThemeColors } from '@/lib/use-theme'

const ITEM_H = 40
const VISIBLE = 3
const SIDE = (VISIBLE - 1) / 2
export const WHEEL_H = ITEM_H * VISIBLE

export function WheelPicker({ data, value, onChange, width = 128, accessibilityLabel }) {
  const themeColors = useThemeColors()

  const styles = makeStyles(themeColors)
  const listRef = useRef(null)

  const pendingY = useRef(null)

  const lastSet = useRef(undefined)

  const settleTimer = useRef(null)
  const indexOf = useCallback(
    (v) => {
      const i = data.findIndex((d) => d.value === v)
      return i < 0 ? 0 : i
    },
    [data],
  )

  const [active, setActive] = useState(() => indexOf(value))

  const goTo = useCallback(
    (i, animated) => {
      setActive(i)
      const y = i * ITEM_H
      pendingY.current = y
      lastSet.current = data[i]?.value
      listRef.current?.scrollTo({ y, animated })
    },
    [data],
  )

  useEffect(() => {
    if (value === lastSet.current) return
    goTo(indexOf(value), false)
  }, [value, indexOf, goTo])

  const onContentSize = () => {
    if (pendingY.current == null) return
    listRef.current?.scrollTo({ y: pendingY.current, animated: false })
    pendingY.current = null
  }

  useEffect(
    () => () => {
      if (settleTimer.current) clearTimeout(settleTimer.current)
    },
    [],
  )

  const settle = (y) => {
    const i = Math.max(0, Math.min(data.length - 1, Math.round(y / ITEM_H)))
    setActive(i)
    if (Math.abs(i * ITEM_H - y) > 1) {
      listRef.current?.scrollTo({ y: i * ITEM_H, animated: true })
    }
    const v = data[i]?.value
    if (v !== undefined && v !== value) onChange(v)
  }

  const onEndDrag = (e) => {

    const y = e.nativeEvent.contentOffset.y
    if (settleTimer.current) clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(() => {
      settleTimer.current = null
      settle(y)
    }, 150)
  }

  const onMomentumEnd = (e) => {
    if (settleTimer.current) {
      clearTimeout(settleTimer.current)
      settleTimer.current = null
    }
    settle(e.nativeEvent.contentOffset.y)
  }

  const tap = (i) => {
    goTo(i, true)
    const v = data[i]?.value
    if (v !== undefined && v !== value) onChange(v)
  }

  return (
    <View style={[styles.wrap, { width, height: WHEEL_H }]} accessibilityLabel={accessibilityLabel}>
      <ScrollView
        ref={listRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        snapToInterval={ITEM_H}
        snapToAlignment="start"
        decelerationRate="fast"
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        onContentSizeChange={onContentSize}
        onScrollBeginDrag={() => {
          if (settleTimer.current) {
            clearTimeout(settleTimer.current)
            settleTimer.current = null
          }
        }}
        onScrollEndDrag={onEndDrag}
        onMomentumScrollEnd={onMomentumEnd}
      >
        {data.map((d, i) => {
          const dist = Math.abs(i - active)
          return (
            <Pressable
              key={String(d.value)}
              onPress={() => tap(i)}
              style={styles.item}
              accessibilityRole="button"
              accessibilityLabel={d.label}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.text,
                  dist === 0 && styles.textOn,
                  dist === 1 && styles.textNear,
                  dist >= 2 && styles.textFar,
                ]}
              >
                {d.label}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>
      { }
      <View style={styles.halo} pointerEvents="none" />
    </View>
  )
}

const makeStyles = (C) => StyleSheet.create({
  wrap: { overflow: 'hidden' },

  scroll: { flex: 1, flexGrow: 1 },
  content: { paddingVertical: ITEM_H * SIDE },
  item: { height: ITEM_H, alignItems: 'center', justifyContent: 'center' },
  halo: {
    position: 'absolute',
    top: ITEM_H * SIDE,
    left: 4,
    right: 4,
    height: ITEM_H,
    borderRadius: 12,
    backgroundColor: C.accentFaint2,
    borderColor: C.accentBorder,
    borderWidth: 1,
  },
  text: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: C.dim,
  },
  textNear: { fontSize: 14.5, color: C.soft },
  textOn: {
    fontSize: 16.5,
    fontWeight: '700',
    fontFamily: 'Inter_600SemiBold',
    color: C.text,
  },
  textFar: { fontSize: 12.5, color: C.dim },
})
