

import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { Camera, CloudUpload, Images, Info, RefreshCcw, ScanSearch } from 'lucide-react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { scanFoodImage, isOfflineError } from '@/lib/food-ai'
import { openSettingsSoon } from '@/lib/appSettings'
import { useIsOnline } from '@/lib/useIsOnline'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { useProStore } from '@/store/useProStore'
import { useAiUsageStore, aiRemaining } from '@/store/useAiUsageStore'
import { usePhotoQueueStore, MAX_ATTEMPTS } from '@/store/usePhotoQueueStore'
import { PORTION_CHIPS, applyPortion, portionActive } from '@/lib/portion-hint'
import { PhotoGuideModal } from './PhotoGuideModal'
import { useThemeColors } from '@/lib/use-theme'

export function PhotoMode({ source, onPick }) {
  const themeColors = useThemeColors()
  const [photo, setPhoto] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const [note, setNote] = useState('')

  const [hint, setHint] = useState('')

  const setPortion = (g) => setHint((h) => applyPortion(h, g))

  const online = useIsOnline()
  const queued = usePhotoQueueStore((s) => s.items)
  const addToQueue = usePhotoQueueStore((s) => s.add)
  const removeQueued = usePhotoQueueStore((s) => s.remove)
  const markFailedQueued = usePhotoQueueStore((s) => s.markFailed)

  const runningRef = useRef(false)

  const photoGuideSeen = useUiPrefsStore((s) => s.photoGuideSeen)
  const setPhotoGuideSeen = useUiPrefsStore((s) => s.setPhotoGuideSeen)
  const [guideOpen, setGuideOpen] = useState(false)

  const pro = useProStore((s) => s.pro)
  const photoLeft = useAiUsageStore((s) => aiRemaining(s, 'photo', pro))

  useEffect(() => {
    if (source === 'camera' && !photoGuideSeen) setGuideOpen(true)

  }, [])

  function closeGuide() {
    setGuideOpen(false)
    setPhotoGuideSeen(true)
  }

  const isCamera = source === 'camera'
  const Icon = isCamera ? Camera : Images

  async function pickPhoto() {
    setError('')
    const perm = isCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) {
      setError(isCamera
        ? 'Нужно разрешение на камеру (Настройки → Приложения → Expo Go)'
        : 'Нужно разрешение на фото (Настройки → Приложения → Expo Go)')

      openSettingsSoon()
      return
    }
    const res = isCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.4, exif: false })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.4,
          exif: false,
        })
    if (!res.canceled && res.assets?.[0]?.uri) {
      setPhoto(res.assets[0].uri)
      setHint('')
    }
  }

  async function recognize() {
    if (!photo || busy) return
    const usage = useAiUsageStore.getState()
    if (!usage.canUse('photo', pro)) {
      setError(
        'Дневной лимит бесплатных распознаваний фото исчерпан (3 в день). ' +
          'Premium снимает лимит: безлимитный чат, фото и голос. ' +
          'Записи еды без ИИ работают как всегда.'
      )
      return
    }
    setBusy(true)
    setError('')
    setNote('')
    try {
      const items = await scanFoodImage(photo, undefined, hint)

      useAiUsageStore.getState().record('photo')
      onPick(items[0])
      setHint('')
    } catch (e) {
      if (isOfflineError(e)) {

        const added = addToQueue(photo, hint)
        setPhoto(null)
        setHint('')
        setNote(
          added
            ? 'Нет интернета — фото сохранено в очередь. Как только сеть появится, приложение само его распознает.'
            : 'Нет интернета — это фото уже ждёт в очереди. Приложение само распознает его при появлении сети.'
        )
      } else {
        setError(String(e?.message || e))
      }
    } finally {
      setBusy(false)
    }
  }

  const [queueTick, setQueueTick] = useState(0)

  useEffect(() => {
    if (!online || busy || photo || runningRef.current) return
    if (!queued.length) return

    if (!useAiUsageStore.getState().canUse('photo', pro)) return

    const now = Date.now()
    const next = queued.find((it) => !it.nextAttemptAt || now >= it.nextAttemptAt)
    if (!next) {

      const earliest = Math.min(
        ...queued.map((it) => it.nextAttemptAt || 0).filter(Boolean)
      )
      const timer = setTimeout(
        () => setQueueTick((x) => x + 1),
        Math.max(1000, earliest - now)
      )
      return () => clearTimeout(timer)
    }
    runningRef.current = true
    ;(async () => {
      try {
        setPhoto(next.uri)

        setHint(next.hint || '')
        setNote('Распознаём фото из очереди…')
        try {
          const items = await scanFoodImage(next.uri, undefined, next.hint)
          removeQueued(next.id)
          setNote('')
          onPick(items[0])
          setHint('')
        } catch (e) {
          if (isOfflineError(e)) {

            setPhoto(null)
            setHint('')
            setNote('Интернет пропал — фото осталось в очереди, распознаем при появлении сети')
          } else {
            markFailedQueued(next.id)
            if ((next.attempts || 0) + 1 >= MAX_ATTEMPTS) {
              removeQueued(next.id)
              setPhoto(null)
              setHint('')
              setNote('')
              setError(`Фото из очереди не удалось распознать (${String(e?.message || e)}) — оно удалено из очереди`)
            } else {
              setPhoto(null)
              setHint('')
              setNote('Фото из очереди пока не распозналось — попробуем ещё раз через минуту-другую')
            }
          }
        }
      } finally {
        runningRef.current = false
      }
    })()

  }, [online, queued, photo, busy, queueTick, pro, photoLeft])

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
      <View className="mb-3 flex-row items-center gap-2">
        <Icon size={20} color={themeColors.accentSoft} />
        <Text className="font-bold text-[20px] text-bear-text">
          {isCamera ? 'Сканер еды' : 'Фото из галереи'}
        </Text>
      </View>

      {photo ? (
        <View>
          <Image
            source={{ uri: photo }}
            className="h-[200px] w-full rounded-2xl border border-bear-line"
            resizeMode="cover"
          />
          <Text className="mt-2 text-[15px] leading-[17px] text-bear-sub">
            Проверьте фото перед отправкой: если блюдо не в кадре или снимок размыт —
            нажмите «Другое фото» и переснимите.
          </Text>

          { }
          <Text className="mt-3 font-sans text-[15px] font-semibold uppercase text-bear-sub">
            Что на тарелке и сколько (необязательно)
          </Text>
          <TextInput
            value={hint}
            onChangeText={setHint}
            maxLength={200}
            multiline
            accessibilityLabel="Описание тарелки: что и сколько"
            placeholder="Например: пюре 200 г, салат из свёклы 100 г, рыба 150 г"
            placeholderTextColor={themeColors.dim}
            className="mt-1.5 min-h-[70px] rounded-2xl border border-bear-line bg-bear-overlay px-4 py-2.5 text-[17.5px] leading-[21px] text-bear-text"
          />

          { }
          <View className="mt-2 flex-row flex-wrap gap-2">
            {PORTION_CHIPS.map((g) => {
              const active = portionActive(hint, g)
              const chip = (
                <View className="flex-row items-center px-3.5 py-2">
                  <Text
                    className="font-semibold text-[14.5px]"
                    style={{ color: active ? themeColors.accentOn : themeColors.soft }}
                  >
                    {`Порция ${g} г`}
                  </Text>
                </View>
              )
              return (
                <Pressable
                  key={g}
                  onPress={() => setPortion(g)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Порция ${g} грамм: дописать в описание тарелки`}
                  className="overflow-hidden rounded-full active:opacity-70"
                  style={{ borderWidth: 1, borderColor: active ? 'transparent' : themeColors.line }}
                >
                  {active ? (
                    <LinearGradient
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      colors={[themeColors.accentBright, themeColors.accent]}
                    >
                      {chip}
                    </LinearGradient>
                  ) : (
                    <View className="bg-bear-overlay">{chip}</View>
                  )}
                </Pressable>
              )
            })}
          </View>
        </View>
      ) : (
        <View className="h-[200px] w-full items-center justify-center rounded-2xl border border-dashed border-bear-line bg-bear-overlay">
          <ScanSearch size={36} color={themeColors.dim} />
          <Text className="mt-2 px-6 text-center text-[16.5px] text-bear-sub">
            Сфотографируйте блюдо — ИИ определит продукт и калорийность
          </Text>
          { }
          <Pressable
            onPress={() => setGuideOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Как фотографировать еду: открыть подсказку"
            className="mt-2.5 flex-row items-center gap-1.5 rounded-full border border-bear-line bg-bear-overlay px-3.5 py-2 active:bg-bear-overlay2"
          >
            <Info size={14} color={themeColors.accentSoft} />
            <Text className="font-semibold text-[14.5px] text-bear-sub">
              Как фотографировать?
            </Text>
          </Pressable>
        </View>
      )}

      {error ? (
        <Text className="mt-3 text-[16.5px] leading-[19px] text-bear-bad">{error}</Text>
      ) : null}
      {note ? (
        <Text className="mt-3 text-[15.5px] leading-[19px] text-[#93C5FD]">{note}</Text>
      ) : null}

      { }
      {!pro ? (
        <Text className="mt-3 text-[14.5px] leading-[18px] text-bear-dim">
          {photoLeft > 0
            ? `ИИ-распознаваний фото осталось сегодня: ${photoLeft} из 3 · Premium — безлимит`
            : 'Дневной лимит ИИ-фото исчерпан — Premium — безлимит. Ввод без ИИ (поиск, штрих-код, свои продукты) работает как всегда.'}
        </Text>
      ) : null}

      { }
      {queued.length > 0 && (
        <View className="mt-3 flex-row items-center gap-2 rounded-2xl border border-bear-accentBorder bg-bear-accentFaint px-3.5 py-2.5">
          <CloudUpload size={16} color={themeColors.accentSoft} />
          <Text
            numberOfLines={3}
            maxFontSizeMultiplier={1.2}
            className="min-w-0 flex-1 font-sans text-[14px] leading-[18px] text-bear-sub"
          >
            {`В очереди: ${queued.length} фото — распознаем автоматически, как только появится интернет`}
          </Text>
        </View>
      )}

      <View className="mt-4 flex-row gap-2">
        <Pressable
          onPress={pickPhoto}
          className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-bear-line bg-bear-overlay py-3.5 active:bg-bear-overlay2"
        >
          <RefreshCcw size={18} color={themeColors.soft} />
          <Text className="font-semibold text-[17.5px] text-bear-text">
            {photo ? 'Другое фото' : isCamera ? 'Сделать фото' : 'Выбрать фото'}
          </Text>
        </Pressable>
        <Pressable
          onPress={recognize}
          disabled={!photo || busy}
          className={`flex-1 overflow-hidden rounded-2xl ${!photo || busy ? 'opacity-40' : ''}`}
        >
          { }
          <LinearGradient
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              paddingVertical: 14,
            }}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <ScanSearch size={18} color="#FFFFFF" />
            )}
            <Text className="font-bold text-[17.5px] text-white">
              {busy ? 'Распознаём…' : 'Распознать'}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>

      <Text className="mt-3 text-[15px] leading-[18px] text-bear-sub">
        Фото отправляется нейросети прямо с телефона. Нет интернета — фото
        сохранится в очередь: приложение само распознает его, когда сеть
        появится.
      </Text>

      { }
      <PhotoGuideModal visible={guideOpen} onClose={closeGuide} />
    </ScrollView>
  )
}
