

import { useEffect, useRef, useState } from 'react'
import { Alert, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { LinearGradient } from 'expo-linear-gradient'
import { Camera, ChevronDown, ChevronRight, Trash2, X } from 'lucide-react-native'
import { useProgressPhotosStore } from '@/store/useProgressPhotosStore'
import { deletePhotoFile, savePhoto } from '@/lib/photos'
import { useToast } from '../ui/Toast'
import { NeonCard } from '../ui/NeonCard'
import { toastAndOpenSettings } from '@/lib/appSettings'
import { withAlpha } from '@/lib/themes'
import { useThemeColors } from '@/lib/use-theme'

const MAX = 1.25

const DELETE_CONFIRM_MS = 2600

const shortDay = (iso) =>
  new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })

export function ProgressPhotos() {
  const themeColors = useThemeColors()
  const items = useProgressPhotosStore((s) => s.items)
  const addPhoto = useProgressPhotosStore((s) => s.addPhoto)
  const removePhoto = useProgressPhotosStore((s) => s.removePhoto)
  const { toast } = useToast()
  const [preview, setPreview] = useState(null)

  const [expanded, setExpanded] = useState(false)

  const [confirmDel, setConfirmDel] = useState(false)
  const delTimer = useRef(null)

  const newest = items[0]
  const oldest = items.length > 1 ? items[items.length - 1] : null

  async function pick(source) {

    try {
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm?.granted) {

        toastAndOpenSettings(toast, {
          title: 'Нужно разрешение',
          description:
            source === 'camera'
              ? 'Разрешите доступ к камере в настройках телефона'
              : 'Разрешите доступ к фото в настройках телефона',
        })
        return
      }
    } catch {

    }
    const opts = {
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    }
    const req =
      source === 'camera'
        ? ImagePicker.launchCameraAsync(opts)
        : ImagePicker.launchImageLibraryAsync(opts)
    req
      .then(async (res) => {
        if (res.canceled) return
        const uri = res.assets?.[0]?.uri
        if (!uri) return
        try {
          const saved = await savePhoto(uri)
          addPhoto(saved)
          setExpanded(true)
          toast({
            title: '📸 Фото добавлено',
            description: items.length === 0 ? 'Это ваше фото «до» — продолжайте!' : undefined,
          })
        } catch {
          toast({ title: 'Не удалось сохранить фото' })
        }
      })
      .catch(() => toast({ title: 'Не удалось открыть камеру или галерею' }))
  }

  function onAdd() {
    Alert.alert('Добавить фото', undefined, [
      { text: 'Камера', onPress: () => pick('camera') },
      { text: 'Из галереи', onPress: () => pick('library') },
      { text: 'Отмена', style: 'cancel' },
    ])
  }

  useEffect(() => {
    setConfirmDel(false)
    return () => {
      if (delTimer.current) clearTimeout(delTimer.current)
    }
  }, [preview?.id])

  function removePreview() {
    if (!preview) return
    if (!confirmDel) {

      setConfirmDel(true)
      if (delTimer.current) clearTimeout(delTimer.current)
      delTimer.current = setTimeout(() => setConfirmDel(false), DELETE_CONFIRM_MS)
      return
    }
    if (delTimer.current) clearTimeout(delTimer.current)
    setConfirmDel(false)
    deletePhotoFile(preview.uri)
    removePhoto(preview.id)
    setPreview(null)
    toast({ title: '🗑 Фото удалено' })
  }

  return (

    <NeonCard accessibilityLabel="Фото прогресса" className="p-5 overflow-hidden">
      <View className="flex-row items-center justify-between gap-2">
        { }
        <Pressable
          onPress={() => items.length > 0 && setExpanded((v) => !v)}
          disabled={items.length === 0}
          accessibilityRole={items.length > 0 ? 'button' : undefined}
          accessibilityLabel={
            items.length > 0
              ? expanded
                ? 'Свернуть фото прогресса'
                : `Развернуть фото прогресса: ${items.length} фото`
              : 'Фото прогресса'
          }
          className="min-w-0 flex-1 flex-row items-center gap-1.5 active:opacity-70"
        >
          <Text className="font-bold text-[20px] tracking-tight text-bear-text">
            Фото прогресса
          </Text>
          {items.length > 0 &&
            (expanded ? (
              <ChevronDown size={18} color={themeColors.dim} />
            ) : (
              <ChevronRight size={18} color={themeColors.dim} />
            ))}
        </Pressable>
        { }
        <Pressable
          onPress={onAdd}
          accessibilityLabel="Добавить фото прогресса"
          accessibilityRole="button"
          className="h-11 w-11 items-center justify-center overflow-hidden rounded-full active:opacity-80"
          style={{
            elevation: 5,
            shadowColor: themeColors.accent,
            shadowOpacity: 0.5,
            shadowRadius: 9,
          }}
        >
          <LinearGradient
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}
            style={[StyleSheet.absoluteFillObject, { borderRadius: 22 }]}
          />
          <Camera size={23} color="#FFFFFF" strokeWidth={2.2} />
        </Pressable>
      </View>

      { }
      {items.length > 0 && !expanded ? (
        <Pressable
          onPress={() => setExpanded(true)}
          accessibilityRole="button"
          accessibilityLabel="Показать фото прогресса"
          className="mt-3 flex-row items-center gap-2.5 rounded-2xl border border-bear-line bg-bear-card2 px-3 py-2 active:opacity-70"
        >
          { }
          <Image
            source={{ uri: newest.uri }}
            accessibilityLabel="Превью последнего фото"
            style={{ width: 34, height: 34, borderRadius: 10 }}
            resizeMode="cover"
          />
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={MAX}
            className="min-w-0 flex-1 font-sans text-[16px] text-bear-sub2"
          >
            {items.length === 1
              ? `1 фото скрыто · снято ${shortDay(newest.date)}`
              : `${items.length} фото скрыто · последнее ${shortDay(newest.date)}`}
          </Text>
          <Text className="shrink-0 font-semibold text-[15px] text-bear-link">Показать</Text>
        </Pressable>
      ) : items.length > 0 ? (
        <>
          { }
          {oldest && newest && oldest.id !== newest.id ? (
        <View className="mt-3 flex-row gap-2.5">
          <View className="min-w-0 flex-1">
            <Image
              source={{ uri: oldest.uri }}
              accessibilityLabel="Фото до"
              style={{ width: '100%', aspectRatio: 1, borderRadius: 14 }}
              resizeMode="cover"
            />
            <Text maxFontSizeMultiplier={MAX} className="mt-1.5 font-semibold text-[15px] text-bear-soft">
              До · {shortDay(oldest.date)}
            </Text>
          </View>
          <View className="min-w-0 flex-1">
            <Image
              source={{ uri: newest.uri }}
              accessibilityLabel="Фото сейчас"
              style={{ width: '100%', aspectRatio: 1, borderRadius: 14 }}
              resizeMode="cover"
            />
            <Text maxFontSizeMultiplier={MAX} className="mt-1.5 font-semibold text-[15px] text-bear-link">
              Сейчас · {shortDay(newest.date)}
            </Text>
          </View>
        </View>
      ) : null}

          { }
          <View className="mt-3 flex-row flex-wrap" style={{ gap: 6 }}>
            {items.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => setPreview(p)}
                accessibilityLabel={`Фото от ${shortDay(p.date)} — открыть`}
                style={{ width: '31%', aspectRatio: 1 }}
                className="overflow-hidden rounded-xl active:opacity-80"
              >
                <Image source={{ uri: p.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <Text maxFontSizeMultiplier={MAX} className="mt-2 font-sans text-[16px] leading-snug text-bear-sub2">
          Снимайте фигуру раз в пару недель в одном и том же ракурсе —
          здесь появится сравнение «до/после». Фото остаются только на
          вашем устройстве и не видны, пока вы сами их не откроете.
        </Text>
      )}

      { }
      <Modal visible={Boolean(preview)} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <View className="flex-1 bg-black/90 px-5 pt-12 pb-8">
          <View className="flex-row items-center justify-between">
            <Text className="font-semibold text-[17.5px] text-white/80">
              {preview ? `Фото · ${shortDay(preview.date)}` : ''}
            </Text>
            <Pressable
              onPress={() => setPreview(null)}
              accessibilityLabel="Закрыть фото"
              className="rounded-full bg-bear-overlay2 p-2"
            >
              <X hitSlop={10} size={22} color="#FFFFFF" />
            </Pressable>
          </View>
          {preview ? (
            <Image
              source={{ uri: preview.uri }}
              style={{ flex: 1, borderRadius: 18, marginTop: 12 }}
              resizeMode="contain"
            />
          ) : null}
          <Pressable
            onPress={removePreview}
            accessibilityLabel={
              confirmDel ? 'Нажмите ещё раз, чтобы удалить фото' : 'Удалить фото'
            }
            accessibilityRole="button"

            className="mt-4 flex-row items-center justify-center gap-2 rounded-2xl py-3 active:opacity-80"
            style={{
              borderWidth: 1,
              borderColor: confirmDel ? themeColors.bad : withAlpha(themeColors.bad, 0.35),
              backgroundColor: confirmDel ? withAlpha(themeColors.bad, 0.28) : withAlpha(themeColors.bad, 0.1),
            }}
          >
            <Trash2 size={19} color={themeColors.bad} />
            <Text className="font-bold text-[17.5px]" style={{ color: themeColors.bad }}>
              {confirmDel ? 'Точно удалить? Нажмите ещё раз' : 'Удалить фото'}
            </Text>
          </Pressable>
        </View>
      </Modal>
    </NeonCard>
  )
}
