// Карусель «меню ↔ интервальное питание» на «Плане» (правка Кати 27.11:
// «меню на неделю и листать/смахнуть влево — там будет интервальное
// питание», оформление как в Сбербанке) — без дыр и без потери прежних
// гарантий.
//
// Прежний макет — две колонки (меню слева, голодание + «Добавить рецепт»
// справа) — заменён горизонтальной каруселью: слева большая карточка
// меню, справа из-за края выглядывает карточка голодания, свайп влево
// ставит её во всю ширину (snapToOffsets). «Добавить рецепт» —
// компактная строка-кнопка под каруселью (растягивать нельзя — прошлый
// вариант читался огромной пустой плиткой). Карточка голодания тянется
// на высоту карточки меню (alignItems: 'stretch' + flex:1 у fastCard),
// содержимое распределено по высоте (space-between у fastInner).
//
// Правка Кати 27.11 («разной высоты — сделать одинаково и все
// поменьше»): карточка меню в карусели тоже тянется на высоту ряда
// (cardC: flex: 1 без marginTop — он сдвигал меню вниз), компактные
// элементы ужаты (паддинг 12, день 30, строка приёма 32, кольцо 48).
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

describe('карусель «разбор → меню → покупки → голодание → прогресс» на «Плане»', () => {
  test('горизонтальная прокрутка со снапом по ПЯТИ карточкам (запрос Кати 02.12), ширины от окна', () => {
    // Запрос Кати 02.12: «добавь список покупок тоже в карусель и добавь
    // в карусель первым — разбор недели от напарника» — карточек стало 5,
    // точки снапа считаются из ширин (CARDS_W → CAR_SNAP_OFFSETS)
    expect(src.match(/<ScrollView\n\s*horizontal\n\s*showsHorizontalScrollIndicator=\{false\}\n\s*decelerationRate="fast"\n\s*snapToOffsets=\{CAR_SNAP_OFFSETS\}/)).not.toBeNull()
    // Порядок карточек: разбор → меню → покупки → голодание → прогресс
    expect(src.match(/const CARDS_W = \[menuCardW, menuCardW, fastCardW, fastCardW, fastCardW\]/)).not.toBeNull()
    // Ширины — от окна и боковых отступов вкладки (spacing.xl)
    expect(src.match(/const menuCardW = winW - spacing\.xl \* 2 - CAR_PEEK/)).not.toBeNull()
    expect(src.match(/const fastCardW = winW - spacing\.xl \* 2/)).not.toBeNull()
    expect(src.match(/useWindowDimensions/)).not.toBeNull()
  })

  test('первая карточка — «Разбор недели», вторая — меню, третья — покупки (запрос Кати 02.12)', () => {
    const carousel = src.slice(src.indexOf('snapToOffsets={CAR_SNAP_OFFSETS}'))
    const atReview = carousel.indexOf('Разбор недели от напарника — открыть')
    const atMenu = carousel.indexOf('<MealPlanScreen compact />')
    const atShop = carousel.indexOf('Список покупок — открыть')
    expect(atReview).toBeGreaterThan(-1)
    expect(atMenu).toBeGreaterThan(-1)
    expect(atShop).toBeGreaterThan(-1)
    // Порядок: разбор ПЕРВОЙ, затем меню, затем покупки, затем голодание и «Прогресс»
    expect(atReview).toBeLessThan(atMenu)
    expect(atMenu).toBeLessThan(atShop)
    expect(carousel.indexOf('Интервальное питание — открыть подробнее')).toBeGreaterThan(atShop)
    const atProgress = carousel.indexOf('>Прогресс</Text>')
    expect(atProgress).toBeGreaterThan(carousel.indexOf('Интервальное питание — открыть подробнее'))
  })

  test('карточка голодания тянется на высоту ряда карусели, содержимое распределено по высоте', () => {
    const fastCard = src.match(/fastCard: \{ flex: 1 \}/)
    expect(fastCard).not.toBeNull()
    // Правка Кати 30.11: блок заполнен крупными элементами — паддинг 12
    expect(src.match(/fastInner: \{ padding: 12, flex: 1, justifyContent: 'space-between' \}/)).not.toBeNull()
    // Ширина тап-обёртки — fastCardW, высота — от карусели (stretch)
    expect(src).toContain('style={{ width: fastCardW }}')
    // Растяжение по высоте — alignItems: 'stretch' у contentContainer карусели;
    // 28.11: у ряда ФИКСИРОВАННАЯ высота CAR_H
    expect(src).toContain("alignItems: 'stretch',")
    expect(src).toContain('height: CAR_H + 28')
  })

  test('карточки карусели ОДИНАКОВОЙ высоты (правка Кати 27.11: «сделать одинаково»)', () => {
    // Карточка меню в карусели: без marginTop от вертикальной вёрстки
    // (он сдвигал меню ВНИЗ относительно карточки голодания) и с flex: 1 —
    // тянется на высоту ряда карусели, как fastCard
    expect(menuSrc.match(/cardC: \{ flex: 1, marginTop: 0 \}/)).not.toBeNull()
    expect(menuSrc).toContain('style={[styles.card, compact && styles.cardC]}')
    // Обе карточки стоят в одном ряду карусели — высоту ряда задаёт
    // самая высокая, stretch + flex: 1 дотягивают обе до одного края
    const atStretch = src.indexOf("alignItems: 'stretch',")
    const atMenuCard = src.indexOf('<MealPlanScreen compact />')
    const atFast = src.indexOf('style={{ width: fastCardW }}')
    expect(atMenuCard).toBeGreaterThan(atStretch)
    expect(atFast).toBeGreaterThan(atMenuCard)
  })

  test('список покупок в карусели — вертикальный скролл вместо растягивания вкладки (запрос Кати 02.12)', () => {
    // Чек-лист в карточке карусели листается внутри, список любой длины
    // не растягивает вкладку; старая широкая плитка под каруселью снята
    const carousel = src.slice(src.indexOf('snapToOffsets={CAR_SNAP_OFFSETS}'))
    expect(carousel).toContain('shopListScroll')
    expect(carousel).toContain('shopBodyC')
    expect(src.match(/shopBodyC: \{[^}]*flex: 1, minHeight: 0/)).not.toBeNull()
    // Широкая плитка покупок под каруселью удалена — блок один, в карусели
    expect(src.match(/shopBody: \{/)).toBeNull()
    expect(src.match(/shopSide: \{/)).toBeNull()
  })

  test('«данные не читаются» (правка Кати 30.11): ряд выше, шрифты крупнее; кольцо голодания ужато до 72 (компакт 02.12)', () => {
    // Ряд карусели 196 → 320 — полоса дней и приёмы пищи видны сразу
    expect(src).toContain('const CAR_H = 320')
    // Меню: внутренний View растягивается (flex: 1) — иначе вложенный
    // ScrollView схлопывался в 0 и полоса дней с приёмами вообще
    // не рисовались (на скрине Кати — пустая карточка под шапкой);
    // день 34, строка приёма 34, «Все приёмы пищи» 32
    expect(menuSrc).toContain("cardInnerC: { padding: spacing.m, justifyContent: 'space-between', flex: 1 }")
    expect(menuSrc).toContain('dayBoxC: { height: 34 }')
    expect(menuSrc.match(/mealRowC: \{ gap: 6, minHeight: 34 \}/)).not.toBeNull()
    expect(menuSrc).toContain('showAllC: { height: 32, marginTop: 6 }')
    // Обложки блоков (просьба Кати 30.11): в шапках картинок вместо плиток
    expect(menuSrc).toContain('assets/images/cover-menu.webp')
    expect(menuSrc).toContain('cardCover')
    expect(src).toContain('assets/images/cover-fasting.webp')
    expect(src).toContain('fastCover')
    // Голодание: шапка осталась крупной (обложка 44 + заголовок 15.5),
    // кольцо ужато 116 → 72 (отзыв Кати 02.12: «блок по прежнему очень
    // громоздкий»), кнопка «Подробнее» 32
    expect(src).toContain('size={72}')
    expect(src).not.toContain('size={116}')
    expect(src.match(/fastTitle: \{ \.\.\.type\.title, fontSize: 15\.5/)).not.toBeNull()
    expect(src.match(/height: 32,\n    alignSelf: 'stretch',/)).not.toBeNull()
  })

  test('«Прогресс» в карусели: той же ширины и высоты, без своего marginTop', () => {
    // Обёртка пятой карточки — fastCardW (во всю ширину при снапе),
    // NeonCard — cardC (flex: 1, marginTop: 0) + компактные стили C
    const carousel = src.slice(src.indexOf('snapToOffsets={CAR_SNAP_OFFSETS}'))
    expect(carousel).toContain('<View style={{ width: fastCardW }}>')
    expect(carousel).toContain('style={[styles.card, styles.cardC]}')
    expect(carousel).toContain('innerStyle={[styles.cardInner, styles.cardInnerC]}')
    // У карточки прогресса в карусели НЕТ собственного marginTop от вёрстки
    expect(src.match(/cardC: \{ flex: 1, marginTop: 0 \}/)).not.toBeNull()
  })

  test('карточка «Разбор недели» показывает статус: сниппет готового разбора или подсказку, у free — бейдж Premium', () => {
    const carousel = src.slice(src.indexOf('snapToOffsets={CAR_SNAP_OFFSETS}'))
    const reviewCard = carousel.slice(carousel.indexOf('Разбор недели от напарника — открыть'))
    expect(reviewCard.indexOf('revSnippet')).toBeGreaterThan(-1)
    expect(reviewCard.indexOf('revHint')).toBeGreaterThan(-1)
    expect(reviewCard).toContain('👑 Premium')
    expect(reviewCard).toContain('Открыть разбор')
    // Строка-дубликат разбора под каруселью удалена — карточка одна
    expect(src.match(/styles\.reviewRow\b/)).toBeNull()
  })

  test('кольцо голодания сохранило toneOver={false} — цвет темы сверх цели', () => {
    const fastRing = src.match(/<Ring\n\s*pct=\{fastPct\}[\s\S]*?\/>/)
    expect(fastRing).not.toBeNull()
    expect(fastRing[0]).toContain('toneOver={false}')
  })

  test('«Добавить рецепт» — компактная строка-кнопка под каруселью', () => {
    const recipeCard = src.match(/recipeCard: \{\n([^\n]*\n)+?\s*\},/)[0]
    expect(recipeCard).not.toContain('flex: 1')
    // marginTop 16 — единый отступ между блоками (правка Кати 27.11:
    // «между блоками нет отступов — сделать отступ»; было 10)
    expect(recipeCard).toContain('marginTop: 16')
    // Строка-кнопка: иконка слева, тексты в столбик, шеврон справа
    const recipeInner = src.match(/recipeInner: \{\n([^\n]*\n)+?\s*\},/)[0]
    expect(recipeInner).toContain("flexDirection: 'row'")
    expect(src.match(/recipeTexts: \{ flex: 1, minWidth: 0 \}/)).not.toBeNull()
    // Рецепт стоит ПОСЛЕ карусели (под ней), не внутри
    const atCarousel = src.indexOf('snapToOffsets={CAR_SNAP_OFFSETS}')
    const atRecipe = src.indexOf('Добавить рецепт — свои рецепты')
    expect(atRecipe).toBeGreaterThan(atCarousel)
  })
})
