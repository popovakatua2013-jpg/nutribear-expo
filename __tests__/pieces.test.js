// Юнит-тесты штучного учёта (просьба Кати 29.11): «добавь поштучно —
// 1 вар яйцо среднее и С0, 1 банан средний, 1 яблоко» + новые продукты
// (фруктовые шарики в какао, конфеты QUADREX глазированные).
import {
  FOODS,
  kcalForPortion,
  exactPieces,
  PIECE_COUNTS,
} from '@/lib/data/foods'
import { piecesFor, pieceWord } from '@/lib/data/pieces'
import { toBuildItem } from '@/lib/data/to-item'
import { buildFood } from '@/lib/data/pick'
import { portionLabel } from '@/lib/format'
import { rescaleEntry } from '@/lib/data/diary'

const byId = (id) => FOODS.find((f) => f.id === id)

describe('новые продукты в базе', () => {
  test('фруктовые шарики в какао: 224 ккал, Б 2.4 / Ж 0.15 / У 53.5', () => {
    const f = byId('fruit-cocoa-balls')
    expect(f).toBeDefined()
    expect(f.kcal).toBe(224)
    expect(f.p).toBe(2.4)
    expect(f.f).toBe(0.15)
    expect(f.c).toBe(53.5)
    // searchable по «шарик», «пастила» и «какао»
    expect(f.name.toLowerCase()).toContain('шарик')
    expect(f.name.toLowerCase()).toContain('пастила')
  })

  test('конфеты QUADREX: 537 ккал, Б 4.8 / Ж 33.6 / У 56.6 (данные Конфил)', () => {
    const f = byId('quadrex-candy')
    expect(f).toBeDefined()
    expect(f.kcal).toBe(537)
    expect(f.p).toBe(4.8)
    expect(f.f).toBe(33.6)
    expect(f.c).toBe(56.6)
    expect(/quadrex|квадрекс/i.test(f.name)).toBe(true)
  })

  test('яйцо С0 — отдельная позиция рядом с обычным яйцом', () => {
    const c0 = byId('boiled-egg-c0')
    expect(c0).toBeDefined()
    expect(byId('boiled-egg')).toBeDefined()
    expect(c0.kcal).toBe(155) // БЖУ яйца то же — отличается только вес
  })

  test('ккал одной штуки: шарик ≈ 27, конфета ≈ 32, яйцо С0 ≈ 101', () => {
    expect(kcalForPortion(byId('fruit-cocoa-balls'), 12)).toBe(27)
    expect(kcalForPortion(byId('quadrex-candy'), 6)).toBe(32)
    expect(kcalForPortion(byId('boiled-egg-c0'), 65)).toBe(101)
    expect(kcalForPortion(byId('boiled-egg'), 55)).toBe(85)
  })
})

