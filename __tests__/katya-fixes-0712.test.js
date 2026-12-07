// Аудит правок по скринам Кати 07.12:
// 1) «Изменить запись»: крестик уехал за край, «Сохранить» не доступна —
//    закрывает системная полоса навигации телефона; «проверь этот момент
//    везде» — все нижние шторки получили отступ от полосы (useSheetPad),
//    шапки с крестиком — flex-1 у блока названия.
// 2) Шаг фото: добавлено описание «чего и сколько на тарелке» — уходит
//    в нейросеть вместе с фото и в офлайн-очередь.
// Часть 1 — статический аудит исходников; часть 2 — юнит-проверки.

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')
const exists = (p) => fs.existsSync(path.join(__dirname, '..', p))

function walkSources(dir) {
  const out = []
  const stack = [dir]
  while (stack.length) {
    const cur = stack.pop()
    for (const name of fs.readdirSync(cur)) {
      const p = path.join(cur, name)
      const st = fs.statSync(p)
      if (st.isDirectory()) stack.push(p)
      else if (/\.(js|jsx)$/.test(name)) out.push(p)
    }
  }
  return out
}

// Все нижние шторки приложения (контейнер «flex-1 justify-end bg-black/60 …»)
const SHEETS = [
  'src/components/more/ProfileEditor.jsx',
  'src/components/activity/reports/MetricHistoryModal.jsx',
  'src/components/activity/reports/SleepModal.jsx',
  'src/components/home/WaterModal.jsx',
  'src/components/home/PortionsModal.jsx',
  'src/components/home/AllMealsModal.jsx',
  'src/components/home/DayDetailsModal.jsx',
  'src/components/home/RepeatDayModal.jsx',
  'src/components/home/HistoryModal.jsx',
  'src/components/bmi/StreakHistoryModal.jsx',
  'src/components/bmi/AdviceCard.jsx',
  'src/components/bmi/WeightModal.jsx',
  'src/components/bmi/MeasurementsCard.jsx',
  'src/components/bmi/MeasurementHistoryModal.jsx',
  'src/components/food/NutrientInfoModal.jsx',
  'src/components/food/UserFoodForm.jsx',
  'src/components/food/AddHub.jsx',
  'src/components/food/EditEntryModal.jsx',
  'src/components/planner/AddDishModal.jsx',
]

describe('шторки: отступ от полосы навигации (скрин Кати 07.12)', () => {
  test('старый контейнер «…px-3 pb-3» без учёта полосы не остался нигде', () => {
    const sources = [...walkSources(path.join(__dirname, '..', 'src')), ...walkSources(path.join(__dirname, '..', 'app'))]
    const offenders = sources.filter((p) => read(path.relative(path.join(__dirname, '..'), p)).includes('bg-black/60 px-3 pb-3'))
    expect(offenders).toEqual([])
  })

  test.each(SHEETS)('%s использует useSheetPad', (p) => {
    expect(exists(p)).toBe(true)
    const t = read(p)
    expect(t).toContain("from '@/lib/useSheetPad'")
    expect(t).toMatch(/useSheetPad\(/)
  })

  test('хелпер useSheetPad существует: 12dp + insets.bottom, при клавиатуре — её отступ', () => {
    const t = read('src/lib/useSheetPad.js')
    expect(t).toContain('12 + (insets.bottom || 0)')
    expect(t).toContain('kbPadBottom > 0 ? kbPadBottom + 12')
  })

  test('окна с полями держат гвард клавиатуры (Android: высота без полосы)', () => {
    for (const p of [
      'src/components/food/EditEntryModal.jsx',
      'src/components/more/ProfileEditor.jsx',
      'src/components/bmi/WeightModal.jsx',
      'src/components/activity/reports/SleepModal.jsx',
      'src/components/bmi/MeasurementsCard.jsx',
    ]) {
      const t = read(p)
      expect(t).toContain("from '@/lib/useKeyboardGuard'")
      expect(t).toContain('useKeyboardGuard()')
    }
  })
})

describe('шторки: крестик в шапке не выталкивается за край', () => {
  // Детерминированная ловушка: блок названия без своего flex-1, но с
  // вложенным flex-1 — процентная база раздувает его на всю шапку и
  // крестик уезжает за границу карточки (скрин Кати). У этих окон блок
  // названия обязан иметь flex-1
  const FLEX_HEADERS = [
    'src/components/food/EditEntryModal.jsx',
    'src/components/food/UserFoodForm.jsx',
    'src/components/food/AddHub.jsx',
    'src/components/home/WaterModal.jsx',
  ]
  test.each(FLEX_HEADERS)('%s: блок названия с flex-1', (p) => {
    const t = read(p)
    const idx = t.indexOf('<ModalClose')
    const headIdx = t.lastIndexOf('justify-between', idx)
    const after = t.slice(headIdx, idx)
    const child = after
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.startsWith('<View') || l.startsWith('<Text'))
    expect(child).toBeTruthy()
    expect(child).toContain('flex-1')
  })
})

