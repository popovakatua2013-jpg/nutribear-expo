// Карточка «Рейтинг питания»: оценка рациона по клетчатке, сахару,
// балансу нутриентов и витаминам/минералам — за день и за месяц.
// По умолчанию видны три главные метрики (клетчатка, сахар, белки),
// остальное — жиры, углеводы, витамины/минералы — под «Подробнее».
// Тап по крупному баллу слева сразу раскрывает метрики и доскролливает
// до раздела «Подробнее»; ссылка «Что даёт этот балл?» показывает
// простое объяснение состава оценки и как её поднять. Тап по строке
// метрики — короткая подсказка «как поднять» именно её (запрос Кати
// 05.12 из списка предложений; сборка #31).
// Расчёты — src/lib/data/nutrition.js; данные дня — дневник (entries),
// месяца — журнал приёмов (history) со средними за день с записями.
// Норма клетчатки — своя из целей «Съедено за сегодня» (если задана),
// иначе 25 г/день (ВОЗ): и в балле, и в подписи строки. Поверхность и
// шапка — в стиле вкладки «Тело» (фиолетовая bear-bodyCard + BodyChip).
// Правка Кати 25.11 («сахар, белки и кнопка свернуть — не перекрашены»):
// полосы метрик и значения — цвета темы; правка Кати 25.11, второй круг
// («должен быть кремовый в кремовой теме и т д»): полосы красятся
// УРОВНЕМ САМОЙ ТЕМЫ (монохром), а не семантикой good/warn/bad. Правка
// 25.11, четвёртый круг («золотые везде, ярче — если выполнено»):
// полоса всегда акцент темы, прозрачность растёт вместе с заполнением,
// у выполненной (100) — ярчайший accentBright; серого dim больше нет
// Правка Кати 05.12 («у сахара невидимая линия или что, сделать по
// темам»): при сахаре выше нормы (больше 50 г/день) балл сахара = 0,
// полоса рисовалась шириной 0% — оставался только трек, «невидимая
// линия». Теперь перебор виден сразу и в ЛЮБОЙ теме: полоса ПОЛНАЯ
// в семантике bad активной темы (роза у тёмных тем, терракота у
// «Кремовой») — тем же языком, что «перебор» в «Нутриентах»
// (nutrientStatus из lib/data/bju.js); цифра значения тоже bad

import { useRef, useState } from 'react'
import { DeviceEventEmitter, findNodeHandle, Pressable, Text, View } from 'react-native'
import { ChevronDown, ChevronUp, Leaf, TriangleAlert } from 'lucide-react-native'
import { ProgressBar } from '../ui/ProgressBar'
import { BodyChip } from '../ui/BodyChip'
import { NeonCard } from '../ui/NeonCard'
import { formatNum } from '@/lib/format'
import { round1 } from '@/lib/data/bju'
import {
  FIBER_NORM,
  SUGAR_LIMIT,
  nutritionRating,
  ratingLabel,
  sumNutrition,
  monthRows,
  monthNutrition,
} from '@/lib/data/nutrition'
import { withAlpha } from '@/lib/themes'
import { useFoodStore } from '@/store/useFoodStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useThemeColors } from '@/lib/use-theme'


const MAX = 1.25
const MONTHS = [
  'январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
  'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь',
]

