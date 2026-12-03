// Регрессии правок Кати 03.12 (вечер): «Повторить день» с кружками-
// отметками и глобальная вибрация. Статический аудит исходников.

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('«Повторить день»: кружки-отметки у каждого продукта', () => {
  const src = read('src/components/home/RepeatDayModal.jsx')

  test('строка продукта — чекбокс: кружок СПРАВА, тап переключает', () => {
    // строка — Pressable с ролью checkbox и состоянием checked
    expect(src).toContain('accessibilityRole="checkbox"')
    expect(src).toContain('accessibilityState={{ checked: isOn }}')
    // кружок-отметка — свой View справа после калорий, с Check внутри
    expect(src).toMatch(/rounded-full border \$\{\s*\n?\s*isOn \? 'border-bear-accentSoft/)
    expect(src).toContain('{isOn && <Check size={14}')
  })

  test('картинок-эмодзи в строках больше нет (вместо них — отметки)', () => {
    expect(src).not.toContain('{r.emoji')
    expect(src).not.toContain("'🍽'")
  })

  test('копируются только отмеченные: repeatPicked фильтрует по checkedIds', () => {
    expect(src).toMatch(/display\.filter\(\(r\) => checkedIds\.has\(r\.id\)\)/)
    // источник строк — тот же rowsOfDay, что рисует список (id совпадают)
    expect(src).toMatch(/const display = rowsOfDay\(picked\)/)
    // выбор другого дня перезаполняет отметки всеми строками этого дня
    expect(src).toMatch(/setCheckedIds\(new Set\(rowsOfDay\(picked\)/)
  })

  test('кнопка копирования показывает число отмеченных и гаснет при нуле', () => {
    expect(src).toContain('checkedIds.size === 0')
    expect(src).toMatch(/Скопировать в сегодня \(\$\{checkedIds\.size\}/)
    expect(src).toContain('Отметьте хотя бы одну запись')
  })

  test('переключение отметки вибрирует (глобальный тап-хаптик)', () => {
    expect(src).toContain("hapticFeedback('selection')")
  })
})

describe('глобальная вибрация на каждый тап (press-haptics)', () => {
  const layout = read('app/_layout.jsx')
  const patch = read('src/lib/press-haptics.js')

  test('патч Pressable устанавливается при старте корневого макета', () => {
    expect(layout).toContain("from '@/lib/press-haptics'")
    expect(layout).toMatch(/installPressHaptics\(\)/)
    // установка — до первых рендеров (в теле модуля, не в эффекте)
    expect(layout.indexOf('installPressHaptics()')).toBeLessThan(layout.indexOf('export default'))
  })

  test('патч подменяет RN.Pressable и вызывает hapticFeedback в onPress', () => {
    expect(patch).toContain("Object.defineProperty(RN, 'Pressable'")
    expect(patch).toContain("hapticFeedback('light')")
    // на web вибраций нет, повторная установка — no-op
    expect(patch).toContain("Platform.OS === 'web'")
    expect(patch).toContain('if (installed')
  })

  test('настройка «Вибро-отклик» по-прежнему гейтит вибрацию', () => {
    const haptics = read('src/lib/haptics.js')
    expect(haptics).toContain('useUiPrefsStore.getState().haptics')
  })
})

describe('вода и вес: поверхности в цвете активной темы', () => {
  test('фон шторки «Воды» — токены темы, без захардкоженного navy', () => {
    const water = read('src/components/home/WaterModal.jsx')
    expect(water).toContain('colors={[themeColors.deep, themeColors.pop, themeColors.deep]}')
    // ловим ИСПОЛЬЗОВАНИЕ литералов (градиент и фон кнопок),
    // а не упоминания в комментариях-историях
    expect(water).not.toMatch(/colors=\{\['#/)
    expect(water).not.toMatch(/\{ backgroundColor: '#/)
    // кнопка «Сохранить» — good темы, а не чужой зелёный
    expect(water).toContain('backgroundColor: themeColors.good')
  })

  test('в окне веса — свой слой тостов, пересчёт нормы защищён', () => {
    const wm = read('src/components/bmi/WeightModal.jsx')
    expect(wm).toContain('<ToastLayer />')
    // maybeRecalcKcal не может уронить приложение
    expect(wm).toMatch(/function maybeRecalcKcal\(goal, weight, height\) \{\s*\n\s+try \{/)
  })
})
