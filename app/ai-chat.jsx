

import { useEffect, useRef, useState } from 'react'
import {
  Alert,
  Animated,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { ArrowLeft, Send, Trash2, WifiOff } from 'lucide-react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useOffline } from '@/lib/useOffline'
import { askNutritionist, offlineReply, buildCompanionSystem } from '@/lib/chat'
import { useAiChatStore, AI_GREETING } from '@/store/useAiChatStore'

import { useCompanionStore, COMPANIONS } from '@/store/useCompanionStore'
import { useProStore } from '@/store/useProStore'
import { useAiUsageStore, aiRemaining } from '@/store/useAiUsageStore'
import { useFoodStore } from '@/store/useFoodStore'
import { useActivityStore, selectTotalSteps } from '@/store/useActivityStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useProfileStore } from '@/store/useProfileStore'
import { totalConsumed, dayBju } from '@/lib/data/diary'
import { macroNormsFor } from '@/lib/data/bju'
import { useThemeColors } from '@/lib/use-theme'

function MessageText({ content, className }) {
  const lines = String(content || '').split('\n')
  return (
    <>
      {lines.map((ln, i) => (
        <Text key={i} className={className}>
          {ln || ' '}
        </Text>
      ))}
    </>
  )
}

function TypingDots() {
  const dots = [
    useRef(new Animated.Value(0.3)).current,
    useRef(new Animated.Value(0.3)).current,
    useRef(new Animated.Value(0.3)).current,
  ]
  useEffect(() => {
    const anims = dots.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 200),
          Animated.timing(d, { toValue: 1, duration: 200, useNativeDriver: true }),
          Animated.timing(d, { toValue: 0.3, duration: 200, useNativeDriver: true }),
        ])
      )
    )
    anims.forEach((a) => a.start())
    return () => anims.forEach((a) => a.stop())

  }, [])
  return (
    <View className="ml-2.5 flex-row items-center gap-1">
      {dots.map((d, i) => (
        <Animated.View
          key={i}
          style={{ opacity: d }}
          className="h-1.5 w-1.5 rounded-full bg-bear-dim"
        />
      ))}
    </View>
  )
}