// Подсказки «как поднять метрику» (запрос Кати 05.12 из списка
// предложений: «строки рейтинга кликабельные»). Тап по строке —
// раскрывает текст под полосой. Без медицинских рекомендаций —
// простая еда и ориентиры ВОЗ/МЗ РФ, те же, что в общем пояснении
// балла и в подсказках нутриентов (NutrientInfoModal)
const METRIC_HINTS = {
  fiber:
    'Клетчатка — сытость и ровный сахар в крови. Поднимают: овощи, ягоды, цельнозерновые крупы и хлеб, бобовые, орехи. Норма ВОЗ — 25 г/день: порция салата и тарелка гречки — уже половина нормы.',
  sugar:
    'Сахар сильнее всего снижает балл. Прячется в сладких напитках, соках, десертах, выпечке, йогуртах с добавками и соусах. Замена: вода и чай без сахара, ягоды или фрукт на десерт. ВОЗ: лучше до 25–50 г/день.',
  protein:
    'Белок бережёт мышцы и даёт сытость — ориентир 15–30% калорий дня. Поднимают: мясо, рыба, яйца, творог, йогурт, бобовые, тофу. Источник белка в каждом приёме — самый простой способ.',
  fat:
    'Жиры — энергия, гормоны и усвоение витаминов A, D, E, K; норма 20–35% калорий, ниже ~20% опускаться не стоит. Полезные: оливковое масло, орехи, авокадо, жирная рыба. Много жареного и майонеза — баланс ломается.',
  carbs:
    'Углеводы — топливо мозга и тренировок; норма 45–65% калорий. Лучшие: крупы, цельнозерновой хлеб, картофель, овощи, фрукты. Сладкое даёт ту же цифру, но без клетчатки и пользы.',
  fe: 'Железо — перенос кислорода и энергия. Поднимают: красное мясо, печень, гречка, бобовые. Витамин C в том же приёме улучшает усвоение, а чай и кофе сразу после еды — снижают.',
  ca: 'Кальций — кости, зубы и работа мышц. Поднимают: творог, сыр, йогурт, кунжут, рыба с костями, зелень. Данные о кальции есть у блюд из базы — записывайте еду через базу, счёт точнее.',
  k: 'Калий — давление и работа мышц и сердца. Поднимают: картофель, бананы, сухофрукты, бобовые, зелень. Данные о калии есть у блюд из базы.',
  mg: 'Магний — сон, нервы и мышцы. Поднимают: орехи, гречка, бобовые, тёмная зелень, какао. Данные о магнии есть у блюд из базы.',
  vitc:
    'Витамин C — иммунитет и усвоение железа; не накапливается, важен каждый день. Поднимают: перец, цитрусовые, ягоды, капуста, киви. Данные есть у блюд из базы.',
  vita:
    'Витамин A — зрение, кожа и иммунитет. Поднимают: морковь, тыква, сладкий перец, яйца, печень. Данные есть у блюд из базы.',
}

