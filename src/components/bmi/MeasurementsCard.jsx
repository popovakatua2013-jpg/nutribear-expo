

import { useEffect, useMemo, useState } from 'react'
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Donut,
  Heart,
  Hourglass,
  Info,
  Ruler,
  Shirt,
  Trash2,
  Waves,
  X,
  History,
} from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { LinearGradient } from 'expo-linear-gradient'
import { BASE_MEASUREMENTS, useProfileStore } from '@/store/useProfileStore'
import { fmtDecimal } from '@/lib/data/bmi'
import { SvgAreaChart } from '../ui/SvgAreaChart'
import { NeonCard } from '../ui/NeonCard'
import { GradientTile } from '../ui/GradientTile'
import { MeasurementHistoryModal } from './MeasurementHistoryModal'
import { useToast } from '../ui/Toast'
import { useThemeColors } from '@/lib/use-theme'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'
import { useSheetPad } from '@/lib/useSheetPad'

const MIN_CM = 20
const MAX_CM = 300

const MEAS_ICONS = {
  chest: Shirt,
  waist: Hourglass,
  belly: Donut,
  glutes: Heart,
  hips: Waves,
}

function allItems(customs, customColor) {
  return [
    ...BASE_MEASUREMENTS.map((m) => ({ ...m, custom: false })),
    ...customs.map((m) => ({ key: m.id, label: m.name, color: customColor, custom: true })),
  ]
}

const parseNum = (v) => Number(String(v).trim().replace(',', '.'))

const shortDay = (iso) =>
  new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })

function deltaTone(d, themeColors) {
  if (d == null || d === 0) return themeColors.dim
  return d < 0 ? themeColors.good : themeColors.bad
}