describe('шаг фото: описание «чего и сколько на тарелке» (запрос Кати 07.12)', () => {
  const mode = read('src/components/food/PhotoMode.jsx')
  const ai = read('src/lib/food-ai.js')
  const queue = read('src/store/usePhotoQueueStore.js')

  test('после фото есть поле описания с подписью и подсказкой-примером', () => {
    expect(mode).toContain('Что на тарелке и сколько (необязательно)')
    expect(mode).toContain('Например: пюре 200 г, салат из свёклы 100 г, рыба 150 г')
    expect(mode).toContain('accessibilityLabel="Описание тарелки: что и сколько"')
    expect(mode).toContain('<TextInput')
    expect(mode).toContain('maxLength={200}')
  })

  test('подсказка уходит в ИИ вместе с фото (и из офлайн-очереди)', () => {
    expect(mode).toContain('scanFoodImage(photo, undefined, hint)')
    expect(mode).toContain('scanFoodImage(next.uri, undefined, next.hint)')
    // описание сохраняется в очередь вместе с фото
    expect(mode).toContain('addToQueue(photo, hint)')
    // новое фото — старое описание сбрасывается
    expect(mode).toContain("setHint('') // новое фото — старое описание не переносим")
  })

  test('scanFoodImage принимает подсказку и кладёт её в промпт и ключ кэша', () => {
    expect(ai).toContain("scanFoodImage(imageUri, timeoutMs = TIMEOUT_MS, hint = '')")
    expect(ai).toContain('Пользователь подсказывает, что на тарелке')
    // ключ кэша зависит от подсказки: одно фото с разными описаниями —
    // разные ответы, а не бесплатно переиспользованный старый
    expect(ai).toContain("strHash(base64 + '|' + hintClean)")
    // подсказка ограничена по длине
    expect(ai).toContain("slice(0, 200)")
  })

  test('очередь фото хранит подсказку', () => {
    expect(queue).toContain('add: (uri, hint')
    expect(queue).toContain("hint: String(hint || '').trim().slice(0, 200)")
  })
})

describe('шаг фото: чипы-подсказки «порция 150/200/300 г» (предложение Кати 07.12)', () => {
  const mode = read('src/components/food/PhotoMode.jsx')

  test('под полем описания — три чипа порций, тап дописывает в описание', () => {
    expect(mode).toContain("from '@/lib/portion-hint'")
    expect(mode).toContain('PORTION_CHIPS.map')
    expect(mode).toContain('onPress={() => setPortion(g)}')
    // чип — кнопка с ролью и подписью для экранного диктора
    expect(mode).toContain('accessibilityRole="button"')
    expect(mode).toContain('Порция ${g} грамм: дописать в описание тарелки')
  })

  test('активный чип подкрашен градиентом темы (как пилюли периодов)', () => {
    expect(mode).toContain('portionActive(hint, g)')
    expect(mode).toContain('accessibilityState={{ selected: active }}')
    expect(mode).toContain('colors={[themeColors.accentBright, themeColors.accent]}')
  })

  test('правила тапа — чистый модуль portion-hint', () => {
    const lib = read('src/lib/portion-hint.js')
    expect(lib).toContain('export const PORTION_CHIPS = [150, 200, 300]')
    expect(lib).toContain('export function portionActive')
    expect(lib).toContain('export function applyPortion')
  })
})

describe('юнит: portion-hint — тап по чипу порции', () => {
  const { PORTION_CHIPS, applyPortion, portionActive } = require('@/lib/portion-hint')

  test('пустое поле: чип начинает описание фразой о порции', () => {
    expect(applyPortion('', 150)).toBe('Порция 150 г')
    expect(applyPortion(null, 300)).toBe('Порция 300 г')
  })

  test('есть текст: порция дописывается через запятую (хвостовая запятая срезается)', () => {
    expect(applyPortion('пюре 200 г, рыба 150 г', 250)).toBe('пюре 200 г, рыба 150 г, порция 250 г')
    expect(applyPortion('салат и рыба,', 200)).toBe('салат и рыба, порция 200 г')
    expect(applyPortion('каша', 300)).toBe('каша, порция 300 г')
  })

  test('порция уже в тексте: тап по другому чипу ЗАМЕНЯЕТ её — дублей нет', () => {
    expect(applyPortion('Порция 150 г', 200)).toBe('Порция 200 г')
    expect(applyPortion('пюре 200 г, порция 150 г', 300)).toBe('пюре 200 г, порция 300 г')
    // «~» и регистр тоже считаются фразой о порции
    expect(applyPortion('порция ~150 г', 200)).toBe('порция ~200 г')
    expect(applyPortion('Порция 150 грамм'.replace('грамм', 'г'), 250)).toBe('Порция 250 г')
  })

  test('«порция 1500 г» не считается порцией 150 г (граница цифр)', () => {
    expect(portionActive('порция 1500 г', 150)).toBe(false)
    expect(portionActive('порция 150 г', 150)).toBe(true)
    expect(portionActive('Порция ~200 г.', 200)).toBe(true)
    // «150 граммов» — не чип-фраза (после «г» идёт буква)
    expect(portionActive('порция 150 граммов', 150)).toBe(false)
  })

  test('варианты чипов — ровно как просила Катя', () => {
    expect(PORTION_CHIPS).toEqual([150, 200, 300])
  })
})

