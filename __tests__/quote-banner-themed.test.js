// Аудит правки Кати 03.12 («медвежонок отделился от основной темы,
// сделай по другому как видишь»): фото banner-bear.webp (мишка на скале
// с фиолетово-розовым закатом) жило своей палитрой поверх любой темы —
// в зелёной читалось чужим сиреневым пятном, в plain-режиме выглядело
// инородно. Баннер «Отчётов» и карточка-цитата «Главной» теперь —
// карточка на NeonCard с цитатой цветом темы и «следом мишки»
// (три лапки-шага акцентом активной темы); фото и ассет убраны.
// Тест — статический аудит исходников (как reports-layout-audit.test.js).

const fs = require('fs')
const path = require('path')

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8')

describe('цитата-баннер в языке темы: без фото, карточка NeonCard, след мишки', () => {
  const banner = read('src/components/activity/MotivationBanner.jsx')
  const quote = read('src/components/home/QuoteCard.jsx')

  test('фото banner-bear.webp больше нигде не загружается, ассет удалён', () => {
    // ловим именно использование ассета (require), не упоминания
    // в комментариях-историях правок
    expect(banner).not.toMatch(/require\(/)
    expect(quote).not.toMatch(/require\(/)
    expect(quote).not.toContain('<Image')
    expect(fs.existsSync(path.join(__dirname, '..', 'assets/images/banner-bear.webp'))).toBe(false)
  })

  test('баннер — карточка темы (NeonCard) со следом мишки и цитатой цветом темы', () => {
    expect(banner).toContain('NeonCard')
    expect(banner).toContain('PawPrint')
    expect(banner).toContain('text-bear-text')
    expect(banner).toContain('Маленькие шаги приводят к большим результатам')
    // plain-режим поддерживается самим NeonCard — своих градиентов
    // поверх фото больше нет
    expect(banner).not.toContain('LinearGradient')
  })

  test('цитата «Главной» — тот же компонент (один вид на обеих вкладках)', () => {
    expect(quote).toContain('MotivationBanner')
    // фото-вьюхи в карточке больше нет
    expect(quote).not.toContain('<Image')
  })
})
