// Помощники по БЖУ: белки/жиры/углеводы, граммы на 100 г продукта,
// и единые автонормы нутриентов на день.

import { FIBER_NORM } from './nutrition'

const round1 = (n) => Math.round(n * 10) / 10

export { round1 }

// Оценка состава продукта по калорийности, если точных данных нет
// (не норма пользователя, а примерная тарелка продукта):
// 20% ккал из белков, 30% из жиров, 50% из углеводов
export function estimateBju(kcal100) {
  return {
    p: round1((kcal100 * 0.2) / 4),
    f: round1((kcal100 * 0.3) / 9),
    c: round1((kcal100 * 0.5) / 4),
  }
}

// Единые автонормы нутриентов на день от нормы калорий — те же доли,
// что в плане онбординга: белок 30% («Сушка» 35% — сохранение мышц),
// жиры 30% («Сушка» 25%), углеводы 40%, клетчатка 25 г (ВОЗ).
// Аудит 19.11: сводка дня, «План» и подсказки считали по «тарелке»
// 20/30/50 и расходились с планом онбординга (30/30/40) — теперь одна
// функция для всех.
//
// weightKg (если известен) — потолок белка 2,2 г/кг веса (аудит
// калорий 03.12: при высокой норме — «Набор» с профицитом, крупная
// «Поддержка» — 30% ккал белком давало 200+ г в день: это выше любых
// спортивных норм (1,6–2,2 г/кг) и просто не съедается. Излишек белка
// уходит в углеводы — сумма калорий по БЖУ сходится с нормой. Без веса
// потолок не применяется (как раньше)
export function macroNormsFor(kcal, goalId, weightKg = null) {
  const cut = goalId === 'cut'
  let p = Math.round((kcal * (cut ? 0.35 : 0.3)) / 4)
  const f = Math.round((kcal * (cut ? 0.25 : 0.3)) / 9)
  let c = Math.round((kcal * 0.4) / 4)
  if (Number(weightKg) > 0) {
    const cap = Math.round(Number(weightKg) * 2.2)
    if (p > cap) {
      c += p - cap // калории снятого белка (4 ккал/г) уходят в углеводы
      p = cap
    }
  }
  return { p, f, c, fib: FIBER_NORM }
}

// БЖУ порции: bju100 = {p, f, c} на 100 г → на заданный вес.
// Клетчатка/сахар (fib/sug) и витамины/минералы (fe/ca/k/mg/vitc/vita),
// если есть в продукте, пересчитываются вместе с ними
export function bjuForPortion(bju100, grams) {
  const k = grams / 100
  return {
    p: round1((bju100?.p || 0) * k),
    f: round1((bju100?.f || 0) * k),
    c: round1((bju100?.c || 0) * k),
    fib: round1((bju100?.fib || 0) * k),
    sug: round1((bju100?.sug || 0) * k),
    fe: round1((bju100?.fe || 0) * k),
    ca: round1((bju100?.ca || 0) * k),
    k: round1((bju100?.k || 0) * k),
    mg: round1((bju100?.mg || 0) * k),
    vitc: round1((bju100?.vitc || 0) * k),
    vita: round1((bju100?.vita || 0) * k),
  }
}

// Сумма БЖУ по списку записей дневника (клетчатка/сахар — для сводки дня;
// лишние ключи существующим вызовам не мешают)
export function bjuSum(entries) {
  return entries.reduce(
    (acc, e) => ({
      p: acc.p + (e.p || 0),
      f: acc.f + (e.f || 0),
      c: acc.c + (e.c || 0),
      fib: acc.fib + (e.fib || 0),
      sug: acc.sug + (e.sug || 0),
    }),
    { p: 0, f: 0, c: 0, fib: 0, sug: 0 }
  )
}

// Компактная строка «Б 12 · Ж 5 · У 34»
export function bjuLine(b) {
  return `Б ${Math.round(b.p)} · Ж ${Math.round(b.f)} · У ${Math.round(b.c)}`
}

// Статус нутриента к норме — сколько не хватает или перебор (запрос
// Кати 03.12: «в нутриентах сколько не хватает или перебор, тап на
// блок»). Одна функция для строки в плитке «Нутриентов» и окна
// «Нутриент · подробнее». ±5% от нормы — «в норме»; недобор — warn
// (янтарный), перебор — bad (красный). goal <= 0 — статуса нет
export function nutrientStatus(amount, goal) {
  if (!(goal > 0)) return null
  const left = goal - amount
  const pct = Math.round((amount / goal) * 100)
  if (pct >= 95 && pct <= 105) {
    return { tone: 'good', title: 'В норме', sub: `${pct}% от нормы` }
  }
  if (left > 0) {
    return { tone: 'warn', title: `Не хватает ${Math.round(left)} г`, sub: `${pct}% от нормы` }
  }
  return { tone: 'bad', title: `Перебор +${Math.round(-left)} г`, sub: `${pct}% от нормы` }
}
