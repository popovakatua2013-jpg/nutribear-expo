// Карточка «Измерения тела» на вкладке «Тело» — оформление по макету
// пользователя: шапка-секция (иконка + заголовок + подзаголовок + кнопка
// «+ Добавить») — по отзыву Кати секция по умолчанию РАЗВЁРНУТА (сворачивание
// мешало — данные не видны сразу), тап по шапке разворачивает/сворачивает.
// Внутри — ТАБЛИЦА: колонки «Параметр / Сейчас / Изменение / Динамика»
// (подписи короче и мельче — прежняя «Текущее значение» 11px наезжала
// на соседние колонки на узком экране), строка на каждый замер
// (неоновая иконка, значение, пилюля дельты ▲▼ и мини-линия тренда)
// и футер «Последнее обновление: …». Строка «Вес» из таблицы убрана
// по отзыву: вес живёт в «Динамике веса» выше, дубль не нужен. Тап по
// строке открывает окно записи: значения подставлены последними,
// отмечаем галочками, что измерили, меняем то, что нужно; в окне —
// «+ Свой замер». Карточка «Общий прогресс» (датчик, звёзды) удалена
// по решению Кати 23.11 («удали вкладка тело — общий прогресс»). Поверхность
// карточек — фиолетовая, одинаковая с ИМТ-блоком выше.
// История записей: журнал всегда лежал в хранилище (по нему «Сейчас»,
// «Изменение» и линия), но смотреть его было негде (вопрос Кати:
// «ввожу повторно данные — где хранится история?») — теперь в футере
// таблицы кнопка «История»: все записи по дням, запись с опечаткой
// можно удалить (MeasurementHistoryModal).
// Крестик секции (отзыв Кати: «добавь возможность закрыть на крестик»):
// в шапке отдельная круглая кнопка — развёрнута: крестик сворачивает
// блок, свёрнута: шеврон вниз разворачивает обратно; тап по всей шапке
// работал и раньше. Обрезанные шапки (подзаголовок секции): подзаголовок
// секции переносится на 2 строки, у описания баллов лимит строк снят — текст
// всегда виден целиком.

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

// Поверхность плиток — GradientTile (правка Кати 25.11, пятый круг:
// «измерение тела… вообще не оформлена! Ни рамок ни свечения ни
// градиента»): плоские подложки bodyCard заменены градиентной
// поверхностью с каймой темы — как плитки «Главной»

// Иконки плиток: весёлые «прозвища» замеров (шрифт-стайл мишки NutriBear)
const MEAS_ICONS = {
  chest: Shirt, // грудь
  waist: Hourglass, // талия
  belly: Donut, // живот
  glutes: Heart, // попа
  hips: Waves, // бёдра
}

// Полный список пунктов: встроенные + свои замеры (цвет своих —
// good темы, приходит параметром — раньше был жёсткий зелёный #4ADE80)
function allItems(customs, customColor) {
  return [
    ...BASE_MEASUREMENTS.map((m) => ({ ...m, custom: false })),
    ...customs.map((m) => ({ key: m.id, label: m.name, color: customColor, custom: true })),
  ]
}

// Русская запятая — тоже десятичный разделитель
const parseNum = (v) => Number(String(v).trim().replace(',', '.'))

// «24.10» из ISO-даты
const shortDay = (iso) =>
  new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })

// Тон дельты (просьба Кати 08.12: «цифры на минус горит половину серым,
// если есть динамика в сторону пользователя — пусть горит вся одним
// цветом»): минус — динамика в нужную сторону (good темы), плюс — bad;
// вся пилюля (стрелка, знак и цифры) красится ОДНИМ цветом. Раньше
// «похудательные» талия/живот красились, а грудь/бёдра/свои оставались
// серыми — одинаковый минус выглядел наполовину серым
// (правка Кати 25.11 «вкладка тело не соответствует темам» сохранена:
// цвета — good/bad/dim темы, без жёсткой палитры)
function deltaTone(d, themeColors) {
  if (d == null || d === 0) return themeColors.dim
  return d < 0 ? themeColors.good : themeColors.bad
}

