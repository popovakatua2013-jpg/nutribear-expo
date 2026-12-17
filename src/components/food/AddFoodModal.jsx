

import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { Calendar, ChevronDown, ChevronLeft, Clock } from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'
import { useSheetPad } from '@/lib/useSheetPad'
import { MealTabs } from './MealTabs'
import { AddHub } from './AddHub'
import { BaseMode } from './BaseMode'
import { BarcodeMode } from './BarcodeMode'
import { LabelMode } from './LabelMode'
import { PhotoMode } from './PhotoMode'
import { VoiceMode } from './VoiceMode'
import { SelectedFood } from './SelectedFood'
import { MEALS } from '@/lib/data/meals'
import { useFoodStore } from '@/store/useFoodStore'
import { useThemeColors } from '@/lib/use-theme'

function DayPill({ active, icon: Icon, label, onPress }) {
  const themeColors = useThemeColors()
  const tint = active ? themeColors.accentSoft : themeColors.dim
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`Записать за: ${label}`}
      className={`flex-row items-center gap-1.5 rounded-full border px-3.5 py-2 active:opacity-80 ${
        active ? 'border-bear-accentBorder bg-bear-accentFaint3' : 'border-bear-line bg-bear-overlay'
      }`}
    >
      <Icon size={15} color={tint} />
      <Text
        className={`font-semibold text-[14.5px] ${active ? 'text-bear-text' : 'text-bear-sub'}`}
      >
        {label}
      </Text>
      <ChevronDown size={14} color={tint} />
    </Pressable>
  )
}

export function AddFoodModal({ open, onClose, mealId, onMealIdChange, initialPick = null, onPickConsumed = () => {} }) {
  const themeColors = useThemeColors()
  const insets = useSafeAreaInsets()

  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  const customMeals = useFoodStore((s) => s.customMeals)

  const selectedCustom = customMeals.find((m) => m.id === mealId)
  const meals = selectedCustom
    ? [...MEALS, { id: selectedCustom.id, name: selectedCustom.name, short: selectedCustom.name }]
    : MEALS
  const [mode, setMode] = useState('hub')
  const [picked, setPicked] = useState(null)

  const [searching, setSearching] = useState(false)

  const [dayOff, setDayOff] = useState(0)

  const meal = meals.find((m) => m.id === mealId) || meals[0]

  useEffect(() => {
    if (open && initialPick) {
      setPicked(initialPick)
      onPickConsumed()
    }
  }, [open, initialPick, onPickConsumed])

  function close() {
    setMode('hub')
    setPicked(null)
    setDayOff(0)
    onClose()
  }

  function back() {
    setMode('hub')
    setPicked(null)
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      { }
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={kb.onLayout}
        className="flex-1 justify-end bg-black/60 px-3"
        style={{ paddingBottom: sheetPad }}
      >
        <View
          className={`overflow-hidden rounded-3xl border border-bear-line bg-bear-pop ${
            searching ? 'h-full' : 'h-[85%]'
          }`}

          style={searching ? { paddingTop: insets.top } : undefined}
        >
          {picked ? (
            <SelectedFood
              key={picked.name}
              mealId={mealId}
              meal={meal}

              meals={meals}
              onMealChange={onMealIdChange}
              item={picked}
              dayOff={dayOff}
              onDayOffChange={setDayOff}
              onBack={back}
              onClose={close}
            />
          ) : (
            <>
              { }
              <View className="border-b border-bear-line px-5 pb-3 pt-4">
                <View className="flex-row items-center justify-between">
                  <View className="min-w-0 flex-1 pr-2">
                    <Text className="font-bold text-[20px] text-bear-text">
                      Добавить приём пищи
                    </Text>
                  </View>
                  <ModalClose onPress={close} />
                </View>
                {searching ? (

                  <Text
                    numberOfLines={1}
                    className="mt-1.5 font-sans text-[14.5px] text-bear-sub"
                  >
                    {`Запись в «${meal.name}» · ${dayOff ? 'вчера' : 'сегодня'}`}
                  </Text>
                ) : (
                  <MealTabs meals={meals} mealId={mealId} onChange={onMealIdChange} />
                )}

                { }
                {!searching && (
                  <View className="mt-2.5 flex-row items-center gap-2">
                    <DayPill
                      active={dayOff === 0}
                      icon={Calendar}
                      label="Сегодня"
                      onPress={() => setDayOff(0)}
                    />
                    <DayPill
                      active={dayOff === 1}
                      icon={Clock}
                      label="Вчера"
                      onPress={() => setDayOff(1)}
                    />
                  </View>
                )}
              </View>

              { }
              <View className="min-h-0 flex-1 px-5 pb-4 pt-3">
                {mode !== 'hub' && (
                  <Pressable
                    onPress={() => setMode('hub')}
                    accessibilityRole="button"
                    className="mb-3 flex-row items-center gap-1 self-start"
                  >
                    <ChevronLeft size={18} color={themeColors.sub} />
                    <Text className="font-semibold text-[16.5px] text-bear-sub">
                      Все способы
                    </Text>
                  </Pressable>
                )}

                {mode === 'hub' && (
                  <AddHub
                    mealId={mealId}
                    dayOff={dayOff}
                    onPick={setPicked}
                    onSelect={setMode}

                    onSearchActiveChange={setSearching}
                  />
                )}
                {mode === 'barcode' && <BarcodeMode onPick={setPicked} onSwitchLabel={() => setMode('label')} />}
                {mode === 'scan' && <PhotoMode source="camera" onPick={setPicked} />}
                {mode === 'voice' && (

                  <VoiceMode onPick={setPicked} mealId={mealId} mealName={meal?.name || ''} dayOff={dayOff} onClose={close} />
                )}
                {mode === 'gallery' && <PhotoMode source="library" onPick={setPicked} />}
                {mode === 'label' && <LabelMode onPick={setPicked} />}
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
