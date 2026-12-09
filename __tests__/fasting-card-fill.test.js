// Вкладка «План» после разбора Кати 03.12 («переделай эти блоки
// полностью (не карусель)», скрины «Списка покупок», «Интервального
// питания» и «Прогресса»): в карусели карточки тянулись на высоту ряда
// меню (CAR_H = 320) и пустовали на треть — «Список покупок» с пустым
// списком был сплошной пустотой, у «Интервального питания» пустоты
// торчали над и под кольцом, у «Прогресса» — под графиком.
//
// Теперь: в карусели (как в Сбербанке, просьба Кати 27.11) остались
// только «Разбор недели» (первая — запрос Кати 02.12) и «Меню на
// неделю» (во всю ширину при снапе); «Интервальное питание»,
// «Прогресс», «Прогноз цели» и «Список покупок» — обычные карточки под
// каруселью, высота по контенту: без flex-растяжения и space-between,
// равные зазоры через gap, у покупок — пустое состояние с иллюстрацией,
// чек-лист в скролле с потолком высоты (вкладку не растягивает —
// прежняя гарантия запроса 02.12 сохранена).
//
// Прежние гарантии, которые проверяем и дальше: снап по ширинам от
// окна, растяжение карточек ряда (alignItems: 'stretch' + flex: 1),
// ряд 320 для читаемости меню (30.11), кольцо голодания 72 с
// toneOver={false}, обложки блоков (30.11), «Добавить рецепт» —
// компактная строка-кнопка.
//
// Тест — статический аудит исходников (как module-colors.test.js).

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

// Карусель — от JSX со снапом до его закрытия (6 пробелов — внешний
// вертикальный ScrollView закрывается с 4)
const atSnap = src.indexOf('snapToOffsets={CAR_SNAP_OFFSETS}')
const carousel = src.slice(atSnap, src.indexOf('      </ScrollView>', atSnap))
// Всё, что ниже карусели
const below = src.slice(src.indexOf('      </ScrollView>', atSnap))

