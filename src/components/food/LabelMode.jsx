// Режим «Этикетка»: фото таблицы пищевой ценности с упаковки →
// нейросеть читает строки «на 100 г» → значения подставляются в
// экран подтверждения порции. Точнее, чем распознавание всего блюда.

import { useEffect, useState } from 'react'
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { Camera, Images, Info, RefreshCcw, ScanSearch } from 'lucide-react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { scanNutritionLabel } from '@/lib/food-ai'
import { useToast } from '../ui/Toast'
import { openSettingsSoon } from '@/lib/appSettings'
import { useProStore } from '@/store/useProStore'
import { useAiUsageStore, aiRemaining } from '@/store/useAiUsageStore'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { LabelGuideModal } from './LabelGuideModal'
import { useThemeColors } from '@/lib/use-theme'


export function LabelMode({ onPick }) {
  const themeColors = useThemeColors()
  const { toast } = useToast()
  const [photo, setPhoto] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Обучающее окно «Как снимать этикетку» — по образцу подсказок
  // «тарелка» и «штрихкод» (просьба Кати 16.11): показывается один
  // раз при входе в режим, вернуть — ссылка под описанием режима
  const labelGuideSeen = useUiPrefsStore((s) => s.labelGuideSeen)
  const setLabelGuideSeen = useUiPrefsStore((s) => s.setLabelGuideSeen)
  const [guideOpen, setGuideOpen] = useState(false)

  // Автопоказ окна — один раз на устройство, при первом входе в режим
  useEffect(() => {
    if (!labelGuideSeen) setGuideOpen(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function closeGuide() {
    setGuideOpen(false)
    setLabelGuideSeen(true) // больше не показываем автоматически
  }

  // Дневной лимит ИИ-фото — общий пул с PhotoMode (блюдо + этикетка,
  // бесплатно 3 в день); Premium — безлимит
  const pro = useProStore((s) => s.pro)
  const photoLeft = useAiUsageStore((s) => aiRemaining(s, 'photo', pro))

  async function pickPhoto(useCamera) {
    setError('')
    const perm = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) {
      setError(
        useCamera
          ? 'Нужно разрешение на камеру (Настройки → Приложения → Expo Go)'
          : 'Нужно разрешение на фото (Настройки → Приложения → Expo Go)'
      )
      // Сами открываем настройки телефона (отзыв Кати: переход сразу)
      openSettingsSoon()
      return
    }
    const res = useCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.5, exif: false })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.5,
          exif: false,
        })
    if (res.canceled || !res.assets?.[0]?.uri) return
    const uri = res.assets[0].uri
    setPhoto(uri)
    await recognize(uri)
  }

  async function recognize(uri, force = false) {
    const usage = useAiUsageStore.getState()
    if (!usage.canUse('photo', pro)) {
      setError(
        'Дневной лимит бесплатных распознаваний фото исчерпан (3 в день) — общий для фото блюда и этикетки. ' +
          'Premium снимает лимит. Распознанный продукт сохраняется в «Свои продукты» и дальше добавляется без ИИ.'
      )
      return
    }
    setBusy(true)
    setError('')
    try {
      const item = await scanNutritionLabel(uri, undefined, force)
      // Списываем ТОЛЬКО успешное распознавание
      useAiUsageStore.getState().record('photo')
      toast({
        title: '🏷️ Этикетка распознана',
        description: force
          ? `${item.name}: ${item.kcal100} ккал / 100 г — свежий ответ нейросети`
          : `${item.name}: ${item.kcal100} ккал / 100 г — проверьте значения`,
      })
      onPick(item)
    } catch (e) {
      setError(e?.message || 'Не удалось прочитать этикетку — попробуйте ещё раз')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
      <Text className="px-1 font-sans text-[16.5px] leading-[19px] text-bear-sub">
        Сфотографируйте таблицу пищевой ценности с упаковки — калории и БЖУ на 100 г
        подставятся сами. Распознанные значения можно поправить перед добавлением.
      </Text>

      {/* Ссылка «как снимать этикетку» — вернуть обучающее окно вручную */}
      <Pressable
        onPress={() => setGuideOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Как снимать этикетку"
        className="mt-0.5 ml-1 flex-row items-center gap-1.5 self-start p-1 active:opacity-70"
      >
        <Info size={14} color={themeColors.link} />
        <Text className="font-semibold text-[13.5px] text-bear-link">
          Как снимать этикетку?
        </Text>
      </Pressable>

      {/* Остаток дневного лимита ИИ-фото: только для бесплатного тарифа */}
      {!pro ? (
        <Text className="mt-2 px-1 text-[13.5px] leading-[17px] text-bear-dim">
          {photoLeft > 0
            ? `ИИ-распознаваний фото осталось сегодня: ${photoLeft} из 3 (общий пул с фото блюда)`
            : 'Дневной лимит ИИ-фото исчерпан — Premium — безлимит.'}
        </Text>
      ) : null}

      {!photo ? (
        <View className="mt-3 gap-2">
          <Pressable
            onPress={() => pickPhoto(true)}
            accessibilityRole="button"
            accessibilityLabel="Снять этикетку камерой"
            className="flex-row items-center gap-3 rounded-2xl border border-bear-line bg-bear-overlay px-4 py-4 active:bg-bear-overlay2"
          >
            <View
              className="h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: '#0EA5E9' }}
            >
              <Camera size={19} color="#FFFFFF" />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="font-bold text-[17.5px] text-bear-text">Снять этикетку</Text>
              <Text className="font-sans text-[15px] text-bear-sub">Камера — таблицу крупным планом</Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => pickPhoto(false)}
            accessibilityRole="button"
            accessibilityLabel="Выбрать фото этикетки из галереи"
            className="flex-row items-center gap-3 rounded-2xl border border-bear-line bg-bear-overlay px-4 py-4 active:bg-bear-overlay2"
          >
            <View
              className="h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: '#0EA5E9' }}
            >
              <Images size={19} color="#FFFFFF" />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="font-bold text-[17.5px] text-bear-text">Из галереи</Text>
              <Text className="font-sans text-[15px] text-bear-sub">Уже снятое фото упаковки</Text>
            </View>
          </Pressable>
        </View>
      ) : (
        <View className="mt-3">
          <Image
            source={{ uri: photo }}
            style={{ width: '100%', height: 200, borderRadius: 16 }}
            resizeMode="cover"
          />
          <LinearGradient
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            colors={['#0EA5E9', '#2563EB']}
            style={{ position: 'absolute', top: 10, left: 10, borderRadius: 10, padding: 6 }}
          >
            <ScanSearch size={18} color="#FFFFFF" />
          </LinearGradient>
          {/* «Распознать заново» — свежий запрос к нейросети мимо кэша.
              Отзыв Кати 16.12: «сканирую разные этикетки — показывает
              молочные продукты» — так можно переспросить ИИ, если ответ
              выглядит чужим, не переснимая фото */}
          <Pressable
            onPress={() => recognize(photo, true)}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Распознать этикетку заново — свежий запрос к нейросети"
            className="mt-2 flex-row items-center justify-center gap-1.5 rounded-xl border border-bear-line bg-bear-overlay py-2.5 active:opacity-80"
          >
            <RefreshCcw size={15} color={themeColors.soft} />
            <Text className="font-semibold text-[16px] text-bear-soft">
              Распознать заново
            </Text>
          </Pressable>
        </View>
      )}

      {busy && (
        <View className="mt-4 flex-row items-center justify-center gap-2">
          <ActivityIndicator color={themeColors.accent} />
          <Text className="font-sans text-[17px] text-bear-sub">Читаем этикетку…</Text>
        </View>
      )}

      {error ? (
        <View className="mt-4 rounded-2xl border border-bear-line bg-bear-overlay px-4 py-3">
          <Text className="font-sans text-[16.5px] leading-[19px] text-bear-text">{error}</Text>
          <Pressable
            onPress={() => recognize(photo)}
            accessibilityRole="button"
            accessibilityLabel="Повторить распознавание"
            className="mt-2 flex-row items-center justify-center gap-1.5 rounded-xl bg-bear-overlay py-2 active:bg-bear-overlay2"
          >
            <RefreshCcw size={15} color={themeColors.soft} />
            <Text className="font-semibold text-[16.5px] text-bear-soft">Попробовать ещё раз</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Обучающее окно «Как снимать этикетку» */}
      <LabelGuideModal visible={guideOpen} onClose={closeGuide} />
    </ScrollView>
  )
}
