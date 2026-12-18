

import { useEffect, useMemo, useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Check, Pencil, RotateCcw } from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { INTENSITY_LEVELS, intensityMet, kcalBurned, parseManualKcal } from '@/lib/data/exercises'
import { formatNum } from '@/lib/format'
import { WheelPicker } from './WheelPicker'
import { useThemeColors } from '@/lib/use-theme'

const MIN_MAX = 180

export function WheelTimeModal({ open, onClose, exercise, weightKg, initialMinutes = 0, onApply }) {
  const themeColors = useThemeColors()
  const [level, setLevel] = useState('mid')
  const [minutes, setMinutes] = useState(30)
  const [seconds, setSeconds] = useState(0)

  const [manualKcal, setManualKcal] = useState(null)
  const [editingKcal, setEditingKcal] = useState(false)

  const insets = useSafeAreaInsets()

  const kb = useKeyboardGuard()

  const styles = makeStyles(themeColors)

  useEffect(() => {
    if (!open) return
    const m = Number(initialMinutes) || 0
    if (m > 0) {
      setMinutes(Math.min(MIN_MAX, Math.max(1, Math.floor(m))))
      setSeconds(Math.min(55, Math.round(((m - Math.floor(m)) * 60) / 5) * 5))
    } else {
      setMinutes(exercise?.typ || 30)
      setSeconds(0)
    }
    if (exercise) {
      const near = INTENSITY_LEVELS.reduce((a, b) =>
        Math.abs(b.met - exercise.met) < Math.abs(a.met - exercise.met) ? b : a,
      )
      setLevel(near.id)
    } else {
      setLevel('mid')
    }

    setManualKcal(null)
    setEditingKcal(false)
  }, [open, exercise, initialMinutes])

  const LEVELS = useMemo(
    () => INTENSITY_LEVELS.map((l) => ({ value: l.id, label: l.label })),
    [],
  )
  const MINS = useMemo(
    () => Array.from({ length: MIN_MAX }, (_, i) => ({ value: i + 1, label: `${i + 1} мин` })),
    [],
  )
  const SECS = useMemo(
    () => Array.from({ length: 12 }, (_, i) => ({ value: i * 5, label: `${i * 5} с` })),
    [],
  )

  const w = Number(weightKg) || 0
  const totalMinutes = minutes + seconds / 60
  const kcalAuto = w > 0 ? kcalBurned(intensityMet(level), w, totalMinutes) : 0

  const manualNum = manualKcal === null ? null : parseManualKcal(manualKcal)
  const isManual = manualNum !== null

  function startEditKcal() {
    setManualKcal(isManual ? String(manualNum) : kcalAuto > 0 ? String(kcalAuto) : '')
    setEditingKcal(true)
  }

  function confirmKcal() {
    if (parseManualKcal(manualKcal) === null) setManualKcal(null)
    setEditingKcal(false)
  }

  function resetKcal() {
    setManualKcal(null)
    setEditingKcal(false)
  }

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} onLayout={kb.onLayout}>
        <Pressable
          style={[
            styles.sheet,
            { paddingBottom: kb.padBottom > 0 ? kb.padBottom + 12 : Math.max(34, insets.bottom + 12) },
          ]}
          onPress={() => {}}
        >
          <View style={styles.head}>
            <Text style={styles.title} numberOfLines={1}>
              {exercise ? `${exercise.emoji} ${exercise.name}` : 'Время и интенсивность'}
            </Text>
            <ModalClose onPress={onClose} label="Закрыть счётчик" />
          </View>
          <Text style={styles.sub}>
            Крути барабаны — калории считаются сами. Замер с браслета — барабан «Секунды». Свою цифру можно вписать вручную
          </Text>

          <View style={styles.wheels}>
            <View style={styles.wheelCol}>
              <Text style={styles.wheelLabel}>Интенсивность</Text>
              <WheelPicker
                data={LEVELS}
                value={level}
                onChange={setLevel}
                width={128}
                accessibilityLabel="Интенсивность тренировки"
              />
            </View>
            <View style={styles.wheelCol}>
              <Text style={styles.wheelLabel}>Время</Text>
              <WheelPicker
                data={MINS}
                value={minutes}
                onChange={setMinutes}
                width={100}
                accessibilityLabel="Время тренировки в минутах"
              />
            </View>
            <View style={styles.wheelCol}>
              <Text style={styles.wheelLabel}>Секунды</Text>
              <WheelPicker
                data={SECS}
                value={seconds}
                onChange={setSeconds}
                width={86}
                accessibilityLabel="Секунды тренировки"
              />
            </View>
          </View>

          { }
          {editingKcal ? (
            <View style={styles.kcalRow}>
              <TextInput
                value={manualKcal ?? ''}
                onChangeText={setManualKcal}
                keyboardType="number-pad"
                maxLength={5}
                autoFocus
                selectTextOnFocus
                placeholder="ккал"
                placeholderTextColor={themeColors.dim}
                accessibilityLabel="Калории вручную"
                style={styles.kcalInput}
              />
              <Pressable
                onPress={confirmKcal}
                style={styles.kcalChip}
                accessibilityRole="button"
                accessibilityLabel="Применить ручные калории"
              >
                <Check size={13} color={themeColors.accentSoft} />
                <Text style={styles.kcalChipText}>ОК</Text>
              </Pressable>
              <Pressable
                onPress={resetKcal}
                style={styles.kcalChip}
                accessibilityRole="button"
                accessibilityLabel="Вернуть автоподсчёт калорий"
              >
                <RotateCcw size={13} color={themeColors.soft} />
                <Text style={styles.kcalChipText}>авто</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.kcalCol}>
              <View style={styles.kcalRow}>
                <Text style={styles.kcal} numberOfLines={1}>
                  {isManual
                    ? `${formatNum(manualNum)} ккал · вручную`
                    : w > 0
                      ? `≈ ${formatNum(kcalAuto)} ккал при ${Math.round(w)} кг`
                      : 'Укажи вес в профиле — покажем калории'}
                </Text>
                <Pressable
                  onPress={startEditKcal}
                  style={styles.kcalChip}
                  accessibilityRole="button"
                  accessibilityLabel="Вписать калории вручную"
                >
                  <Pencil size={12} color={themeColors.accentSoft} />
                  <Text style={styles.kcalChipText}>править</Text>
                </Pressable>
                {isManual && (
                  <Pressable
                    onPress={resetKcal}
                    style={styles.kcalChip}
                    accessibilityRole="button"
                    accessibilityLabel="Вернуть автоподсчёт калорий"
                  >
                    <RotateCcw size={12} color={themeColors.soft} />
                    <Text style={styles.kcalChipText}>авто</Text>
                  </Pressable>
                )}
              </View>
              {isManual && w > 0 && Math.abs(manualNum - kcalAuto) > 5 && (
                <Text style={styles.kcalHint} numberOfLines={1}>
                  по расчёту при {Math.round(w)} кг было бы ≈ {formatNum(kcalAuto)} ккал
                </Text>
              )}
            </View>
          )}

          <Pressable
            onPress={() => onApply({ minutes: Math.round(totalMinutes * 100) / 100, kcal: isManual ? manualNum : w > 0 ? kcalAuto : null })}
            style={styles.doneBtn}
            accessibilityRole="button"
            accessibilityLabel="Применить время и интенсивность"
          >
            <Text style={styles.doneText}>Готово</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const makeStyles = (C) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: C.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 16,
    paddingHorizontal: 20,

    gap: 10,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    fontFamily: 'Inter_600SemiBold',
    color: C.text,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: C.pop,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sub: {
    fontSize: 12.5,
    fontFamily: 'Inter_400Regular',
    color: C.sub2,
    lineHeight: 17,
  },
  wheels: { flexDirection: 'row', justifyContent: 'center', gap: 20 },
  wheelCol: { alignItems: 'center' },

  wheelLabel: {
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'Inter_600SemiBold',
    color: C.soft,
    marginBottom: 4,
  },
  kcal: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '800',
    fontFamily: 'Inter_800ExtraBold',
    color: C.accentSoft,
  },
  kcalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  kcalCol: { alignItems: 'center', gap: 2 },
  kcalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.pop,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  kcalChipText: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'Inter_600SemiBold',
    color: C.soft,
  },
  kcalInput: {
    minWidth: 92,
    borderWidth: 1,
    borderColor: C.accentBorder,
    backgroundColor: C.pop,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    fontFamily: 'Inter_800ExtraBold',
    color: C.accentSoft,
  },
  kcalHint: {
    fontSize: 11.5,
    fontFamily: 'Inter_400Regular',
    color: C.dim,
  },
  doneBtn: {
    height: 46,
    borderRadius: 14,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  doneText: {
    fontSize: 15,
    fontWeight: '800',
    fontFamily: 'Inter_800ExtraBold',

    color: C.accentOn,
  },
})
