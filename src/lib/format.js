// Форматирование чисел и дат (русская локаль)

import { pieceWord } from './data/pieces'

// 2180 -> «2 180»
export function formatNum(n) {
  return Math.round(n || 0).toLocaleString('ru-RU')
}

// Подпись порции записи дневника: «2 яйца · 110 г» у штучных
// (pieceGrams/pieces/pw пишет SelectedFood при добавлении),
// «110 г» у обычных, «» у записей без веса («Только калории»)
export function portionLabel(entry) {
  const g = Math.round(Number(entry?.grams) || 0)
  if (Number(entry?.pieces) > 0 && g > 0) {
    return `${entry.pieces} ${pieceWord(entry.pieces, entry.pw)} · ${g}\u00A0г`
  }
  return g > 0 ? `${g}\u00A0г` : ''
}

// Подпись даты: «Сегодня, 22 октября»
export function todayLabel() {
  const now = new Date()
  const dayMonth = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
  }).format(now)
  return `Сегодня, ${dayMonth}`
}

// Русское склонение дней: 1 день / 2 дня / 5 дней
export function pluralDays(n) {
  const m10 = Math.abs(Math.round(n)) % 10
  const m100 = Math.abs(Math.round(n)) % 100
  if (m10 === 1 && m100 !== 11) return 'день'
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'дня'
  return 'дней'
}

// Русское склонение блюд: 1 блюдо / 2 блюда / 5 блюд
export function dishesWord(n) {
  const m10 = Math.abs(Math.round(n)) % 10
  const m100 = Math.abs(Math.round(n)) % 100
  if (m10 === 1 && m100 !== 11) return 'блюдо'
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'блюда'
  return 'блюд'
}

// Генерация простого id записи
export function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