describe('piecesFor: граммы одной штуки', () => {
  test('явное поле pieceGrams приоритетнее шаблонов имени', () => {
    expect(piecesFor({ pieceGrams: 42, name: 'Банан' }).grams).toBe(42)
  })

  test('база по id: яйцо 55, С0 65, шарик 12, QUADREX 6', () => {
    expect(piecesFor({ id: 'boiled-egg' })).toEqual({ grams: 55, w: ['яйцо', 'яйца', 'яиц'] })
    expect(piecesFor({ id: 'boiled-egg-c0' }).grams).toBe(65)
    expect(piecesFor({ id: 'fruit-cocoa-balls' }).grams).toBe(12)
    expect(piecesFor({ id: 'quadrex-candy' }).grams).toBe(6)
  })

  test('шаблоны имени: банан, яблоко, конфеты, пельмени, роллы, хлеб', () => {
    expect(piecesFor({ name: 'Банан средний' }).grams).toBe(120)
    expect(piecesFor({ name: 'Яблоко' }).grams).toBe(150)
    expect(piecesFor({ name: 'Банановые чипсы' })).toBeNull()
    expect(piecesFor({ name: 'Яблочный сок' })).toBeNull()
    expect(piecesFor({ name: 'Конфеты Женькины мечты' })).toEqual({
      grams: 10,
      w: ['конфета', 'конфеты', 'конфет'],
    })
    expect(piecesFor({ name: 'Пельмени отварные' }).grams).toBe(12)
    expect(piecesFor({ name: 'Ролл Калифорния' }).grams).toBe(25)
    expect(piecesFor({ name: 'Хлеб белый' }).grams).toBe(30)
    expect(piecesFor({ name: 'Овсянка на молоке' })).toBeNull()
    expect(piecesFor({ name: 'Куриная грудка гриль' })).toBeNull()
  })

  test('ловушки имени: «Фруктовые шарики в какао» — это штуки, не напиток', () => {
    expect(piecesFor({ name: 'Фруктовые шарики в какао (шариковая пастила)' }).grams).toBe(12)
    // «Салат с яйцом» не штучное, а «Яйцо С0 варёное» — 65 г
    expect(piecesFor({ name: 'Салат с яйцом' })).toBeNull()
    expect(piecesFor({ name: 'Яйцо С0 варёное' }).grams).toBe(65)
    expect(piecesFor({ name: 'Яйцо C0 варёное' }).grams).toBe(65) // латиница
    expect(piecesFor({ name: 'Яйцо перепелиное' }).grams).toBe(15)
  })

  test('свои продукты проходят через buildFood с pieceGrams', () => {
    const item = toBuildItem({ id: 'x', name: 'Свои конфеты', kcal: 500, pieceGrams: 7 })
    const food = buildFood({ ...item, kcal100: 500, source: 'user' })
    expect(food.pieceGrams).toBe(7)
    expect(piecesFor(food).grams).toBe(7)
  })
})

describe('exactPieces: целые штуки в порции', () => {
  test('кратный вес и допуск 6%, некратный — 0', () => {
    const egg = { pieceGrams: 55 }
    expect(exactPieces(egg, 110)).toBe(2)
    expect(exactPieces(egg, 58)).toBe(1) // в пределах допуска
    expect(exactPieces(egg, 100)).toBe(0) // не кратна штуке
    expect(exactPieces(egg, 0)).toBe(0)
    expect(exactPieces(null, 110)).toBe(0)
  })

  test('PIECE_COUNTS — кнопки 1/2/3/5 штук', () => {
    expect(PIECE_COUNTS).toEqual([1, 2, 3, 5])
  })
})

describe('pieceWord: русское склонение', () => {
  test('1 яйцо / 2 яйца / 5 яиц, инвариантное «шт»', () => {
    const egg = ['яйцо', 'яйца', 'яиц']
    expect(pieceWord(1, egg)).toBe('яйцо')
    expect(pieceWord(2, egg)).toBe('яйца')
    expect(pieceWord(5, egg)).toBe('яиц')
    expect(pieceWord(11, egg)).toBe('яиц')
    expect(pieceWord(3, null)).toBe('шт')
    expect(pieceWord(3)).toBe('шт')
  })
})

describe('portionLabel: подпись порции записи', () => {
  test('штучная запись: «2 яйца · 110 г», обычная: «120 г», без веса: «»', () => {
    expect(portionLabel({ grams: 110, pieces: 2, pw: ['яйцо', 'яйца', 'яиц'] })).toBe('2 яйца · 110\u00A0г')
    expect(portionLabel({ grams: 120 })).toBe('120\u00A0г')
    expect(portionLabel({ grams: 0 })).toBe('')
    expect(portionLabel({})).toBe('')
    // старые записи без pw — универсальное «шт»
    expect(portionLabel({ grams: 30, pieces: 5 })).toBe('5 шт · 30\u00A0г')
  })

  test('rescaleEntry пересчитывает штуки при смене граммовки', () => {
    const entry = { id: 'e1', grams: 110, kcal: 171, pieceGrams: 55, pieces: 2, pw: ['яйцо', 'яйца', 'яиц'] }
    const next = rescaleEntry(entry, 'e1', 165)
    expect(next.pieces).toBe(3)
    expect(next.kcal).toBe(Math.round((171 * 165) / 110))
    // у записи без штук поле не появляется
    const plain = rescaleEntry({ id: 'e2', grams: 100, kcal: 50 }, 'e2', 200)
    expect(plain.pieces).toBeUndefined()
  })
})