describe('карусель «разбор → меню» и блоки под ней на «Плане»', () => {
  test('карусель: горизонтальная прокрутка со снапом по ДВУМ карточкам, ширины от окна', () => {
    expect(carousel.length).toBeGreaterThan(0)
    expect(src.match(/const CARDS_W = \[menuCardW, fastCardW\]/)).not.toBeNull()
    // Ширины — от окна и боковых отступов вкладки (spacing.xl)
    expect(src.match(/const menuCardW = winW - spacing\.xl \* 2 - CAR_PEEK/)).not.toBeNull()
    expect(src.match(/const fastCardW = winW - spacing\.xl \* 2/)).not.toBeNull()
    expect(src.match(/useWindowDimensions/)).not.toBeNull()
    // Ряд фиксированной высоты, карточки тянутся stretch'ем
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
    // Меню — последняя карточка: во всю ширину при снапе
    expect(carousel).toContain('<View style={{ width: fastCardW }}>\n          <MealPlanScreen compact />')
    // Три блока из скринов Кати — под каруселью, не внутри
    expect(carousel).not.toContain('Список покупок — открыть')
    expect(carousel).not.toContain('Интервальное питание — открыть подробнее')
    expect(carousel).not.toContain('>Прогресс</Text>')
    // Порядок под каруселью: голодание → прогресс → прогноз → покупки → рецепт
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
    // Меню растягивается внутри ряда (иначе вложенный ScrollView
    // схлопывался — «данные меню не читаются», фикс 30.11)
    expect(menuSrc).toContain("cardInnerC: { padding: spacing.m, justifyContent: 'space-between', flex: 1 }")
    expect(menuSrc).toContain('dayBoxC: { height: 32 }')
    expect(menuSrc.match(/mealRowC: \{ gap: 6, minHeight: 32 \}/)).not.toBeNull()
    expect(menuSrc).toContain('showAllC: { height: 32, marginTop: 5 }')
    expect(menuSrc).toContain('assets/images/cover-menu.webp')
  })

  test('«Интервальное питание» под каруселью: высота по контенту, без пустот ряда', () => {
    // Карточка больше не растягивается на ряд: без flex: 1 и
    // space-between — равные зазоры через gap
    expect(src.match(/fastCard: \{ marginTop: spacing\.m \}/)).not.toBeNull()
    expect(src.match(/fastInner: \{ padding: 12, gap: 10 \}/)).not.toBeNull() // уплотнение 10.12
    expect(below).toContain('Интервальное питание — открыть подробнее')
    // Обложка в шапке (просьба Кати 30.11): require на модуле,
    // рендер FAST_COVER — в карточке под каруселью
    expect(src).toContain('assets/images/cover-fasting.webp')
    expect(below).toContain('source={FAST_COVER}')
    expect(below).toContain('fastCover')
    expect(src.match(/fastTitle: \{ \.\.\.type\.title, fontSize: 15\.5/)).not.toBeNull()
    // Живой чип «Идёт · 3 ч 20 мин» — ход таймера виден на карточке
    expect(below).toContain('fastLive')
    expect(below).toContain('fmtDurShort(fastElapsed)')
    // Кнопка «Подробнее» 32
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
    // Компакт-варианты карусели сняты — карточка снова по контенту
    expect(src.match(/progressRowC/)).toBeNull()
    expect(src.match(/segRowC/)).toBeNull()
    expect(src.match(/progressRow: \{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 10 \}/)).not.toBeNull() // уплотнение 10.12
    // Кольцо дня крупнее (64): в карточке по контенту есть место
    const progressRing = src.match(/<Ring\n\s*pct=\{kcalGoal[\s\S]*?\/>/)
    expect(progressRing).not.toBeNull()
    expect(progressRing[0]).toContain('size={64}')
    expect(progressRing[0]).not.toContain('toneOver')
    // «За 7 дней ›» — в «Отчёты»
    expect(below).toContain("router.navigate('/activity')")
    // График недели и переключатель на месте
    expect(below).toContain('<TrendChart')
    expect(below).toContain('METRICS.map')
  })

  test('«Список покупок» под каруселью: скролл с потолком высоты, пустое состояние с иллюстрацией', () => {
    expect(below).toContain('Список покупок — открыть')
    // Чек-лист листается внутри, вкладку не растягивает: потолок высоты
    expect(src.match(/shopListScroll: \{ flex: 1, minWidth: 0, maxHeight: 148 \}/)).not.toBeNull() // уплотнение 10.12
    expect(below).toContain('nestedScrollEnabled')
    // Карточка по контенту — без растяжения на ряд карусели
    expect(src.match(/shopBody: \{ flexDirection: 'row', gap: 12, marginTop: 10, minHeight: 104, alignItems: 'stretch' \}/)).not.toBeNull() // уплотнение 10.12
    // Пустое состояние: пакет + «Пока пусто» + подсказка (в карусели
    // пустой список был просто пустотой на весь ряд)
    expect(below).toContain('shopEmptyWrap')
    expect(below).toContain('shopEmptyArt')
    expect(below).toContain('shopEmptyTitle')
    expect(below).toContain('Пока пусто')
    // Компакт-варианты карусели сняты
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
    // Строка-дубликат разбора под каруселью удалена — карточка одна
    expect(src.match(/styles\.reviewRow\b/)).toBeNull()
  })

  test('«Прогноз цели» и «Добавить рецепт» — под блоками, не в карусели', () => {
    // Прогноз: строка-плитка под «Прогрессом» (дефицит по дневнику)
    expect(below).toContain('forecastText.title')
    expect(below).toContain('forecastText.sub')
    // Рецепт — компактная строка-кнопка (растягивать нельзя)
    const recipeCard = src.match(/recipeCard: \{\n([^\n]*\n)+?\s*\},/)[0]
    expect(recipeCard).not.toContain('flex: 1')
    expect(recipeCard).toContain('marginTop: 16')
    const recipeInner = src.match(/recipeInner: \{\n([^\n]*\n)+?\s*\},/)[0]
    expect(recipeInner).toContain("flexDirection: 'row'")
    expect(src.match(/recipeTexts: \{ flex: 1, minWidth: 0 \}/)).not.toBeNull()
  })
})