export function MeasurementsCard() {
  const themeColors = useThemeColors()
  const measurements = useProfileStore((s) => s.measurements)
  const customs = useProfileStore((s) => s.customMeasurements)
  // Скрытые замеры (снятые галочки в «Записать замеры») — не видны
  // в плитках и таблице, но данные хранятся (отзыв Кати)
  const hiddenKeys = useProfileStore((s) => s.hiddenMeasurements)
  const [open, setOpen] = useState(false)
  // Окно истории записей (кнопка в футере таблицы)
  const [histOpen, setHistOpen] = useState(false)
  // Секция развёрнута по умолчанию (отзыв Кати) — не храним в сторe:
  // состояние локальное, свернуть можно тапом по шапке или крестиком в ней
  const [secOpen, setSecOpen] = useState(true)
  const items = useMemo(
    () => allItems(customs, themeColors.good).filter((m) => !hiddenKeys.includes(m.key)),
    [customs, hiddenKeys, themeColors.good]
  )
  // Есть ли хоть один замер: пока нет — вместо таблицы прочерков «—»
  // показываем чистое пустое состояние: после регистрации «Измерение
  // тела» пусто по умолчанию (отзыв Кати)
  const hasAny = useMemo(
    () => Object.values(measurements).some((l) => Array.isArray(l) && l.length > 0),
    [measurements]
  )

  // Строки таблицы: замеры в сантиметрах. Дельта — к предыдущему
  // измерению; тон — «минус хорошо» для талии/живота (см. deltaTone);
  // тренд — последние точки по возрастанию даты. Строку «Вес» из
  // таблицы убрали по отзыву — вес виден в «Динамике веса» выше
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

  // Последнее обновление: самая свежая дата среди замеров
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

  // Для окна истории: ВСЕ замеры (включая скрытые галочкой) с иконками —
  // записи скрытых тоже живые данные, в истории их видно с пометкой
  const histItems = useMemo(
    () =>
      allItems(customs).map((m) => ({
        ...m,
        Icon: m.custom ? Ruler : MEAS_ICONS[m.key] || Ruler,
      })),
    [customs]
  )

  return (
    // Правка Кати 25.11 (четвёртый круг: «тело ИМТ — блоки по оформлению
    // не такие, сделать одинаково как на главной»): секция на NeonCard —
    // тот же градиентный язык, что у «Главной»
    <NeonCard accessibilityLabel="Замеры тела" className="p-4">
      <View className="gap-2.5">
      {/* Шапка-секция: тап разворачивает/сворачивает блок; иконка +
          заголовок с подзаголовком + «+ Добавить» */}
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
            numberOfLines={2}
            maxFontSizeMultiplier={1.2}
            className="mt-0.5 font-sans text-[15px] text-bear-sub"
          >
            Следите за изменениями вашего тела
          </Text>
        </View>
        {/* Кнопка «+ Добавить» — градиент темы (предложение 16.12: серая
            рамка терялась среди прочих кнопок, главная кнопка секции
            должна быть заметной — как фото-кнопка «Фото прогресса») */}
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
        {/* Крестик секции (просьба Кати: «добавь возможность закрыть
            на крестик») — отдельная круглая кнопка: развёрнута — крестик
            сворачивает блок, свёрнута — шеврон вниз разворачивает */}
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
      {/* Таблица: «Параметр / Сейчас / Изменение / Динамика». Строка на
          каждый замер; тап по строке — окно записи. Пока замеров нет —
          вместо таблицы прочерков «—» чистое пустое состояние (отзыв
          Кати: после регистрации блок пуст по умолчанию) */}
      <GradientTile radius={16} className="p-3">
        {/* Шапка колонок: короткие подписи мелким шрифтом — длинная
            «Текущее значение» наезжала на соседние колонки на 361dp */}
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
                // Одна запись — линии ещё нет, но поле не пустое:
                // точка в цвете замера; линия появится со второй записью
                // (отзыв Кати: колонка «Динамика» не должна пустовать)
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

        {/* Футер: когда что-то измерялось последний раз + кнопка
            «История» — журнал всех записей по дням (вопрос Кати:
            «где хранится история?» — смотреть её было негде) */}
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

// Окно записи замеров: поля предзаполнены последними значениями —
// меняем то, что измерили. «Сохранить» пишет только поля, которые
// вводили вручную (нетронутые предзаполненные не создают фейковых
// записей), но ПОВТОР того же значения тоже записывается — это честное
// измерение: без второй точки в колонке «Динамика» всегда пустовало
// и линия не рисовалась (отзыв Кати).
// Внизу — создание своего замера (появляется в списке сразу).
function MeasurementsModal({ open, onClose }) {
  const themeColors = useThemeColors()
  const { toast } = useToast()
  // Клавиатура (Android) + отступ от полосы навигации — «Сохранить»
  // всегда доступна (скрин Кати 07.12: кнопка под системными кнопками)
  const kb = useKeyboardGuard()
  const sheetPad = useSheetPad(kb.padBottom)
  const measurements = useProfileStore((s) => s.measurements)
  const customs = useProfileStore((s) => s.customMeasurements)
  // Скрытые замеры: снятая галочка сохраняется в стор и переживает
  // повторное открытие окна (отзыв Кати: раньше сбрасывалось)
  const hiddenKeys = useProfileStore((s) => s.hiddenMeasurements)
  const setMeasurementHidden = useProfileStore((s) => s.setMeasurementHidden)
  const addMeasurement = useProfileStore((s) => s.addMeasurement)
  const addCustomMeasurement = useProfileStore((s) => s.addCustomMeasurement)
  const removeCustomMeasurement = useProfileStore((s) => s.removeCustomMeasurement)

  const items = useMemo(() => allItems(customs, themeColors.good), [customs, themeColors.good])
  // Значения полей { [key]: string }; собираем при каждом открытии
  const [vals, setVals] = useState({})
  // Отметки «какие замеры делали» { [key]: bool }: нет в карте — включён
  // по умолчанию; снятая галочка — значение поля не сохранится
  const [picked, setPicked] = useState({})
  // Отметки «поле вводили вручную» { [key]: bool }: предзаполненные
  // значения не записываются, а вписанное руками — записывается даже
  // если совпадает с прошлым (нужно для линии «Динамики», отзыв Кати)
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
    // Снятые галочки — из стора: скрытые замеры приходят отключёнными
    setPicked(Object.fromEntries(hiddenKeys.map((k) => [k, false])))
    setTouched({})
    setNewName('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Ошибки проверяем только у отмеченных галочкой: снятая галочка —
  // поле игнорируется целиком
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
      // Галочка снята — замер ПРЯЧЕТСЯ из карточки (данные остаются;
      // отзыв Кати: снятые галочки не сохранялись)
      if (picked[m.key] === false) {
        offNames.push(m.label)
        return
      }
      const txt = String(vals[m.key] ?? '').trim()
      if (txt === '') return
      const n = parseNum(txt)
      if (!Number.isFinite(n) || n < MIN_CM || n > MAX_CM) return
      // Пишем только то, что вводили руками — нетронутые предзаполненные
      // поля не создают записей. Повтор того же значения сохраняется:
      // точек в истории становится больше — «Динамика» рисуется
      if (!touched[m.key]) return
      if (addMeasurement(m.key, n)) savedNames.push(m.label)
    })

    // Видимость замеров — в стор: скрыты все с снятой галочкой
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
      {/* Клавиатура не перекрывает поля и кнопку «Сохранить» (iOS);
          Android: гвард клавиатуры + отступ от полосы навигации */}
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
                      {/* галочка «этот замер делали»: снята — поле
                          игнорируется при сохранении */}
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
                          // Ручной ввод — поле попадёт в сохранение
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

              {/* Свой замер: имя → появляется в списке и в плитках карточки */}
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
