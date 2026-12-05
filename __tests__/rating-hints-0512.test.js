// Функционал Кати 05.12 из списка предложений («Делай»): строки рейтинга
// питания кликабельные — тап по строке метрики раскрывает короткую
// подсказку «как поднять именно её», повторный тап сворачивает.
// Подсказки — простая еда и ориентиры ВОЗ/МЗ РФ, без медрекомендаций;
// у микро-метрик напоминают, что данные есть у блюд из базы.
// Статический аудит исходника + покрытие подсказками всех метрик.

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')
const src = read('src/components/home/NutritionRating.jsx')

describe('строки рейтинга кликабельные: строка-кнопка с шевроном', () => {
  test('MetricRow — Pressable-кнопка (role button, selected, тап-тоггл)', () => {
    expect(src).toContain(
      'function MetricRow({ label, value, norm, score, over, note, open, hint, onToggle })',
    )
    expect(src).toContain('onPress={onToggle}')
    expect(src).toContain('accessibilityRole="button"')
    expect(src).toContain('accessibilityState={{ selected: !!open }}')
    expect(src).toMatch(/active:opacity-80/)
  })

  test('шеврон справа от нормы показывает состояние строки', () => {
    expect(src).toMatch(/open \? \(\s*\n\s*<ChevronUp size=\{14\} color=\{themeColors\.dim\} \/>/)
    expect(src).toMatch(/<ChevronDown size=\{14\} color=\{themeColors\.dim\} \/>/)
  })

  test('подсказка — блок в стиле «пояснения балла» (рамка+подложка темы)', () => {
    expect(src).toMatch(/open && hint \? \(/)
    expect(src).toMatch(/border-bear-accentBorder bg-bear-accentFaint/)
    expect(src).toContain('text-bear-sub')
  })

  test('в компоненте — состояние открытой метрики и тоггл по ключу', () => {
    expect(src).toContain('const [openMetric, setOpenMetric] = useState(null)')
    expect(src).toContain('open={openMetric === key}')
    expect(src).toContain('hint={METRIC_HINTS[key]}')
    expect(src).toMatch(
      /onToggle=\{\(\) => setOpenMetric\(\(cur\) => \(cur === key \? null : key\)\)\}/,
    )
  })
})

describe('подсказки: покрыты все 11 метрик, без медрекомендаций', () => {
  // Ключи строк из rows: 3 главные + 8 под «Подробнее»
  const KEYS = ['fiber', 'sugar', 'protein', 'fat', 'carbs', 'fe', 'ca', 'k', 'mg', 'vitc', 'vita']

  test('METRIC_HINTS есть для каждой строки рейтинга', () => {
    for (const key of KEYS) {
      expect(src).toMatch(new RegExp(`^  ${key}:$|^  ${key}:`, 'm'))
    }
    // 11 вхождений ключей в объекте подсказок (fiber встречается и в
    // других местах файла — считаем по определению объекта)
    const hintsBlock = src.slice(src.indexOf('const METRIC_HINTS'), src.indexOf('}\n\n// Тап по строке'))
    for (const key of KEYS) {
      expect(hintsBlock).toMatch(new RegExp(`\\b${key}:`))
    }
  })

  test('подсказка сахара — та же логика, что в балле (до 25–50 г, ВОЗ)', () => {
    expect(src).toMatch(/ВОЗ: лучше до 25–50 г\/день/)
  })

  test('подсказка клетчатки — норма ВОЗ 25 г', () => {
    expect(src).toMatch(/Норма ВОЗ — 25 г\/день/)
  })

  test('без обещаний лечения — только еда и источники', () => {
    const hintsBlock = src.slice(src.indexOf('const METRIC_HINTS'), src.indexOf('}\n\n// Тап по строке'))
    expect(hintsBlock).not.toMatch(/лечени|лекарств|таблетк|дозировк/)
  })
})
