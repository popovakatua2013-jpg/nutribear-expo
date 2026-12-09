// Переименование своего перекуса («свои» названия приёмов — просьба
// Кати 08.12: например «Полдник» вместо «Перекус 2»). Одно окно на оба
// места управления секциями: «Все приёмы пищи» и шапки секций на
// Главной. Сохранение — через renameCustomMeal в сторе: имя видят
// дневник, вкладки приёмов, история и повтор дня сразу.

import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native'
import ModalClose from '../ui/ModalClose'
import { useFoodStore } from '@/store/useFoodStore'
import { useToast } from '../ui/Toast'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'
import { useSheetPad } from '@/lib/useSheetPad'
import { useThemeColors } from '@/lib/use-theme'

// Тот же лимит, что в renameCustomMeal (сторе) — обрезка на вводе,
// чтобы текстовое поле не позволяло набрать больше
export const MEAL_NAME_MAX = 24

export function RenameMealModal({ open, meal, onClose = () => {} }) {
  const themeColors = useThemeColors()
  const renameCustomMeal = useFoodStore((s) => s.renameCustomMeal)
  const { toast } = useToast()
  // Поле с autoFocus — клавиатура открывается сразу: на Android окно Modal
  // само не ужмётся, отступ считает useKeyboardGuard (аудит клавиатуры
  // Кати 09.12 — «клавиатура закрывает поле ввода»)
  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  // Черновик имени: при каждом открытии — текущее имя секции
  const [name, setName] = useState('')

  useEffect(() => {
    if (open) setName(meal?.name || '')
  }, [open, meal])

  function close() {
    onClose()
  }

  function save() {
    const clean = String(name || '').trim()
    if (!clean) {
      toast({
        title: '✏️ Введите название',
        description: 'Например: Полдник, Второй ужин',
      })
      return
    }
    if (clean === meal?.name) {
      close()
      return
    }
    renameCustomMeal(meal.id, clean)
    toast({
      title: '✏️ Переименовано',
      description: `Приём теперь называется «${String(clean).slice(0, MEAL_NAME_MAX)}»`,
    })
    close()
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      {/* Клавиатура не накрывает окно: iOS — behavior="padding", Android —
          ручной отступ из useKeyboardGuard */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={kb.onLayout}
        className="flex-1 justify-end bg-black/60 px-3"
        style={{ paddingBottom: sheetPad }}
        // Тап по затемнению закрывает, тап по самой шторке — нет
        pointerEvents="box-none"
      >
        <Pressable className="flex-1" onPress={close} accessibilityLabel="Закрыть окно" pointerEvents="box-none" />
        <View className="rounded-3xl border border-bear-line bg-bear-pop p-5">
          <View className="flex-row items-center justify-between">
            <View className="min-w-0 flex-1 pr-2">
              <Text className="font-bold text-[20px] text-bear-text">Название приёма</Text>
              <Text className="mt-0.5 font-sans text-[15px] text-bear-sub">
                Например: Полдник, Второй ужин
              </Text>
            </View>
            <ModalClose onPress={close} label="Закрыть переименование" />
          </View>

          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={MEAL_NAME_MAX}
            selectTextOnFocus
            autoFocus
            placeholder="Полдник"
            placeholderTextColor={themeColors.dim}
            accessibilityLabel="Новое название приёма пищи"
            onSubmitEditing={save}
            returnKeyType="done"
            maxFontSizeMultiplier={1.3}
            className="mt-4 rounded-2xl border border-bear-line bg-bear-card2 px-4 py-3 text-[18px] text-bear-text"
          />
          <Text className="mt-1 self-end font-sans text-[13px] text-bear-dim">
            {`${name.length}/${MEAL_NAME_MAX}`}
          </Text>

          <View className="mt-3 flex-row gap-2.5">
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Отменить переименование"
              className="flex-1 rounded-2xl border border-bear-line py-3 active:opacity-70"
            >
              <Text className="text-center font-semibold text-[17px] text-bear-sub">Отмена</Text>
            </Pressable>
            <Pressable
              onPress={save}
              accessibilityRole="button"
              accessibilityLabel="Сохранить название приёма"
              className="flex-1 rounded-2xl py-3 active:opacity-80"
              style={{ backgroundColor: themeColors.accent }}
            >
              <Text
                className="text-center font-bold text-[17px]"
                style={{ color: themeColors.accentOn }}
              >
                Сохранить
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
