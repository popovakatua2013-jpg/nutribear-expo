

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('«Повторить день»: кружки-отметки у каждого продукта', () => {
  const src = read('src/components/home/RepeatDayModal.jsx')

  test('строка продукта — чекбокс: кружок СПРАВА, тап переключает', () => {

    expect(src).toContain('accessibilityRole="checkbox"')
    expect(src).toContain('accessibilityState={{ checked: isOn }}')

    expect(src).toMatch(/rounded-full border \$\{\s*\n?\s*isOn \? 'border-bear-accentSoft/)
    expect(src).toContain('{isOn && <Check size={14}')
  })

  test('картинок-эмодзи в строках больше нет (вместо них — отметки)', () => {
    expect(src).not.toContain('{r.emoji')
    expect(src).not.toContain("'🍽'")
  })

  test('копируются только отмеченные: repeatPicked фильтрует по checkedIds', () => {
    expect(src).toMatch(/display\.filter\(\(r\) => checkedIds\.has\(r\.id\)\)/)

    expect(src).toMatch(/const display = rowsOfDay\(picked\)/)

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

    expect(layout.indexOf('installPressHaptics()')).toBeLessThan(layout.indexOf('export default'))
  })

  test('патч подменяет RN.Pressable и вызывает hapticFeedback в onPress', () => {
    expect(patch).toContain("Object.defineProperty(RN, 'Pressable'")
    expect(patch).toContain("hapticFeedback('light')")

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

    expect(water).not.toMatch(/colors=\{\['#/)
    expect(water).not.toMatch(/\{ backgroundColor: '#/)

    expect(water).toContain('backgroundColor: themeColors.good')
  })

  test('в окне веса — свой слой тостов, пересчёт нормы защищён', () => {
    const wm = read('src/components/bmi/WeightModal.jsx')
    expect(wm).toContain('<ToastLayer />')

    expect(wm).toMatch(/function maybeRecalcKcal\(goal, weight, height\) \{\s*\n\s+try \{/)
  })
})
