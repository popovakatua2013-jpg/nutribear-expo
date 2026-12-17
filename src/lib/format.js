

import { pieceWord } from './data/pieces'

export function formatNum(n) {
  return Math.round(n || 0).toLocaleString('ru-RU')
}

export function portionLabel(entry) {
  const g = Math.round(Number(entry?.grams) || 0)
  if (Number(entry?.pieces) > 0 && g > 0) {
    return `${entry.pieces} ${pieceWord(entry.pieces, entry.pw)} · ${g}\u00A0г`
  }
  return g > 0 ? `${g}\u00A0г` : ''
}

export function todayLabel() {
  const now = new Date()
  const dayMonth = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
  }).format(now)
  return `Сегодня, ${dayMonth}`
}

export function pluralDays(n) {
  const m10 = Math.abs(Math.round(n)) % 10
  const m100 = Math.abs(Math.round(n)) % 100
  if (m10 === 1 && m100 !== 11) return 'день'
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'дня'
  return 'дней'
}

export function dishesWord(n) {
  const m10 = Math.abs(Math.round(n)) % 10
  const m100 = Math.abs(Math.round(n)) % 100
  if (m10 === 1 && m100 !== 11) return 'блюдо'
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'блюда'
  return 'блюд'
}

export function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