describe('экран порции: выбор приёма пищи (просьба Кати 07.12 «рецепт можно было записать — выбрать — завтрак, обед, ужин, перекус»)', () => {
  const portion = read('src/components/food/SelectedFood.jsx')
  const modal = read('src/components/food/AddFoodModal.jsx')
  const plan = read('src/components/planner/PlanScreen.jsx')

  test('на экране порции есть подпись «В какой приём?» и те же вкладки MealTabs', () => {
    expect(portion).toContain('В какой приём?')
    // Вкладки — тот же компонент, что в шапке окна добавления (равные
    // кнопки одной строкой), а не своя копия пилюль
    expect(portion).toContain('<MealTabs meals={meals} mealId={mealId} onChange={onMealChange} />')
  })

  test('список приёмов приходит пропами — без своей копии MEALS', () => {
    expect(portion).toContain('meals = []')
    expect(portion).toContain('onMealChange')
    // Один источник списка приёмов: экран порции не импортирует meals.js
    expect(portion.match(/from '@\/lib\/data\/meals'/)).toBeNull()
  })

  test('AddFoodModal передаёт список и смену приёма в экран порции', () => {
    expect(modal).toContain('meals={meals}')
    expect(modal).toContain('onMealChange={onMealIdChange}')
    // Кнопка и тост называют выбранный приём: meal пересчитывается из mealId
    expect(portion).toContain('Добавить в «${meal.name}»')
    expect(portion).toContain('— в «${meal.name}»')
  })

  test('рецепт с «Плана»: дефолт — ПОСЛЕДНИЙ выбранный приём, смена запоминается', () => {
    // Просьба Кати 08.12: «запоминать последний выбранный приём для
    // рецептов, чтобы не переключать каждый раз» — рецепт открывается
    // в lastMealId (фолбэк — перекус), а выбор на экране порции/в шапке
    // пишется в стор setLastMealId; приём по-прежнему ВИДЕН и меняется
    // (просьба Кати 07.12)
    expect(plan).toContain('setAddMealId(lastMealId || ')
    expect(plan).toContain('setLastMealId(id)')
    expect(plan).toContain('просьба Кати 07.12')
  })
})

describe('юнит: usePhotoQueueStore.add сохраняет подсказку', () => {
  jest.requireActual('./helpers/react-native-stub')
  jest.requireActual('./helpers/async-storage-stub')
  const { usePhotoQueueStore } = require('@/store/usePhotoQueueStore')

  test('hint нормализуется (trim, лимит 200) и живёт в элементе очереди', () => {
    const s = usePhotoQueueStore.getState()
    s.clear()
    const item = s.add('file:///photo1.jpg', '  пюре 200 г, рыба 150 г  ')
    expect(item).not.toBeNull()
    expect(item.hint).toBe('пюре 200 г, рыба 150 г')
    const stored = usePhotoQueueStore.getState().items.find((it) => it.id === item.id)
    expect(stored.hint).toBe('пюре 200 г, рыба 150 г')
    // без подсказки — пустая строка, не undefined
    const item2 = s.add('file:///photo2.jpg')
    expect(item2.hint).toBe('')
    s.clear()
  })
})

describe('юнит: useSheetPad — математика отступа', () => {
  jest.mock('react-native-safe-area-context', () => ({
    useSafeAreaInsets: () => ({ top: 10, bottom: 34, left: 0, right: 0 }),
  }))
  const { useSheetPad } = require('@/lib/useSheetPad')

  test('закрытая клавиатура: 12dp дизайна + полоса навигации', () => {
    expect(useSheetPad()).toBe(12 + 34)
    expect(useSheetPad(0)).toBe(12 + 34)
  })

  test('клавиатура открыта: отступ гварда (уже с inset) + те же 12dp', () => {
    expect(useSheetPad(300)).toBe(300 + 12)
  })
})