export function MeasurementsCard() {
  const themeColors = useThemeColors()
  const measurements = useProfileStore((s) => s.measurements)
  const customs = useProfileStore((s) => s.customMeasurements)

  const hiddenKeys = useProfileStore((s) => s.hiddenMeasurements)
  const [open, setOpen] = useState(false)

  const [histOpen, setHistOpen] = useState(false)

  const [secOpen, setSecOpen] = useState(true)
  const items = useMemo(
    () => allItems(customs, themeColors.good).filter((m) => !hiddenKeys.includes(m.key)),
    [customs, hiddenKeys, themeColors.good]
  )

  const hasAny = useMemo(
    () => Object.values(measurements).some((l) => Array.isArray(l) && l.length > 0),
    [measurements]
  )

  const tableRows = useMemo(
    () =>
      items.map((m) => {
        const list = measurements[m.key] || []
        const last = list[0] || null
        const prev = list[1] || null
        const d = last && prev ? Math.round((last.cm - prev.cm) * 10) / 10 : null
        const tone = deltaTone(d, themeColors)
        return {
          key: m.key,
          label: m.label,
          color: m.color,
          Icon: m.custom ? Ruler : MEAS_ICONS[m.key] || Ruler,
          unit: 'см',
          value: last ? `${fmtDecimal(last.cm)} см` : '—',
          d,
          tone,
          trend: list.slice(0, 8).slice().reverse().map((e) => ({ label: '', value: e.cm })),
        }
      }),
    [items, measurements]
  )

  const lastUpdated = useMemo(() => {
    const times = []
    Object.values(measurements).forEach((list) => {
      if (list[0] && list[0].date) times.push(new Date(list[0].date).getTime())
    })
    if (!times.length) return null
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(Math.max(...times)))
  }, [measurements])

  const histItems = useMemo(
    () =>
      allItems(customs).map((m) => ({
        ...m,
        Icon: m.custom ? Ruler : MEAS_ICONS[m.key] || Ruler,
      })),
    [customs]
  )

  return (

    <NeonCard accessibilityLabel="Замеры тела" className="p-4">
      <View className="gap-2.5">
      { }
      <Pressable
        onPress={() => setSecOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: secOpen }}
        accessibilityLabel={secOpen ? 'Свернуть измерения тела' : 'Развернуть измерения тела'}
        className="flex-row items-center gap-2.5 active:opacity-80"
      >
        <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-bear-accentFaint3 bg-bear-card2">
          <Ruler size={20} color={themeColors.accentBright} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-bold text-[22px] tracking-tight text-bear-text">
            Измерения тела
          </Text>
          <Text
            maxFontSizeMultiplier={1.2}
            className="mt-0.5 font-sans text-[15px] text-bear-sub"
          >
            Следите за изменениями вашего тела
          </Text>
        </View>
        { }
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Записать замеры"
          className="shrink-0 overflow-hidden rounded-full active:opacity-80"
        >
          <LinearGradient
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            colors={[themeColors.accent, themeColors.accentBright]}
            style={{ paddingHorizontal: 12, paddingVertical: 7 }}
          >
            <Text className="font-bold text-[15px]" style={{ color: themeColors.accentOn }}>
              + Добавить
            </Text>
          </LinearGradient>
        </Pressable>
        { }
        <Pressable
          onPress={() => setSecOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={secOpen ? 'Свернуть измерения тела' : 'Развернуть измерения тела'}
          hitSlop={6}
          className="h-9 w-9 shrink-0 items-center justify-center rounded-full border border-bear-accentFaint3 bg-bear-card2 active:opacity-70"
        >
          {secOpen ? (
            <X size={16} color={themeColors.sub} />
          ) : (
            <ChevronDown size={17} color={themeColors.sub} />
          )}
        </Pressable>
      </Pressable>

      {secOpen && (
        <>
      {hasAny ? (
        <>
      { }
      <GradientTile radius={16} className="p-3">
        { }
        <View className="flex-row items-end border-b border-bear-line pb-2">
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.05}
            className="min-w-0 flex-1 font-sans text-[10.5px] uppercase tracking-wide text-bear-dim"
          >
            Параметр
          </Text>
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.05}
            className="w-[70px] text-right font-sans text-[10.5px] uppercase leading-[13px] tracking-wide text-bear-dim"
          >
            Сейчас
          </Text>
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.05}
            className="w-[72px] text-right font-sans text-[10.5px] uppercase tracking-wide text-bear-dim"
          >
            Изменение
          </Text>
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.05}
            className="w-[56px] text-right font-sans text-[10.5px] uppercase tracking-wide text-bear-dim"
          >
            Динамика
          </Text>
        </View>

        {tableRows.map((r, i) => (
          <Pressable
            key={r.key}
            onPress={() => setOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`${r.label}: ${r.value}. Тап — записать замеры`}
            className={`flex-row items-center py-2.5 active:opacity-70 ${
              i < tableRows.length - 1 ? 'border-b border-bear-line' : ''
            }`}
          >
            <View className="min-w-0 flex-1 flex-row items-center gap-2">
              <View
                className="items-center justify-center"
                style={{ width: 26, height: 26, borderRadius: 9, backgroundColor: `${r.color}22` }}
              >
                <r.Icon size={14} color={r.color} />
              </View>
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                className="min-w-0 flex-1 font-semibold text-[15px] text-bear-text"
              >
                {r.label}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              maxFontSizeMultiplier={1.2}
              className="w-[70px] text-right font-bold text-[15.5px] text-bear-text"
            >
              {r.value}
            </Text>
            <View className="w-[72px] flex-row items-center justify-end">
              {r.d != null && r.d !== 0 ? (
                <View
                  className="flex-row items-center gap-0.5 rounded-full px-1.5 py-[2px]"
                  style={{ backgroundColor: `${r.tone}1f` }}
                >
                  {r.d > 0 ? (
                    <ArrowUp size={10} color={r.tone} />
                  ) : (
                    <ArrowDown size={10} color={r.tone} />
                  )}
                  <Text
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.2}
                    className="font-bold text-[11.5px]"
                    style={{ color: r.tone }}
                  >
                    {`${r.d > 0 ? '+' : '−'}${fmtDecimal(Math.abs(r.d))} ${r.unit}`}
                  </Text>
                </View>
              ) : (
                <Text maxFontSizeMultiplier={1.2} className="font-semibold text-[11.5px]" style={{ color: r.tone }}>
                  {r.d === 0 ? '0' : '—'}
                </Text>
              )}
            </View>
            <View className="w-[56px] items-end">
              {r.trend.length >= 2 ? (
                <SvgAreaChart
                  spark
                  data={r.trend}
                  color={r.tone === themeColors.dim ? r.color : r.tone}
                  dot
                  height={24}
                />
              ) : r.trend.length === 1 ? (

                <View
                  accessibilityLabel="Одно измерение — динамика появится со второй записью"
                  style={{ width: 9, height: 9, borderRadius: 4.5, backgroundColor: r.color }}
                />
              ) : (
                <Text className="font-sans text-[12px] text-bear-dim">—</Text>
              )}
            </View>
          </Pressable>
        ))}

        { }
        <View className="mt-1.5 flex-row items-center gap-1.5 border-t border-bear-line pt-2">
          <Info size={13} color={themeColors.dim} />
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            className="min-w-0 flex-1 font-sans text-[12.5px] text-bear-dim"
          >
            {lastUpdated
              ? `Последнее обновление: ${lastUpdated}`
              : 'Пока нет замеров — нажмите «+ Добавить»'}
          </Text>
          <Pressable
            onPress={() => setHistOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Открыть историю замеров"
            hitSlop={6}
            className="shrink-0 flex-row items-center gap-1 rounded-full px-2.5 py-1 active:opacity-70"
            style={{ backgroundColor: themeColors.accentFaint }}
          >
            <History size={12} color={themeColors.link} />
            <Text
              maxFontSizeMultiplier={1.2}
              className="font-bold text-[12.5px] text-bear-link"
            >
              История
            </Text>
          </Pressable>
        </View>
      </GradientTile>
        </>
      ) : (
        <GradientTile radius={16} className="p-4">
          <Text className="font-bold text-[16.5px] text-bear-text">Замеров пока нет</Text>
          <Text className="mt-1 font-sans text-[14.5px] leading-snug text-bear-dim">
            Нажмите «+ Добавить», чтобы записать первые параметры, — и здесь появится таблица с динамикой
          </Text>
        </GradientTile>
      )}
        </>
      )}

      <MeasurementsModal open={open} onClose={() => setOpen(false)} />
      <MeasurementHistoryModal
        open={histOpen}
        onClose={() => setHistOpen(false)}
        items={histItems}
      />
      </View>
    </NeonCard>
  )
}