export default function AiChatScreen() {
  const themeColors = useThemeColors()
  const messages = useAiChatStore((s) => s.messages)
  const text = useAiChatStore((s) => s.text)
  const busy = useAiChatStore((s) => s.busy)
  const setMessages = useAiChatStore((s) => s.setMessages)
  const setText = useAiChatStore((s) => s.setText)
  const setBusy = useAiChatStore((s) => s.setBusy)
  const reset = useAiChatStore((s) => s.reset)

  const offline = useOffline()
  const insets = useSafeAreaInsets()
  const listRef = useRef(null)

  const entries = useFoodStore((s) => s.entries)
  const waterMl = useActivityStore((s) => s.waterMl)
  const extraSteps = useActivityStore(selectTotalSteps)
  const goals = useGoalsStore((s) => s.goals)
  const weightKg = useProfileStore((s) => s.weightKg)
  const heightCm = useProfileStore((s) => s.heightCm)

  const name = useProfileStore((s) => s.name)
  const sex = useProfileStore((s) => s.sex)

  const foodGoal = useFoodStore((s) => s.goal)

  const companionId = useCompanionStore((s) => s.companionId)
  const companion = COMPANIONS.find((c) => c.id === companionId) || COMPANIONS[0]

  const pro = useProStore((s) => s.pro)
  const chatLeft = useAiUsageStore((s) => aiRemaining(s, 'chat', pro))

  useEffect(() => {
    const s = useAiChatStore.getState()
    if (s.companionId !== companionId) {
      s.resetFor(companionId)
      return
    }
    const first = s.messages[0]
    if (
      s.messages.length === 1 &&
      first &&
      (first.greeting || first.content === AI_GREETING.content) &&
      first.content !== companion.greeting
    ) {
      s.setMessages([{ role: 'assistant', greeting: true, content: companion.greeting }])
    }
  }, [companionId])

  const [kbPad, setKbPad] = useState(0)

  const [winShrunk, setWinShrunk] = useState(false)

  const shrunkRef = useRef(false)
  const lastH = useRef(null)

  const onRootLayout = (e) => {
    const h = Math.round(e.nativeEvent.layout.height)
    const prev = lastH.current
    lastH.current = h
    if (prev == null || Math.abs(h - prev) < 40) return
    shrunkRef.current = h < prev
    setWinShrunk(shrunkRef.current)
    setKbPad(0)
  }

  useEffect(() => {
    listRef.current?.scrollToEnd({ animated: false })
  }, [])

  useEffect(() => {
    listRef.current?.scrollToEnd({ animated: true })
  }, [messages, busy])

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const sub = Keyboard.addListener(showEvt, () =>
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }))
    )
    return () => sub.remove()
  }, [])

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      if (!shrunkRef.current) setKbPad(e?.endCoordinates?.height || 0)
    })
    const hide = Keyboard.addListener('keyboardDidHide', () => setKbPad(0))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])

  function buildContext() {
    const bmiH = heightCm > 0 ? heightCm / 100 : 0

    const bju = dayBju(entries)
    const macroNorms = goals.macroNorms || { p: 0, f: 0, c: 0, fib: 0 }
    const autoNorms = macroNormsFor(goals.kcal, foodGoal)
    return {
      name,

      sex,
      eaten: totalConsumed(entries),
      goal: goals.kcal,
      bju: { p: bju.p || 0, f: bju.f || 0, c: bju.c || 0, fib: bju.fib || 0 },
      norms: {
        p: macroNorms.p > 0 ? macroNorms.p : autoNorms.p,
        f: macroNorms.f > 0 ? macroNorms.f : autoNorms.f,
        c: macroNorms.c > 0 ? macroNorms.c : autoNorms.c,
        fib: macroNorms.fib > 0 ? macroNorms.fib : autoNorms.fib,
      },
      waterMl,
      waterGoal: goals.waterMl,
      steps: extraSteps,
      stepsGoal: goals.steps,
      weightKg,
      heightCm,
      bmi: bmiH ? Math.round((weightKg / (bmiH * bmiH)) * 10) / 10 : null,
    }
  }

  async function send() {
    const content = text.trim()
    if (!content || busy) return

    const conv = useAiChatStore.getState().conversation
    const next = [...useAiChatStore.getState().messages, { role: 'user', content }]
    setMessages(next)
    setText('')
    setBusy(true)

    const finish = (message) => {
      const s = useAiChatStore.getState()
      if (s.conversation !== conv) return
      s.append(message)
    }
    try {
      let reply

      let isOffline = false

      let limitHit = false
      if (offline) {

        reply = offlineReply(content, buildContext())
        isOffline = true
      } else if (!useAiUsageStore.getState().canUse('chat', pro)) {

        reply = offlineReply(content, buildContext())
        isOffline = true
        limitHit = true
      } else {
        try {

          reply = await askNutritionist(next, 25000, buildCompanionSystem(buildContext()))

          useAiUsageStore.getState().record('chat')
        } catch {
          reply = offlineReply(content, buildContext())
          isOffline = true
        }
      }
      finish({
        role: 'assistant',
        content: reply,
        ...(isOffline ? { offline: true } : {}),
        ...(limitHit ? { limit: true } : {}),
      })
    } catch {
      finish({ role: 'assistant', content: '😅 Что-то пошло не так. Попробуйте ещё раз.' })
    } finally {
      const s = useAiChatStore.getState()
      if (s.conversation === conv) s.setBusy(false)
    }
  }

  function clearChat() {
    Alert.alert('Очистить чат?', 'Диалог начнётся заново — история сообщений удалится.', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Очистить', style: 'destructive', onPress: reset },
    ])
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      onLayout={Platform.OS === 'android' ? onRootLayout : undefined}
      className="flex-1 bg-bear-bg"
      style={{
        paddingTop: insets.top,

        paddingBottom: winShrunk ? 0 : kbPad > 0 ? kbPad + insets.bottom : insets.bottom,
      }}
    >
      { }
      <View className="flex-row items-center justify-between border-b border-bear-line px-3 pb-3.5 pt-2">
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Закрыть чат"
          accessibilityRole="button"
          hitSlop={6}
          className="h-9 w-9 items-center justify-center rounded-full bg-bear-overlay active:opacity-70"
        >
          <ArrowLeft size={20} color={themeColors.soft} />
        </Pressable>
        <View className="min-w-0 flex-1 flex-row items-center gap-2.5 pl-2">
          <Image
            source={companion.image}
            style={{
              width: 42,
              height: 42,
              borderRadius: 14,
              backgroundColor: `${companion.color}22`,
            }}
            accessibilityLabel={`${companion.name} — аватар помощника`}
          />
          <View className="min-w-0 flex-1">
            <Text numberOfLines={1} className="font-extrabold text-[21px] text-bear-text">
              {companion.name}
            </Text>
            <Text numberOfLines={1} className="mt-0.5 text-[15px] text-bear-dim">
              Нутрициолог NutriBear — отвечает сразу
            </Text>
          </View>
        </View>
        <Pressable
          onPress={clearChat}
          accessibilityLabel="Очистить чат — начать диалог заново"
          accessibilityRole="button"
          hitSlop={6}
          className="ml-1 h-9 w-9 items-center justify-center rounded-full bg-bear-overlay active:opacity-70"
        >
          <Trash2 size={19} color={themeColors.soft} />
        </Pressable>
      </View>

      { }
      {offline && (
        <View
          accessibilityLabel="Нет сети"
          className="mx-4 mt-3 flex-row items-center gap-2 rounded-2xl bg-bear-overlay px-3.5 py-2"
        >
          <WifiOff size={16} color={themeColors.dim} />
          <Text className="flex-1 font-sans text-[16px] text-bear-dim">
            Нет сети — ИИ отключён. Отвечает офлайн-помощник по вашему дневнику
          </Text>
        </View>
      )}

      { }
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(_, i) => `m${i}`}
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 10 }}
        onContentSizeChange={() =>
          listRef.current?.scrollToEnd({ animated: false })
        }
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <View
            className={`flex-row ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {item.role === 'user' ? (

              <LinearGradient
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}
                style={{
                  minWidth: 110,
                  maxWidth: '80%',
                  borderRadius: 18,
                  borderBottomRightRadius: 5,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                }}
              >
                <MessageText
                  content={item.content}
                  className="text-[19px] leading-[22px] text-bear-accentOn"
                />
              </LinearGradient>
            ) : (

              <View className="flex-row items-start gap-2" style={{ maxWidth: '85%' }}>
                <Image
                  source={companion.image}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 9,
                    backgroundColor: `${companion.color}22`,
                  }}
                  accessibilityLabel={`${companion.name} — аватар ответа`}
                />
                <View className="min-w-0" style={{ flexShrink: 1 }}>
                  <View className="min-w-[110px] rounded-[18px] rounded-bl-[5px] bg-bear-overlay px-3.5 py-2.5">
                    <MessageText
                      content={item.content}
                      className="text-[19px] leading-[22px] text-bear-bright"
                    />
                  </View>
                  {item.limit ? (
                    <Text className="mt-1 px-1 text-[12.5px] leading-[16px] text-bear-dim">
                      🧸 дневной лимит ИИ исчерпан — отвечает встроенный помощник. Premium — безлимит
                    </Text>
                  ) : item.offline ? (
                    <Text className="mt-1 px-1 text-[12.5px] text-bear-dim">
                      🧸 офлайн-режим — отвечает встроенный помощник по дневнику
                    </Text>
                  ) : null}
                </View>
              </View>
            )}
          </View>
        )}
        ListFooterComponent={
          busy ? (

            <View
              accessibilityLabel={`${companion.name} печатает`}
              className="flex-row items-start gap-2"
              style={{ maxWidth: '85%' }}
            >
              <Image
                source={companion.image}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 9,
                  backgroundColor: `${companion.color}22`,
                }}
                accessibilityLabel={`${companion.name} — аватар`}
              />
              <View className="rounded-[18px] rounded-bl-[5px] bg-bear-overlay px-3.5 py-3">
                <View className="flex-row items-center">
                  <Text className="text-[15px] text-bear-dim">
                    {companion.name} печатает
                  </Text>
                  <TypingDots />
                </View>
              </View>
            </View>
          ) : null
        }
      />

      { }
      {!pro && !offline ? (
        <Text
          accessibilityLabel={
            chatLeft > 0
              ? `Осталось сообщений ИИ сегодня: ${chatLeft}`
              : 'Дневной лимит ИИ исчерпан'
          }
          className="mb-1 px-4 text-[12.5px] text-bear-dim"
        >
          {chatLeft > 0
            ? `ИИ-чата осталось: ${chatLeft} сообщений сегодня · Premium — безлимит`
            : 'Дневной лимит ИИ исчерпан — отвечает встроенный помощник · Premium — безлимит'}
        </Text>
      ) : null}

      { }
      <View className="flex-row items-center gap-2 border-t border-bear-line p-4">
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={send}
          editable={!busy}
          placeholder="Спросите о питании…"
          placeholderTextColor={themeColors.dim}
          accessibilityLabel="Сообщение ИИ-помощнику"
          multiline
          className="max-h-[96px] min-h-[42px] flex-1 rounded-2xl border border-bear-line bg-bear-overlay px-4 py-2.5 text-[19px] text-bear-text"
        />
        <Pressable
          onPress={send}
          disabled={busy || !text.trim()}
          accessibilityLabel="Отправить"
          className={`items-center justify-center ${busy || !text.trim() ? 'opacity-50' : ''}`}
        >
          { }
          <LinearGradient
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}
            style={{
              width: 42,
              height: 42,
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Send size={19} color={themeColors.accentOn} />
          </LinearGradient>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  )
}
