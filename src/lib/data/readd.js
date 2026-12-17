

import { round1 } from './bju'
import { buildFood } from './pick'

export function foodFromRow(row) {
  const g = row.grams > 0 ? row.grams : 0
  const k = g > 0 ? 100 / g : 0
  const per = (v) => round1((v || 0) * k)
  const food = buildFood({
    id: row.foodId || `recent-${row.id || Math.random().toString(36).slice(2, 8)}`,
    name: row.name,
    emoji: row.emoji,
    kcal100: Math.round((row.kcal || 0) * k),
    p: per(row.p),
    f: per(row.f),
    c: per(row.c),
    fib: per(row.fib),
    sug: per(row.sug),
    fe: per(row.fe),
    ca: per(row.ca),
    k: per(row.k),
    mg: per(row.mg),
    vitc: per(row.vitc),
    vita: per(row.vita),
    defaultGrams: g > 0 ? g : 100,
    source: 'recent',
  })

  return { ...food, mk: row.mk != null ? row.mk : food.mk }
}

export function readdRow(addEntry, mealId, row, dayOff = 0) {
  return addEntry(
    mealId,
    {
      food: foodFromRow(row),
      grams: row.grams > 0 ? row.grams : 0,

      kcal: Math.round(row.kcal || 0),
      desc: row.desc,
      note: row.note,
      pieceGrams: row.pieceGrams,
      pieces: row.pieces,
      pw: row.pw,
    },
    dayOff
  )
}
