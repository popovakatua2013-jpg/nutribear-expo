

const fs = require('fs')
const path = require('path')

const src = fs.readFileSync(
  path.join(__dirname, '..', 'src/components/planner/PlanScreen.jsx'),
  'utf8',
)

const menuSrc = fs.readFileSync(
  path.join(__dirname, '..', 'src/components/planner/MealPlanScreen.jsx'),
  'utf8',
)

const atSnap = src.indexOf('snapToOffsets={CAR_SNAP_OFFSETS}')
const carousel = src.slice(atSnap, src.indexOf('      </ScrollView>', atSnap))

const below = src.slice(src.indexOf('      </ScrollView>', atSnap))

describe('карусель «разбор → меню» и блоки под ней на «Плане»', () => {
  test('карусель: горизонтальная прокрутка со снапом по ДВУМ карточкам, ширины от окна', () => {
    expect(carousel.length).toBeGreaterThan(0)
    expect(src.match(/const CARDS_W = \[menuCardW, fastCardW\]/)).not.toBeNull()

    expect(src.match(/const menuCardW = winW - spacing\.xl \* 2 - CAR_PEEK/)).not.toBeNull()
    expect(src.match(/const fastCardW = winW - spacing\.xl \* 2/)).not.toBeNull()
    expect(src.match(/useWindowDimensions/)).not.toBeNull()

    expect(src).toContain('const CAR_H = 320')
    expect(src).toContain("alignItems: 'stretch',")
    expect(src).toContain('height: CAR_H + 28')
  })

  test('в карусели — «Разбор недели» (первая) и меню (последняя, во всю ширину); покупки/голодание/прогресс — НЕ в карусели', () => {
    const atReview = carousel.indexOf('Разбор недели от напарника — открыть')
    const atMenu = carousel.indexOf('<MealPlanScreen compact />')
    expect(atReview).toBeGreaterThan(-1)
    expect(atMenu).toBeGreaterThan(-1)
    expect(atReview).toBeLessThan(atMenu)

    expect(carousel).toContain('<View style={{ width: fastCardW }}>\n          <MealPlanScreen compact />')

    expect(carousel).not.toContain('Список покупок — открыть')
    expect(carousel).not.toContain('Интервальное питание — открыть подробнее')
    expect(carousel).not.toContain('>Прогресс</Text>')

    const atFast = below.indexOf('Интервальное питание — открыть подробнее')
    const atProgress = below.indexOf('>Прогресс</Text>')
    const atForecast = below.indexOf('forecastText.title')
    const atShop = below.indexOf('Список покупок — открыть')
    const atRecipe = below.indexOf('Добавить рецепт — свои рецепты')
    expect(atFast).toBeGreaterThan(-1)
    expect(atProgress).toBeGreaterThan(atFast)
    expect(atForecast).toBeGreaterThan(atProgress)
    expect(atShop).toBeGreaterThan(atForecast)
    expect(atRecipe).toBeGreaterThan(atShop)
  })

  test('карточка меню в карусели тянется на высоту ряда (правка Кати 27.11: «сделать одинаково»)', () => {
    expect(menuSrc.match(/cardC: \{ flex: 1, marginTop: 0 \}/)).not.toBeNull()
    expect(menuSrc).toContain('style={[styles.card, compact && styles.cardC]}')

    expect(menuSrc).toContain("cardInnerC: { padding: spacing.m, justifyContent: 'space-between', flex: 1 }")
    expect(menuSrc).toContain('dayBoxC: { height: 32 }')
    expect(menuSrc.match(/mealRowC: \{ gap: 6, minHeight: 32 \}/)).not.toBeNull()
    expect(menuSrc).toContain('showAllC: { height: 32, marginTop: 5 }')
    expect(menuSrc).toContain('assets/images/cover-menu.webp')
  })

  test('«Интервальное питание» под каруселью: высота по контенту, без пустот ряда', () => {

    expect(src.match(/fastCard: \{ marginTop: spacing\.m \}/)).not.toBeNull()
    expect(src.match(/fastInner: \{ padding: 12, gap: 10 \}/)).not.toBeNull()
    expect(below).toContain('Интервальное питание — открыть подробнее')

    expect(src).toContain('assets/images/cover-fasting.webp')
    expect(below).toContain('source={FAST_COVER}')
    expect(below).toContain('fastCover')
    expect(src.match(/fastTitle: \{ \.\.\.type\.title, fontSize: 15\.5/)).not.toBeNull()

    expect(below).toContain('fastLive')
    expect(below).toContain('fmtDurShort(fastElapsed)')

    expect(src.match(/height: 32,\n    alignSelf: 'stretch',/)).not.toBeNull()
  })

  test('кольцо голодания: 72 (компакт 02.12), toneOver={false} — цвет темы сверх цели', () => {
    expect(below).toContain('size={72}')
    expect(src).not.toContain('size={116}')
    const fastRing = src.match(/<Ring\n\s*pct=\{fastPct\}[\s\S]*?\/>/)
    expect(fastRing).not.toBeNull()
    expect(fastRing[0]).toContain('toneOver={false}')
  })

  test('«Прогресс» под каруселью: полноразмерные стили, «За 7 дней» ведёт в «Отчёты»', () => {
    expect(below).toContain('>Прогресс</Text>')

    expect(src.match(/progressRowC/)).toBeNull()
    expect(src.match(/segRowC/)).toBeNull()
    expect(src.match(/progressRow: \{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 10 \}/)).not.toBeNull()

    const progressRing = src.match(/<Ring\n\s*pct=\{kcalGoal[\s\S]*?\/>/)
    expect(progressRing).not.toBeNull()
    expect(progressRing[0]).toContain('size={64}')
    expect(progressRing[0]).not.toContain('toneOver')

    expect(below).toContain("router.navigate('/activity')")

    expect(below).toContain('<TrendChart')
    expect(below).toContain('METRICS.map')
  })

  test('«Список покупок» под каруселью: скролл с потолком высоты, пустое состояние с иллюстрацией', () => {
    expect(below).toContain('Список покупок — открыть')

    expect(src.match(/shopListScroll: \{ flex: 1, minWidth: 0, maxHeight: 148 \}/)).not.toBeNull()
    expect(below).toContain('nestedScrollEnabled')

    expect(src.match(/shopBody: \{ flexDirection: 'row', gap: 12, marginTop: 10, minHeight: 104, alignItems: 'stretch' \}/)).not.toBeNull()

    expect(below).toContain('shopEmptyWrap')
    expect(below).toContain('shopEmptyArt')
    expect(below).toContain('shopEmptyTitle')
    expect(below).toContain('Пока пусто')

    expect(src.match(/shopBodyC/)).toBeNull()
    expect(src.match(/shopSideC/)).toBeNull()
    expect(src.match(/shopArtC/)).toBeNull()
  })

  test('карточка «Разбор недели» показывает статус: сниппет готового разбора или подсказку, у free — бейдж Premium', () => {
    const reviewCard = carousel.slice(carousel.indexOf('Разбор недели от напарника — открыть'))
    expect(reviewCard.indexOf('revSnippet')).toBeGreaterThan(-1)
    expect(reviewCard.indexOf('revHint')).toBeGreaterThan(-1)
    expect(reviewCard).toContain('👑 Premium')
    expect(reviewCard).toContain('Открыть разбор')

    expect(src.match(/styles\.reviewRow\b/)).toBeNull()
  })

  test('«Прогноз цели» и «Добавить рецепт» — под блоками, не в карусели', () => {

    expect(below).toContain('forecastText.title')
    expect(below).toContain('forecastText.sub')

    const recipeCard = src.match(/recipeCard: \{\n([^\n]*\n)+?\s*\},/)[0]
    expect(recipeCard).not.toContain('flex: 1')
    expect(recipeCard).toContain('marginTop: 16')
    const recipeInner = src.match(/recipeInner: \{\n([^\n]*\n)+?\s*\},/)[0]
    expect(recipeInner).toContain("flexDirection: 'row'")
    expect(src.match(/recipeTexts: \{ flex: 1, minWidth: 0 \}/)).not.toBeNull()
  })
})