function MeasurementsModal({ open, onClose }) {
  const themeColors = useThemeColors()
  const { toast } = useToast()

  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  const measurements = useProfileStore((s) => s.measurements)
  const customs = useProfileStore((s) => s.customMeasurements)

  const hiddenKeys = useProfileStore((s) => s.hiddenMeasurements)
  const setMeasurementHidden = useProfileStore((s) => s.setMeasurementHidden)
  const addMeasurement = useProfileStore((s) => s.addMeasurement)
  const addCustomMeasurement = useProfileStore((s) => s.addCustomMeasurement)
  const removeCustomMeasurement = useProfileStore((s) => s.removeCustomMeasurement)

  const items = useMemo(() => allItems(customs, themeColors.good), [customs, themeColors.good])

  const [vals, setVals] = useState({})

  const [picked, setPicked] = useState({})

  const [touched, setTouched] = useState({})
  const [newName, setNewName] = useState('')

  useEffect(() => {
    if (!open) return
    const init = {}
    items.forEach((m) => {
      const last = (measurements[m.key] || [])[0]
      init[m.key] = last ? String(last.cm) : ''
    })
    setVals(init)

    setPicked(Object.fromEntries(hiddenKeys.map((k) => [k, false])))
    setTouched({})
    setNewName('')

  }, [open])

  const hasBad = items.some((m) => {
    if (picked[m.key] === false) return false
    const txt = String(vals[m.key] ?? '').trim()
    if (txt === '') return false
    const n = parseNum(txt)
    return !Number.isFinite(n) || n < MIN_CM || n > MAX_CM
  })

  function handleAddCustom() {
    const item = addCustomMeasurement(newName)
    if (!item) {
      toast({
        title: '⚠️ Не получилось',
        description: 'Пустое имя, дубль или уже 10 своих замеров',
      })
      return
    }
    setVals((s) => ({ ...s, [item.id]: '' }))
    setNewName('')
    toast({ title: '➕ Замер добавлен', description: `«${item.name}» появился в списке` })
  }

  function confirmRemoveCustom(m) {
    Alert.alert(
      `Удалить «${m.label}»?`,
      'Замер исчезнет из карточки — вместе со всеми своими записями.',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: () => {
            removeCustomMeasurement(m.key)
            toast({ title: '🗑 Замер удалён', description: `«${m.label}» и его записи` })
          },
        },
      ]
    )
  }

  function handleSave() {
    if (hasBad) return
    const savedNames = []
    const offNames = []
    items.forEach((m) => {

      if (picked[m.key] === false) {
        offNames.push(m.label)
        return
      }
      const txt = String(vals[m.key] ?? '').trim()
      if (txt === '') return
      const n = parseNum(txt)
      if (!Number.isFinite(n) || n < MIN_CM || n > MAX_CM) return

      if (!touched[m.key]) return
      if (addMeasurement(m.key, n)) savedNames.push(m.label)
    })

    setMeasurementHidden(items.filter((m) => picked[m.key] === false).map((m) => m.key))

    if (!savedNames.length && !offNames.length) {
      const anyTyped = items.some(
        (m) =>
          touched[m.key] &&
          picked[m.key] !== false &&
          String(vals[m.key] ?? '').trim() !== ''
      )
      toast({
        title: '📏 Ничего не изменилось',
        description: anyTyped
          ? 'Значения совпадают с последними'
          : 'Впишите значения — они запишутся в динамику',
      })
    } else if (!savedNames.length) {
      const head = offNames.slice(0, 3).join(', ')
      const rest = offNames.length > 3 ? ` и ещё ${offNames.length - 3}` : ''
      toast({
        title: '🙈 Замеры скрыты',
        description: `${head}${rest} — вернутся, если снова поставить галочку`,
      })
    } else {
      const head = savedNames.slice(0, 3).join(', ')
      const rest = savedNames.length > 3 ? ` и ещё ${savedNames.length - 3}` : ''
      toast({
        title: '📏 Замеры записаны!',
        description: `${head}${rest} — видны в плитках карточки`,
      })
    }
    onClose()
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      { }
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={kb.onLayout}
        className="flex-1 justify-end bg-black/60 px-3"
        style={{ paddingBottom: sheetPad }}
      >
        {open && (
          <View className="overflow-hidden rounded-3xl border border-bear-line bg-bear-pop p-5">
            <View className="flex-row items-center justify-between">
              <View className="min-w-0 flex-1">
                <Text className="font-bold text-[20px] text-bear-text">Записать замеры</Text>
                <Text className="mt-0.5 font-sans text-[15px] text-bear-sub">
                  Отметьте, что измерили. Снятая галочка прячет замер из карточки
                </Text>
              </View>
              <ModalClose onPress={onClose} />
            </View>

            <ScrollView
              style={{ maxHeight: 400 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 4 }}
            >
              {items.map((m) => {
                const txt = String(vals[m.key] ?? '')
                const n = parseNum(txt)
                const bad =
                  txt.trim() !== '' &&
                  (!Number.isFinite(n) || n < MIN_CM || n > MAX_CM)

                return (
                  <View key={m.key} className="mt-2.5">
                    <View className="flex-row items-center gap-2">
                      { }
                      <Pressable
                        onPress={() =>
                          setPicked((s) => ({ ...s, [m.key]: s[m.key] === false }))
                        }
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: picked[m.key] !== false }}
                        accessibilityLabel={`Замер «${m.label}»`}
                        hitSlop={4}
                        className={`h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md border active:opacity-70 ${
                          picked[m.key] === false
                            ? 'border-bear-line bg-transparent'
                            : 'border-bear-accent bg-bear-accent'
                        }`}
                      >
                        {picked[m.key] !== false && (
                          <Check size={14} color={themeColors.accentOn} strokeWidth={3} />
                        )}
                      </Pressable>
                      <View
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: m.color,
                        }}
                      />
                      <Text
                        numberOfLines={1}
                        maxFontSizeMultiplier={1.2}
                        className="min-w-0 flex-1 font-medium text-[16px] text-bear-sub"
                      >
                        {m.label}
                      </Text>
                      {m.custom && (
                        <Pressable
                          onPress={() => confirmRemoveCustom(m)}
                          accessibilityRole="button"
                          accessibilityLabel={`Удалить свой замер ${m.label}`}
                          className="shrink-0 rounded p-1 active:opacity-60"
                        >
                          <Trash2 size={16} color={themeColors.sub2} />
                        </Pressable>
                      )}
                      <TextInput
                        value={txt}
                        onChangeText={(v) => {

                          setTouched((s) => ({ ...s, [m.key]: true }))
                          setVals((s) => ({ ...s, [m.key]: v }))
                        }}
                        keyboardType="decimal-pad"
                        maxLength={6}
                        placeholder="—"
                        placeholderTextColor={themeColors.dim}
                        textAlign="center"
                        accessibilityLabel={`${m.label} в сантиметрах`}
                        className={`w-[96px] shrink-0 rounded-2xl border bg-bear-card2 px-3 py-2.5 font-semibold text-[17.5px] text-bear-text ${
                          bad ? 'border-rose-400/60' : 'border-bear-line'
                        }`}
                      />
                    </View>
                    {bad && (
                      <Text className="mt-0.5 font-sans text-[15px] text-rose-300">
                        От {MIN_CM} до {MAX_CM} см, например 78,5
                      </Text>
                    )}
                  </View>
                )
              })}

              { }
              <View
                className="mt-4 rounded-2xl border border-dashed border-bear-line p-3"
                accessibilityLabel="Добавить свой замер"
              >
                <Text className="font-semibold text-[16px] text-bear-soft">
                  + Свой замер
                </Text>
                <View className="mt-2 flex-row gap-2">
                  <TextInput
                    value={newName}
                    onChangeText={setNewName}
                    maxLength={24}
                    placeholder="Например: Шея, бицепс"
                    placeholderTextColor={themeColors.dim}
                    returnKeyType="done"
                    onSubmitEditing={handleAddCustom}
                    accessibilityLabel="Название своего замера"
                    className="min-w-0 flex-1 rounded-xl border border-bear-line bg-bear-card2 px-3 py-2 font-medium text-[17.5px] text-bear-text"
                  />
                  <Pressable
                    onPress={handleAddCustom}
                    accessibilityRole="button"
                    accessibilityLabel="Добавить свой замер в список"
                    className="shrink-0 justify-center rounded-xl bg-bear-card2 px-3 active:opacity-70"
                  >
                    <Text className="font-bold text-[16.5px] text-bear-link">Добавить</Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>

            <Pressable
              onPress={handleSave}
              disabled={hasBad}
              accessibilityRole="button"
              accessibilityLabel="Сохранить замеры"
              className={`mt-4 overflow-hidden rounded-2xl ${hasBad ? 'opacity-50' : ''}`}
            >
              <LinearGradient
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}
              >
                <Text
                  className="py-3.5 text-center font-bold text-[19px]"
                  style={{ color: themeColors.accentOn }}
                >
                  Сохранить
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  )
}
