

import { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import Constants from 'expo-constants'
import * as DocumentPicker from 'expo-document-picker'
import * as MailComposer from 'expo-mail-composer'
import { LinearGradient } from 'expo-linear-gradient'
import {
  Bug,
  CircleQuestionMark,
  CreditCard,
  Lightbulb,
  Lock,
  MessageCircle,
  Paperclip,
  Send,
  X,
} from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { OPERATOR } from '@/lib/data/legal'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'
import { supportMailtoUrl } from '@/lib/supportMailto'
import { SUPPORT_LIMITS } from '@/lib/supportLimits'
import { isDirectSupportAvailable, sendSupportDirect } from '@/lib/supportSend'
import { useToast } from '../ui/Toast'
import { useThemeColors } from '@/lib/use-theme'

const EMAIL = OPERATOR.email

const TOPICS = [
  { id: 'idea', label: 'Предложение', subject: 'Предложение по приложению', icon: MessageCircle },
  { id: 'bug', label: 'Баг или ошибка', subject: 'Баг или ошибка в приложении', icon: Bug },
  { id: 'pay', label: 'Оплата и чеки', subject: 'Вопрос по оплате и чекам', icon: CreditCard },
  { id: 'other', label: 'Другое', subject: 'Вопрос в поддержку NutriBear', icon: CircleQuestionMark },
]

function signature() {
  const version = Constants?.expoConfig?.version || '—'
  return `\n\n—\nNutriBear ${version} · ${Platform.OS === 'ios' ? 'iOS' : 'Android'}`
}

export function SupportModal({ open = false, onClose }) {
  const themeColors = useThemeColors()
  const { toast } = useToast()

  const kb = useKeyboardGuard()
  const kbOpen = kb.padBottom > 0 || kb.shrunk

  const [topic, setTopic] = useState(TOPICS[0])
  const [message, setMessage] = useState('')
  const [contact, setContact] = useState('')
  const [files, setFiles] = useState([])

  const [sending, setSending] = useState(false)

  async function pickFiles() {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
      })
      if (res.canceled || !res.assets?.length) return
      const picked = res.assets.map((a) => ({
        uri: a.uri,
        name: a.name || 'файл',
      }))
      const room = SUPPORT_LIMITS.FILES_MAX - files.length
      if (room <= 0) {
        toast({ title: `Вложений не больше ${SUPPORT_LIMITS.FILES_MAX}`, description: 'Сначала уберите лишние крестиком' })
        return
      }
      if (picked.length > room) {
        toast({ title: `Вложений не больше ${SUPPORT_LIMITS.FILES_MAX}`, description: `Добавили первые ${room}` })
      }
      setFiles((prev) => {
        const seen = new Set(prev.map((f) => f.uri))
        return [...prev, ...picked.filter((f) => !seen.has(f.uri)).slice(0, room)]
      })
    } catch {
      toast({ title: 'Не удалось открыть выбор файлов' })
    }
  }

  function removeFile(uri) {
    setFiles((prev) => prev.filter((f) => f.uri !== uri))
  }

  async function send() {
    const text = message.trim()

    if (!text) {
      toast({ title: 'Сначала напишите сообщение' })
      return
    }

    const replyContact = contact.trim()
    if (!replyContact) {
      toast({
        title: 'Укажите контакт для ответа',
        description: 'Почта или @телеграм — чтобы мы могли ответить',
      })
      return
    }
    const subject = `[NutriBear] ${topic.subject}`
    const body = `${text}${signature()}`
    const fail = () =>
      toast({
        title: '📮 Почта не открылась',
        description: `Напишите нам сами: ${EMAIL}`,
      })
    const mailto = () =>
      Linking.openURL(supportMailtoUrl({ email: EMAIL, subject, body }))

    let directFailed = false
    let directFailedReason = ''
    if (isDirectSupportAvailable() && !sending) {
      setSending(true)
      try {
        const res = await sendSupportDirect({
          topicLabel: topic.label,
          message: text,
          contact: replyContact,
          files,
        })
        if (!res.notConfigured) {
          const extra =
            res.filesFailed > 0
              ? ` Текст доставлен, вложений не прошло: ${res.filesFailed} — пришлите их на ${EMAIL}`
              : ''
          toast({
            title: '✅ Обращение отправлено',
            description: `Ответим на ${replyContact}.${extra}`,
          })

          setMessage('')
          setContact('')
          setFiles([])
          onClose?.()
          return
        }

      } catch (e) {
        if (e && e.local) {

          toast({ title: 'Не получилось отправить', description: e.message })
          return
        }

        console.warn('[support] прямая отправка не удалась:', e)
        directFailed = true
        directFailedReason = (e && e.message) || ''
      } finally {
        setSending(false)
      }
    }

    try {
      if (files.length > 0) {
        if (directFailed) {
          toast({
            title: 'Не получилось отправить из приложения',
            description: directFailedReason
              ? `Открыли почту с готовым письмом. Причина: ${directFailedReason}`
              : 'Открыли почту с готовым письмом',
          })
        }
        const available = await MailComposer.isAvailableAsync()
        if (!available) throw new Error('почта недоступна')
        await MailComposer.composeAsync({
          recipients: [EMAIL],
          subject,
          body,
          attachments: files.map((f) => f.uri),
        })
      } else {
        await mailto()
        toast(
          directFailed
            ? {
                title: '📮 Не получилось отправить из приложения',
                description:
                  'Открыли вашу почту с готовым письмом — нажмите «Отправить»' +
                  (directFailedReason ? `. Причина: ${directFailedReason}` : ''),
              }
            : {
                title: '📮 Открываем вашу почту',
                description: 'Письмо уже заполнено — проверьте и нажмите «Отправить»',
              }
        )
      }
      onClose?.()
    } catch {
      if (files.length > 0) {
        try {
          await mailto()
          toast({
            title: '📮 Открываем вашу почту',
            description: 'Без вложений — пришлите файлы отдельным письмом',
          })
          onClose?.()
          return
        } catch {

        }
      }
      fail()
    }
  }

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => onClose?.()}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={kb.onLayout}
        className="flex-1 bg-black/60"
        style={kb.padBottom > 0 ? { paddingBottom: kb.padBottom + 12 } : null}
      >
        { }
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: kbOpen ? 'flex-end' : 'center',
            paddingHorizontal: 24,
            paddingVertical: 24,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View
            accessibilityLabel="Окно письма в поддержку"
            className="w-full overflow-hidden rounded-3xl border border-bear-line bg-bear-pop"
          >
          { }
          <View className="flex-row items-center gap-3 px-5 pb-4 pt-5">
            <LinearGradient
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}
              style={{ borderRadius: 16 }}
            >
              { }
              <View className="h-[52px] w-[52px] items-center justify-center">
                <Lightbulb size={26} color={themeColors.warn} />
              </View>
            </LinearGradient>
            <View className="min-w-0 flex-1">
              <Text className="font-extrabold text-[20px] tracking-tight text-bear-text">
                Написать нам
              </Text>
              <Text
                maxFontSizeMultiplier={1.15}
                className="font-sans text-[13px] leading-snug text-bear-dim"
              >
                Поделитесь своей идеей или предложением
              </Text>
            </View>
            <ModalClose onPress={() => onClose?.()} label="Закрыть письмо" />
          </View>

          <View className="p-5">
            { }
            <Text maxFontSizeMultiplier={1.15} className="font-bold text-[15px] text-bear-text">
              Выберите тему:
            </Text>
            <View className="mt-2 gap-2">
              {[0, 2].map((row) => (
                <View key={row} className="flex-row gap-2">
                  {TOPICS.slice(row, row + 2).map((t) => {
                    const active = t.id === topic.id
                    const Icon = t.icon
                    return (
                      <Pressable
                        key={t.id}
                        onPress={() => setTopic(t)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={`Тема: ${t.label}`}
                        className="flex-1 active:opacity-80"
                      >
                        { }
                        {active ? (
                          <LinearGradient
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}
                            style={{ borderRadius: 999 }}
                          >
                            <View className="flex-row items-center justify-center gap-2 px-2 py-3">
                              <Icon size={17} color="#FFFFFF" />
                              <Text
                                numberOfLines={1}
                                maxFontSizeMultiplier={1.15}
                                className="font-semibold text-[14.5px] text-white"
                              >
                                {t.label}
                              </Text>
                            </View>
                          </LinearGradient>
                        ) : (
                          <View className="flex-row items-center justify-center gap-2 rounded-full border border-bear-line bg-bear-overlay px-2 py-3">
                            <Icon size={17} color={themeColors.dim} />
                            <Text
                              numberOfLines={1}
                              maxFontSizeMultiplier={1.15}
                              className="font-semibold text-[14.5px] text-bear-sub"
                            >
                              {t.label}
                            </Text>
                          </View>
                        )}
                      </Pressable>
                    )
                  })}
                </View>
              ))}
            </View>

            { }
            <Text maxFontSizeMultiplier={1.15} className="mt-4 font-bold text-[15px] text-bear-text">
              Ваше сообщение:
            </Text>
            <TextInput
              value={message}
              onChangeText={setMessage}
              multiline
              maxLength={2000}
              placeholder="Расскажите, что вы думаете…"
              placeholderTextColor={themeColors.dim}
              accessibilityLabel="Текст обращения в поддержку"
              className="mt-2 min-h-[120px] rounded-2xl border border-bear-line bg-bear-overlay px-4 py-3.5 font-sans text-[16px] leading-snug text-bear-text"
              style={{ textAlignVertical: 'top' }}
            />

            { }
            <Text
              maxFontSizeMultiplier={1.1}
              className="mt-1 text-right font-sans text-[12.5px] text-bear-dim"
            >
              {message.length} / 2000
            </Text>

            { }
            <Text maxFontSizeMultiplier={1.15} className="mt-3 font-bold text-[15px] text-bear-text">
              Контакт для ответа:
            </Text>
            <TextInput
              value={contact}
              onChangeText={setContact}
              maxLength={SUPPORT_LIMITS.CONTACT_MAX}
              placeholder="Почта или @телеграм — чтобы мы могли ответить"
              placeholderTextColor={themeColors.dim}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              accessibilityLabel="Контакт для ответа — почта или ник в Telegram, обязательно для отправки"
              className="mt-2 h-[48px] rounded-2xl border border-bear-line bg-bear-overlay px-4 font-sans text-[16px] text-bear-text"
            />

            { }
            <View className="mt-2 flex-row flex-wrap items-center gap-2">
              <Pressable
                onPress={pickFiles}
                accessibilityRole="button"
                accessibilityLabel="Прикрепить файл"
                className="flex-row items-center gap-1.5 rounded-full border border-bear-line bg-bear-overlay px-3 py-2 active:opacity-80"
              >
                <Paperclip size={14} color={themeColors.dim} />
                <Text
                  maxFontSizeMultiplier={1.15}
                  className="font-semibold text-[13px] text-bear-sub"
                >
                  Прикрепить файл
                </Text>
              </Pressable>
              {files.map((f) => (
                <View
                  key={f.uri}
                  className="max-w-[210px] flex-row items-center gap-1.5 rounded-full border border-bear-line bg-bear-overlay px-3 py-2"
                >
                  <Paperclip size={13} color={themeColors.dim} />
                  <Text
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.15}
                    className="shrink text-[13px] text-bear-sub"
                  >
                    {f.name}
                  </Text>
                  <Pressable
                    onPress={() => removeFile(f.uri)}
                    accessibilityRole="button"
                    accessibilityLabel={`Убрать файл ${f.name}`}
                    hitSlop={8}
                    className="ml-0.5"
                  >
                    <X size={14} color={themeColors.sub} />
                  </Pressable>
                </View>
              ))}
            </View>

            { }
            <Pressable
              onPress={send}
              disabled={sending}
              accessibilityRole="button"
              accessibilityLabel={
                sending ? 'Обращение отправляется, подождите' : 'Отправить обращение в поддержку'
              }
              accessibilityState={{ busy: sending }}
              className={`mt-2 h-[54px] flex-row ${sending ? 'opacity-70' : 'active:opacity-80'}`}
            >
              <LinearGradient
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}
                style={{ flex: 1, borderRadius: 999 }}
              >
                <View className="h-[54px] flex-row items-center justify-center gap-2">
                  {sending ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Send size={19} color="#FFFFFF" />
                  )}
                  <Text className="font-bold text-[17px] text-white">
                    {sending ? 'Отправляем…' : 'Отправить'}
                  </Text>
                </View>
              </LinearGradient>
            </Pressable>

            <View className="mt-2.5 flex-row items-center justify-center gap-1.5">
              <Lock size={14} color={themeColors.dim} />
              <Text maxFontSizeMultiplier={1.2} className="font-sans text-[13px] text-bear-dim">
                Ваше обращение в безопасности
              </Text>
            </View>
          </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  )
}