// Тап по строке метрики — раскрывает короткую подсказку «как поднять»
// (запрос Кати 05.12 из списка предложений: «строки рейтинга
// кликабельные»). Повторный тап — сворачивает; шеврон справа от нормы
// показывает, что строку можно нажать.
function MetricRow({ label, value, norm, score, over, note, open, hint, onToggle }) {
  const themeColors = useThemeColors()
  // ЗОЛОТЫЕ ВЕЗДЕ (правка Кати 25.11, четвёртый круг: «рейтинг питания —
  // где-то серые, где-то золотые полоски — сделать золотые везде; менее
  // золотая, если полоска не до конца; ярче, если выполнено»):
  // полоса всегда золотится акцентом темы — серый dim больше не участвует.
  // Выполнено (100) — ярчайший accentBright; не до конца — тот же акцент,
  // но прозрачнее: чем меньше заполнение, тем бледнее золото.
  // ПЕРЕБОР НОРМЫ (over — сахар больше 50 г/день, правка Кати 05.12):
  // полоса ПОЛНАЯ в цвете bad темы — превышение читается сразу, а пустой
  // трек больше не выглядит «невидимой линией». Той же правкой («исправь
  // недочёты» — из списка предложений): под строкой — маленькая пометка
  // «перебор +N г сверх нормы» (note): видно НЕ ТОЛЬКО что перебор,
  // но и НА СКОЛЬКО, не разворачивая «Подробнее»
  const done = score >= 100
  const bar = over
    ? themeColors.bad
    : done
      ? themeColors.accentBright
      : withAlpha(themeColors.accent, 0.4 + 0.6 * (Math.min(100, Math.max(0, score)) / 100))
  // Значение рядом с полосой — тем же золотом, но без прозрачности:
  // цифра должна читаться на любом уровне заполнения; при переборе —
  // тоже bad, чтобы сигнал совпадал у полосы и цифры
  const tone = over ? themeColors.bad : done ? themeColors.accentBright : themeColors.accent
  // Полоса ВСЕГДА чуть видна (отзыв Кати 17.12: «белки 44%, но линия
  // согласно теме не окрашены»): при score 0 — белки за балансом
  // (44% при идеале 15–30), клетчатки нет — ширина была 0% и оставался
  // только серый трек, полоса темы «пропадала». Теперь при score 0
  // рисуется тонкий штрих 4% цвета темы, при малом score — минимум 6%,
  // чтобы заполнение читалось глазами, а не только цифрой
  const shown = over ? 100 : score <= 0 ? 4 : Math.max(score, 6)
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}, ${norm}. ${open ? 'Свернуть подсказку' : 'Показать подсказку'}`}
      accessibilityState={{ selected: !!open }}
      className="active:opacity-80"
    >
      <View>
        <View className="flex-row items-center justify-between gap-2">
          <Text maxFontSizeMultiplier={MAX} className="font-medium text-[17px] text-bear-soft">
            {label}
          </Text>
          <View className="min-w-0 flex-row items-center gap-1">
            <Text maxFontSizeMultiplier={MAX} className="font-sans text-[15px] text-bear-dim">
              {norm}
            </Text>
            {open ? (
              <ChevronUp size={14} color={themeColors.dim} />
            ) : (
              <ChevronDown size={14} color={themeColors.dim} />
            )}
          </View>
        </View>
        <View className="mt-1 flex-row items-center gap-2">
          <View className="flex-1">
            <ProgressBar pct={shown} h={6} color={bar} />
          </View>
          <Text
            maxFontSizeMultiplier={MAX}
            className="w-14 text-right font-bold text-[16.5px]"
            style={{ color: tone }}
          >
            {value}
          </Text>
        </View>
        {note ? (
          <Text
            maxFontSizeMultiplier={MAX}
            numberOfLines={1}
            className="mt-1 font-sans text-[13px] leading-tight"
            style={{ color: themeColors.bad }}
          >
            {note}
          </Text>
        ) : null}
        {open && hint ? (
          <View className="mt-1.5 rounded-2xl border border-bear-accentBorder bg-bear-accentFaint px-3.5 py-2.5">
            <Text
              maxFontSizeMultiplier={MAX}
              className="font-sans text-[14px] leading-[17px] text-bear-sub"
            >
              {hint}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  )
}

export function NutritionRating() {
  const themeColors = useThemeColors()
  const entries = useFoodStore((s) => s.entries)
  const history = useFoodStore((s) => s.history)
  const macroNorms = useGoalsStore((s) => s.goals.macroNorms)
  // Своя норма клетчатки (как в «Съедено за сегодня»): > 0 — своя,
  // иначе nutritionRating считает по 25 г/день (ВОЗ)
  const fiberNorm = macroNorms?.fib > 0 ? macroNorms.fib : FIBER_NORM
  const [mode, setMode] = useState('day') // 'day' | 'month'
  const [expanded, setExpanded] = useState(false)
  // Пояснение «что даёт балл»: тап по крупной цифре или по ссылке
  const [explain, setExplain] = useState(false)
  // Раскрытая подсказка строки метрики (запрос Кати 05.12: тап по строке
  // — «как поднять»): ключ строки или null
  const [openMetric, setOpenMetric] = useState(null)
  // Блок «Подробнее» с метриками: тап по баллу раскрывает его и
  // просит главный экран доскроллить до этого блока
  const metricsRef = useRef(null)

  // Тап по крупному баллу: сразу к разделу «Подробнее» с раскрытыми
  // метриками. Раскрываем список и скроллим: нативный тег блока уходит
  // на главный экран, его ScrollView доскролливает до видимости
  function gotoDetails() {
    setExpanded(true)
    requestAnimationFrame(() => {
      try {
        const tag = findNodeHandle(metricsRef.current)
        if (tag) DeviceEventEmitter.emit('nutribear/scroll-to-view', { tag })
      } catch {}
    })
  }

  const now = new Date()
  const monthName = MONTHS[now.getMonth()]

  // День: сегодняшние записи; Месяц: журнал приёмов этого месяца
  const dayRows = Object.values(entries).flat()
  const mRows = monthRows(history)
  const n = mode === 'day' ? sumNutrition(dayRows) : monthNutrition(mRows)
  const hasData = mode === 'day' ? dayRows.length > 0 : n.days > 0
  const r = nutritionRating(
    hasData ? n : { ...n, rows: 0, mk: 0, kcal: 0, fib: 0 },
    { fiberNorm }
  )
  const { label, emoji } = ratingLabel(r.overall)

  const noFiber = hasData && n.kcal > 0 && n.fib <= 0
  // Подпись в одну строку: для месяца текст короче («в среднем за день
  // с записями» не влезало на узком экране и подрезалось)
  const caption =
    mode === 'day'
      ? 'по записям еды за сегодня'
      : `среднее за день · ${monthName} · ${n.days} дн.`
  // Заметки-потолки ПОД БАЛЛОМ (правка Кати 02.12: «съела сахар
  // и сладкие напитки — в рейтинге сахар не считается»: при 128 г сахара
  // балл оставался «Средне»; потолок по сахару виден прямо в карточке).
  // Правка Кати 03.12 («блоки выглядят не красиво»): заметки больше НЕ
  // приклеиваются к подписи одной серой строкой (та переносилась посреди
  // фразы — «балл не / выше «Слабо»» — и превращалась в серую стену из
  // 3–4 строк). Теперь каждая заметка — компактный бейдж-пилюля на своей
  // строке, с фактическим значением сахара, а подпись остаётся короткой
  const notes = []
  if (noFiber) notes.push('без клетчатки — балл не выше «Средне»')
  if (n.sug > SUGAR_LIMIT * 2)
    notes.push(`сахар ${Math.round(n.sug)} г — балл не выше «Слабо»`)
  else if (n.sug > SUGAR_LIMIT)
    notes.push(`сахар ${Math.round(n.sug)} г — балл не выше «Средне»`)

  // Полнота данных о витаминах (для развёрнутого вида). Длинная
  // подсказка «У блюд этого периода нет данных о витаминах…» убрана
  // по отзыву Кати 27.11 («рейтинг питания убрать подсказку у блюд
  // этого периода») — при нулевом покрытии текста больше нет; краткая
  // строка с процентом покрытия остаётся, когда данные частично есть
  const share = r.microShare ?? 0
  const microNote =
    share > 0.001 && share < 0.999
      ? `Витамины и минералы учтены по продуктам базы — покрытие записей ≈ ${Math.round(share * 100)}%`
      : null

  const rows = [
    { key: 'fiber', label: 'Клетчатка', value: `${round1(r.fiber.value)} г`, norm: `норма ${r.fiber.norm} г/день`, score: r.fiber.score },
    {
      key: 'sugar',
      label: 'Сахар',
      value: `${round1(r.sugar.value)} г`,
      norm: `лучше до ${SUGAR_LIMIT} г/день`,
      score: r.sugar.score,
      over: r.sugar.value > SUGAR_LIMIT,
      // «На сколько перебрала?» — сразу под строкой, без «Подробнее»
      note:
        r.sugar.value > SUGAR_LIMIT
          ? `перебор +${Math.round(r.sugar.value - SUGAR_LIMIT)} г сверх нормы`
          : null,
    },
    { key: 'protein', label: 'Белки', value: `${r.protein.value}%`, norm: 'норма 15–30% ккал', score: r.protein.score },
    { key: 'fat', label: 'Жиры', value: `${r.fat.value}%`, norm: 'норма 20–35% ккал', score: r.fat.score },
    { key: 'carbs', label: 'Углеводы', value: `${r.carbs.value}%`, norm: 'норма 45–65% ккал', score: r.carbs.score },
    { key: 'fe', label: 'Железо', value: `${round1(r.micro.fe.value)} мг`, norm: 'норма 14 мг/день', score: r.micro.fe.score },
    { key: 'ca', label: 'Кальций', value: `${Math.round(r.micro.ca.value)} мг`, norm: 'норма 1000 мг/день', score: r.micro.ca.score },
    { key: 'k', label: 'Калий', value: `${Math.round(r.micro.k.value)} мг`, norm: 'норма 3500 мг/день', score: r.micro.k.score },
    { key: 'mg', label: 'Магний', value: `${round1(r.micro.mg.value)} мг`, norm: 'норма 400 мг/день', score: r.micro.mg.score },
    { key: 'vitc', label: 'Витамин C', value: `${round1(r.micro.vitc.value)} мг`, norm: 'норма 90 мг/день', score: r.micro.vitc.score },
    { key: 'vita', label: 'Витамин A', value: `${Math.round(r.micro.vita.value)} мкг`, norm: 'норма 900 мкг/день', score: r.micro.vita.score },
  ]
  const visibleRows = expanded ? rows : rows.slice(0, 3)

  return (
    <NeonCard
      accessibilityLabel="Рейтинг питания"
      // Рамка — градиент цвета темы (NeonCard): яркие темы с макета
      className="p-5"
    >
      {/* шапка: заголовок + переключатель День/Месяц */}
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2">
          <BodyChip icon={<Leaf size={17} />} />
          <Text className="font-bold text-[20px] tracking-tight text-bear-text">
            Рейтинг питания
          </Text>
        </View>

        <View className="flex-row rounded-full bg-bear-accentFaint p-1">
          {[
            { id: 'day', label: 'День' },
            { id: 'month', label: 'Месяц' },
          ].map(({ id, label: lb }) => (
            <Pressable
              key={id}
              onPress={() => setMode(id)}
              accessibilityRole="button"
              accessibilityLabel={`Рейтинг за ${id === 'day' ? 'день' : 'месяц'}`}
              className={`rounded-full px-3 py-1.5 ${
                mode === id ? 'bg-bear-accent' : 'active:opacity-70'
              }`}
            >
              <Text
                maxFontSizeMultiplier={MAX}
                className={`font-semibold text-[15px] ${mode === id ? '' : 'text-bear-sub'}`}
                style={{ color: mode === id ? themeColors.accentOn : undefined }}
              >
                {lb}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {hasData ? (
        <>
          {/* общий балл: тап — сразу к «Подробнее» с раскрытыми метриками */}
          <View className="mt-4 flex-row items-center gap-3">
            <Pressable
              onPress={gotoDetails}
              accessibilityRole="button"
              accessibilityLabel="Открыть подробные метрики рейтинга питания"
              accessibilityState={{ selected: expanded }}
              className="h-14 w-14 items-center justify-center rounded-2xl border border-bear-accentBorder bg-bear-accentFaint active:opacity-70"
            >
              <Text maxFontSizeMultiplier={MAX} className="font-extrabold text-[28px] tracking-tight text-bear-text">
                {r.overall}
              </Text>
            </Pressable>
            <View className="min-w-0 flex-1">
              <Text maxFontSizeMultiplier={MAX} className="font-bold text-[20px] text-bear-text">
                {emoji} {label}
                <Text maxFontSizeMultiplier={MAX} className="font-medium text-[16.5px] text-bear-sub">
                  {'  '}{formatNum(Math.round(n.kcal))} ккал{mode === 'month' ? '/день' : ''}
                </Text>
              </Text>
              {/* Подпись — ТОЛЬКО период (одна строка). Заметки-потолки —
                  отдельными бейджами ниже, больше не приклеены к подписи */}
              <Text
                maxFontSizeMultiplier={MAX}
                numberOfLines={1}
                className="mt-0.5 font-sans text-[15px] leading-snug text-bear-dim"
              >
                {caption}
              </Text>
              {!explain && (
                <Text
                  onPress={() => setExplain(true)}
                  className="mt-0.5 font-semibold text-[15px] text-bear-link"
                >
                  Что даёт этот балл?
                </Text>
              )}
            </View>
          </View>

          {/* Заметки-потолки: компактные пилюли с иконкой предупреждения.
              Каждая на своей строке — фраза не рвётся посреди предложения */}
          {notes.length > 0 && (
            <View className="mt-2.5 gap-1.5">
              {notes.map((note) => (
                <View
                  key={note}
                  className="flex-row items-center gap-1.5 self-start rounded-full border border-bear-accentBorder bg-bear-accentFaint px-3 py-1.5"
                >
                  <TriangleAlert size={13} color={themeColors.accentSoft} />
                  <Text
                    maxFontSizeMultiplier={MAX}
                    numberOfLines={2}
                    className="font-medium text-[14.5px] text-bear-soft"
                  >
                    {note}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* Пояснение: из чего складывается балл и как его поднять */}
          {explain && (
            <View className="mt-3 rounded-2xl border border-bear-accentBorder bg-bear-accentFaint px-3.5 py-3">
              <Text className="font-semibold text-[16.5px] text-bear-text">
                Балл 0–100 — насколько сбалансирован рацион за период
              </Text>
              <Text className="mt-1 font-sans text-[15px] leading-[17px] text-bear-sub">
                Половина оценки — клетчатка (норма {r.fiber.norm} г) и сахар:
                до 25 г — идеально, больше 50 г — балл не выше «Средне»,
                больше 100 г — не выше «Слабо». Ещё четверть — баланс
                белков, жиров и углеводов. Остальное — витамины и минералы
                из базы продуктов. 80+ — «Отлично», 60–79 — «Хорошо»,
                40–59 — «Средне», ниже — «Слабо».
              </Text>
              <Text className="mt-1.5 font-sans text-[15px] leading-[17px] text-bear-sub">
                Поднимают балл: овощи, ягоды и цельнозерновые (клетчатка),
                меньше сладкого, разнообразное меню и блюда из базы — они
                несут данные о витаминах. Это ориентир, а не запрет: балл
                подсказывает, чего в рационе не хватает.
              </Text>
              <Text
                onPress={() => setExplain(false)}
                className="mt-1.5 self-end font-semibold text-[15px] text-bear-link"
              >
                Понятно, скрыть
              </Text>
            </View>
          )}

          {/* показатели: по умолчанию 3 главные, остальные под «Подробнее».
              Обёртка с ref и collapsable={false} — её нативный тег уходит
              в событие скролла, поэтому View нельзя «схлопывать» */}
          <View ref={metricsRef} collapsable={false}>
            <View className="mt-4 gap-3">
              {visibleRows.map(({ key, ...rest }) => (
                <MetricRow
                  key={key}
                  {...rest}
                  open={openMetric === key}
                  hint={METRIC_HINTS[key]}
                  onToggle={() => setOpenMetric((cur) => (cur === key ? null : key))}
                />
              ))}
            </View>

            <Pressable
              onPress={() => setExpanded((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={expanded ? 'Свернуть подробности' : 'Показать подробности'}
              className="mt-3 flex-row items-center justify-center gap-1 rounded-xl border border-bear-accentBorder bg-bear-accentFaint py-2 active:opacity-70"
            >
              {expanded ? (
                <ChevronUp size={16} color={themeColors.accentSoft} />
              ) : (
                <ChevronDown size={16} color={themeColors.accentSoft} />
              )}
              <Text
                maxFontSizeMultiplier={MAX}
                numberOfLines={1}
                className="flex-1 font-semibold text-[16.5px]"
                style={{ color: themeColors.accentSoft }}
              >
                {expanded ? 'Свернуть' : 'Подробнее'}
              </Text>
            </Pressable>

            {microNote ? (
              <Text className="mt-2 font-sans text-[15px] leading-[18px] text-bear-dim">
                {microNote}
              </Text>
            ) : null}
          </View>
        </>
      ) : (
        <Text className="mt-3 font-sans text-[16.5px] leading-relaxed text-bear-dim">
          {mode === 'day'
            ? 'Добавьте еду за сегодня — и мишка оценит рацион по клетчатке, сахару и балансу БЖУ 🐻'
            : `За ${monthName} записей ещё нет — переключитесь на «День» или добавьте блюда 🐻`}
        </Text>
      )}
    </NeonCard>
  )
}
