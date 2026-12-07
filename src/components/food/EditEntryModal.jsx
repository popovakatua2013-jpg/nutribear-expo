// Полный редактор уже добавленной записи (открывается из «Все приёмы за день»):
// название, вес, калории и БЖУ за порцию, комментарий. Вес меняете — ккал и БЖУ
// пересчитываются пропорционально, пока вы не впишете свои значения вручную.

import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Pencil } from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { QUICK_GRAMS, PIECE_COUNTS, exactPieces } from '@/lib/data/foods'
import { pieceWord } from '@/lib/data/pieces'
import { round1 } from '@/lib/data/bju'
import { useFoodStore } from '@/store/useFoodStore'
import { useToast } from '../ui/Toast'
import { useThemeColors } from '@/lib/use-theme'
import { useKeyboardGuard } from '@/lib/useKeyboardGuard'
import { useSheetPad } from '@/lib/useSheetPad'


// Строка инпута → число (запятая тоже работает), с запасным значением
function parseNum(text, fallback, min, max) {
  const n = Number(String(text).trim().replace(',', '.'))
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, Math.round(n * 10) / 10))
}

export function EditEntryModal({ open, onClose, mealId, entry, mealName }) {
  const themeColors = useThemeColors()
  const updateEntry = useFoodStore((s) => s.updateEntry)
  const { toast } = useToast()
  // Отступ от клавиатуры (Android: RN-высота клавиатуры не включает
  // полосу навигации) и от самой полосы — иначе «Сохранить» уезжает
  // под системные кнопки (скрин Кати 07.12)
  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)

  const [name, setName] = useState(entry?.name ?? '')
  const [grams, setGrams] = useState(String(entry?.grams ?? 100))
  const [kcal, setKcal] = useState(String(entry?.kcal ?? 100))
  const [p, setP] = useState(String(entry?.p ?? 0))
  const [f, setF] = useState(String(entry?.f ?? 0))
  const [c, setC] = useState(String(entry?.c ?? 0))
  const [fib, setFib] = useState(entry?.fib ?? 0) // клетчатка/сахар — только пересчёт от граммовки
  const [sug, setSug] = useState(entry?.sug ?? 0)
  // витамины/минералы — тоже только пересчёт от граммовки
  const [micro, setMicro] = useState({
    fe: entry?.fe ?? 0,
    ca: entry?.ca ?? 0,
    k: entry?.k ?? 0,
    mg: entry?.mg ?? 0,
    vitc: entry?.vitc ?? 0,
    vita: entry?.vita ?? 0,
  })
  const [desc, setDesc] = useState(entry?.desc ?? '')
  // Комментарий пользователя («без масла», «с солью») — отдельное поле:
  // в desc живёт состав от ИИ, его комментарием не затираем
  const [note, setNote] = useState(entry?.note ?? '')
  // Поля, которые пользователь вписал руками (при смене веса не трогаем)
  const [manual, setManual] = useState({ kcal: false, p: false, f: false, c: false })

  if (!entry) return null

  const gramsN = Math.max(1, Math.min(2000, Math.round(Number(String(grams).replace(',', '.')) || 0)))
  // Штучный учёт (просьба Кати 29.11): у записи с известным весом штуки —
  // пилюли «1 яйцо / 2 яйца…» и синхронизация штук с граммовкой при сохранении
  const pieceGrams = Number(entry.pieceGrams) > 0 ? Number(entry.pieceGrams) : 0
  const pw = entry.pw || ['шт', 'шт', 'шт']

  // Пропорциональный пересчёт от исходной записи (как в дневнике)
  function changeGrams(text) {
    setGrams(text)
    const g = Math.round(Number(String(text).replace(',', '.')) || 0)
    if (!g || !entry.grams) return
    const k = g / entry.grams
    setKcal((prev) => (manual.kcal ? prev : String(Math.max(1, Math.round(entry.kcal * k)))))
    setP((prev) => (manual.p ? prev : String(round1((entry.p || 0) * k))))
    setF((prev) => (manual.f ? prev : String(round1((entry.f || 0) * k))))
    setC((prev) => (manual.c ? prev : String(round1((entry.c || 0) * k))))
    // клетчатка/сахар и витамины/минералы пересчитываем всегда (полей
    // ручного ввода нет) — иначе в рейтинге останутся значения от старой граммовки
    setFib(round1((entry.fib || 0) * k))
    setSug(round1((entry.sug || 0) * k))
    setMicro({
      fe: round1((entry.fe || 0) * k),
      ca: round1((entry.ca || 0) * k),
      k: round1((entry.k || 0) * k),
      mg: round1((entry.mg || 0) * k),
      vitc: round1((entry.vitc || 0) * k),
      vita: round1((entry.vita || 0) * k),
    })
  }

  function save() {
    const next = {
      name: name.trim() || entry.name,
      // «Только калории» (grams: 0, MealPlanCard): вес не выдумываем —
      // пересчитывать не от чего, а раньше при сохранении запись
      // молча становилась «1 г» с прежними ккал (аудит 08.12)
      grams: entry.grams > 0 ? gramsN : 0,
      kcal: parseNum(kcal, entry.kcal, 0, 9999),
      p: parseNum(p, entry.p || 0, 0, 999),
      f: parseNum(f, entry.f || 0, 0, 999),
      c: parseNum(c, entry.c || 0, 0, 999),
      fib: Math.max(0, round1(fib || 0)),
      sug: Math.max(0, round1(sug || 0)),
      fe: Math.max(0, round1(micro.fe || 0)),
      ca: Math.max(0, round1(micro.ca || 0)),
      k: Math.max(0, round1(micro.k || 0)),
      mg: Math.max(0, round1(micro.mg || 0)),
      vitc: Math.max(0, round1(micro.vitc || 0)),
      vita: Math.max(0, round1(micro.vita || 0)),
      desc: desc.trim(),
      note: note.trim().slice(0, 200),
    }
    // Штуки держим синхронно с весом: 110 г яйца = 2 яйца,
    // некратный вес — ближайшее целое (порцию правят руками —
    // штуки отражаем как подсчиталось; 0 = штук не показываем)
    if (pieceGrams > 0) {
      const n = exactPieces({ pieceGrams }, gramsN)
      next.pieceGrams = pieceGrams
      next.pw = pw
      next.pieces = n > 0 ? n : Math.max(1, Math.round(gramsN / pieceGrams))
    }
    updateEntry(mealId, entry.id, next)
    toast({
      title: '✏️ Запись обновлена',
      description: `${next.name}: ${next.pieces > 0 ? `${next.pieces} ${pieceWord(next.pieces, pw)} · ` : ''}${next.grams} г · ${next.kcal} ккал · Б ${next.p} · Ж ${next.f} · У ${next.c}${next.note ? ' · 📝' : ''}`,
    })
    onClose()
  }

  return (
    <Modal visible={open && Boolean(entry)} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={kb.onLayout}
        className="flex-1 justify-end bg-black/60 px-3"
        style={{ paddingBottom: sheetPad }}
      >
        <View className="max-h-[92%] overflow-hidden rounded-3xl border border-bear-line bg-bear-pop">
          {/* Шапка */}
          <View className="flex-row items-center justify-between border-b border-bear-line px-5 pb-3 pt-4">
            {/* flex-1 у блока названия: без него вложенный flex-1
                (процентная база в авторазмерном ряду) раздувает блок
                на всю ширину шапки и выталкивает крестик за край
                (скрин Кати 07.12: крестик наполовину за границей) */}
            <View className="min-w-0 flex-1 flex-row items-center gap-2 pr-2">
              <Pencil size={20} color={themeColors.link} />
              <View className="min-w-0 flex-1">
                <Text className="font-bold text-[20px] text-bear-text">Изменить запись</Text>
                <Text numberOfLines={1} className="font-sans text-[15px] text-bear-sub">
                  {`${entry.name} · «${mealName}» · ${entry.time || 'без времени'}`}
                </Text>
              </View>
            </View>
            <ModalClose onPress={onClose} />
          </View>

          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Название */}
            <Text className="font-sans text-[15px] font-semibold uppercase text-bear-sub">
              Название
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              maxLength={60}
              accessibilityLabel="Название блюда"
              className="mt-1.5 rounded-2xl border border-bear-line bg-bear-overlay px-4 py-2.5 text-[19px] text-bear-text"
            />

            {/* Описание — своими словами */}
            <Text className="mt-3.5 font-sans text-[15px] font-semibold uppercase text-bear-sub">
              Описание (необязательно)
            </Text>
            <TextInput
              value={desc}
              onChangeText={setDesc}
              maxLength={200}
              multiline
              accessibilityLabel="Описание блюда"
              placeholder="Например: борщ на свином бульоне, со сметаной"
              placeholderTextColor={themeColors.dim}
              className="mt-1.5 min-h-[70px] rounded-2xl border border-bear-line bg-bear-overlay px-4 py-2.5 text-[19px] leading-[21px] text-bear-text"
            />

            {/* Комментарий — как у конкурента (отзыв Кати 20.11: «с
                возможностью добавить комментарий»); показывается в
                дневнике с 📝 и повторяется из «Истории» */}
            <Text className="mt-3.5 font-sans text-[15px] font-semibold uppercase text-bear-sub">
              Комментарий (необязательно)
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              maxLength={200}
              multiline
              accessibilityLabel="Комментарий к записи"
              placeholder="Например: без масла, с солью"
              placeholderTextColor={themeColors.dim}
              className="mt-1.5 min-h-[52px] rounded-2xl border border-bear-line bg-bear-overlay px-4 py-2.5 text-[19px] leading-[21px] text-bear-text"
            />

            {/* Вес порции */}
            <Text className="mt-3.5 font-sans text-[15px] font-semibold uppercase text-bear-sub">
              Вес порции
            </Text>
            <View className="mt-1.5 flex-row items-center gap-2">
              <TextInput
                value={grams}
                onChangeText={changeGrams}
                keyboardType="number-pad"
                maxLength={4}
                accessibilityLabel="Вес порции в граммах"
                className="min-w-0 flex-1 rounded-2xl border border-bear-line bg-bear-overlay py-2.5 text-center text-[19px] text-bear-text"
              />
              <Text className="shrink-0 font-sans text-[19px] text-bear-sub">г</Text>
            </View>
            <View className="mt-2 flex-row flex-wrap gap-1.5">
              {QUICK_GRAMS.map((v) => (
                <Pressable
                  key={v}
                  onPress={() => changeGrams(String(v))}
                  accessibilityRole="button"
                  className={`rounded-full px-3 py-1.5 ${gramsN === v ? '' : 'bg-bear-overlay'}`}
                  style={gramsN === v ? { backgroundColor: themeColors.accent } : null}
                >
                  <Text
                    className={`font-semibold text-[16px] ${gramsN === v ? '' : 'text-bear-sub'}`}
                    style={{ color: gramsN === v ? themeColors.accentOn : undefined }}
                  >
                    {`${v} г`}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Пилюли штук — у штучных записей (яйцо, банан, конфеты…) */}
            {pieceGrams > 0 && (
              <View className="mt-2 flex-row flex-wrap gap-1.5">
                {PIECE_COUNTS.map((n) => {
                  const g = pieceGrams * n
                  const label = `${n} ${pieceWord(n, pw)}`
                  return (
                    <Pressable
                      key={n}
                      onPress={() => changeGrams(String(g))}
                      accessibilityRole="button"
                      accessibilityLabel={`${label} — примерно ${g} граммов`}
                      className={`rounded-full px-3 py-1.5 ${gramsN === g ? '' : 'bg-bear-overlay'}`}
                      style={gramsN === g ? { backgroundColor: themeColors.accent } : null}
                    >
                      <Text
                        className={`font-semibold text-[16px] ${gramsN === g ? '' : 'text-bear-sub'}`}
                        style={{ color: gramsN === g ? themeColors.accentOn : undefined }}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            )}

            {/* Итого за порцию: калории */}
            <Text className="mt-3.5 font-sans text-[15px] font-semibold uppercase text-bear-sub">
              Итого за порцию
            </Text>
            <View className="mt-1.5 flex-row items-center gap-2">
              <TextInput
                value={kcal}
                onChangeText={(t) => {
                  setKcal(t)
                  setManual((m) => ({ ...m, kcal: true }))
                }}
                keyboardType="number-pad"
                maxLength={5}
                accessibilityLabel="Калории за порцию"
                className="min-w-0 flex-1 rounded-2xl border border-bear-line bg-bear-overlay py-2.5 text-center text-[19px] text-bear-text"
              />
              <Text className="shrink-0 font-sans text-[19px] text-bear-sub">ккал</Text>
            </View>

            {/* Итого за порцию: БЖУ */}
            <View className="mt-2 flex-row gap-2">
              {[
                { label: 'Б, г', value: p, set: setP, key: 'p' },
                { label: 'Ж, г', value: f, set: setF, key: 'f' },
                { label: 'У, г', value: c, set: setC, key: 'c' },
              ].map((fld) => (
                <View key={fld.key} className="min-w-0 flex-1">
                  <TextInput
                    value={fld.value}
                    onChangeText={(t) => {
                      fld.set(t)
                      setManual((m) => ({ ...m, [fld.key]: true }))
                    }}
                    keyboardType="number-pad"
                    maxLength={5}
                    accessibilityLabel={`${fld.label} за порцию`}
                    className="rounded-2xl border border-bear-line bg-bear-overlay py-2.5 text-center text-[19px] text-bear-text"
                  />
                  <Text className="mt-1 text-center font-sans text-[15px] text-bear-sub">
                    {fld.label}
                  </Text>
                </View>
              ))}
            </View>

            <Text className="mt-2 text-[15px] leading-[18px] text-bear-sub">
              Меняете вес — калории и БЖУ пересчитаются сами. Впишете своё значение —
              оно останется как есть.
            </Text>

            <Pressable
              onPress={save}
              accessibilityRole="button"
              className="mt-4 rounded-2xl py-3 active:opacity-80"
              style={{ backgroundColor: themeColors.accent }}
            >
              <Text className="text-center font-bold text-[19px]" style={{ color: themeColors.accentOn }}>
                Сохранить
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
