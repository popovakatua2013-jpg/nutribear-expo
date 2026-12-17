

import Constants from 'expo-constants'
import { AI_CONFIG } from './ai-config'
import { useCompanionStore, companionSystemPrompt } from '@/store/useCompanionStore'

export function getChatApiUrl() {

  const proxy = (AI_CONFIG.proxyUrl || '').replace(/\/+$/, '')
  if (proxy) return `${proxy}/chat`

  const hostUri = Constants.expoConfig?.hostUri
  if (!hostUri || typeof hostUri !== 'string') return null
  const host = hostUri.split(':')[0]
  if (!host) return null
  return `http://${host}:3000/api/chat`
}

function normalizeReply(s) {
  return String(s).replace(/\r\n/g, '\n').replace(/\\n/g, '\n').trim()
}

function currentCompanionSystemPrompt() {
  try {
    const companionId = useCompanionStore.getState().companionId
    return companionSystemPrompt(companionId)
  } catch {
    return null
  }
}

export function buildCompanionSystem(ctx) {
  let companionId = 'kedr'
  try {
    companionId = useCompanionStore.getState().companionId || 'kedr'
  } catch {

  }
  const base = companionSystemPrompt(companionId) || companionSystemPrompt('kedr')

  if (!ctx || typeof ctx !== 'object') return base

  const lines = [base]

  if (typeof ctx.name === 'string' && ctx.name.trim()) {
    const firstName = ctx.name.trim().split(/\s+/)[0]
    if (firstName) lines.push(`Имя пользователя: ${firstName}.`)
  }

  if (ctx.sex === 'male' || ctx.sex === 'm') {
    lines.push('Пол: мужчина.')
  } else if (ctx.sex === 'female' || ctx.sex === 'f') {
    lines.push('Пол: женщина.')
  }

  if (Number.isFinite(ctx.eaten) && Number.isFinite(ctx.goal) && ctx.goal > 0) {
    lines.push(`Сегодня съедено ${ctx.eaten} из ${ctx.goal} ккал.`)
  }

  if (Number.isFinite(ctx.waterMl) && Number.isFinite(ctx.waterGoal) && ctx.waterGoal > 0) {
    lines.push(`Вода: ${ctx.waterMl} из ${ctx.waterGoal} мл.`)
  }

  if (Number.isFinite(ctx.steps) && Number.isFinite(ctx.stepsGoal) && ctx.stepsGoal > 0) {
    lines.push(`Шаги: ${ctx.steps} из ${ctx.stepsGoal}.`)
  }

  const b = ctx.bju || null
  const n = ctx.norms || null
  if (b && n) {
    const doneList = []
    if (Number.isFinite(n.p) && n.p > 0) {
      lines.push(`Белки: ${b.p || 0} из ${n.p} г.`)
      if ((b.p || 0) >= n.p) doneList.push('белки')
    }
    if (Number.isFinite(n.f) && n.f > 0) {
      lines.push(`Жиры: ${b.f || 0} из ${n.f} г.`)
      if ((b.f || 0) >= n.f) doneList.push('жиры')
    }
    if (Number.isFinite(n.c) && n.c > 0) {
      lines.push(`Углеводы: ${b.c || 0} из ${n.c} г.`)
      if ((b.c || 0) >= n.c) doneList.push('углеводы')
    }
    if (Number.isFinite(n.fib) && n.fib > 0) {
      lines.push(`Клетчатка: ${b.fib || 0} из ${n.fib} г.`)
      if ((b.fib || 0) >= n.fib) doneList.push('клетчатка')
    }
    if (
      Number.isFinite(ctx.eaten) &&
      Number.isFinite(ctx.goal) &&
      ctx.goal > 0 &&
      ctx.eaten >= ctx.goal
    ) {
      doneList.push('калории')
    }
    lines.push(
      'ПРАВИЛО ПО НУТРИЕНТАМ: советы и продукты подбирай по тому, что уже съедено за день. ' +
      (doneList.length
        ? `Сегодня нормы уже выполнены по: ${doneList.join(', ')} — по ним ничего жирного/богатого не предлагай. `
        : '') +
      'Выполнены жиры — никакого масла, орехов, авокадо, жирной молочки, жирного мяса и жареного; ' +
      'выполнены углеводы — без каш, хлеба, макарон, фруктов и сладкого; ' +
      'выполнены белки — без крупных порций мяса, рыбы, творога, яиц и бобовых. ' +
      'Предлагай только то, чего реально не хватает, лёгкие варианты (овощи, зелень, чай, вода) ' +
      'или скажи прямо, что дневные нормы закрыты.'
    )
  }

  if (ctx.weightKg > 0 && ctx.heightCm > 0) {
    lines.push(`Вес ${ctx.weightKg} кг, рост ${ctx.heightCm} см.`)
    if (Number.isFinite(ctx.bmi) && ctx.bmi > 0) {
      lines.push(`ИМТ ${ctx.bmi}.`)
    }
  }

  const result = lines.join(' ')

  return result.length > 2000 ? result.slice(0, 2000) : result
}

export async function askNutritionist(messages, timeoutMs = 25000, systemOverride = null) {
  const url = getChatApiUrl()
  if (!url) throw new Error('no-server')

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const headers = { 'Content-Type': 'application/json' }

    if (AI_CONFIG.proxySecret) headers['X-NB-Secret'] = AI_CONFIG.proxySecret

    const system = systemOverride ?? currentCompanionSystemPrompt()
    const body = system ? { messages, system } : { messages }
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: ctrl.signal,
    })

    if (!res.ok) {
      let msg = `Помощник недоступен (${res.status})`
      try {
        const j = await res.json()
        if (j && j.error) msg = String(j.error)
      } catch {}
      throw new Error(msg)
    }
    let data = null
    try {
      data = await res.json()
    } catch {
      throw new Error('Помощник недоступен — ответ сервера не распознан')
    }
    if (data && data.reply) return normalizeReply(data.reply)
    throw new Error((data && data.error) || 'empty')
  } finally {
    clearTimeout(timer)
  }
}

export function offlineReply(text, ctx) {
  const q = (text || '').toLowerCase()
  const has = (...words) => words.some((w) => q.includes(w))

  if (has('привет', 'здравств', 'добрый', 'хай')) {
    return 'Привет! 🐻 Я помощник NutriBear. Могу рассказать, сколько калорий вы съели, как дела с водой и шагами, помочь с весом и ИМТ. Спросите!'
  }

  if (has('съел', 'съела', 'калор', 'ккал', 'остал', 'дневник', 'еда')) {
    const left = ctx.goal - ctx.eaten
    const done = Math.min(100, Math.round((ctx.eaten / Math.max(1, ctx.goal)) * 100))
    return `Сегодня вы съели ${ctx.eaten} из ${ctx.goal} ккал (${done}% нормы). ` +
      (left > 0
        ? `Осталось ${left} ккал — это примерно ${Math.max(1, Math.round(left / 550))} полноценных приёма пищи. 🍽`
        : 'Норма на сегодня уже выбрана — если голодно, лучше лёгкий перекус: овощи, кефир или яйцо.')
  }

  if (has('вода', 'пить', 'пью', 'пьё', 'жажд')) {
    const pct = Math.min(100, Math.round((ctx.waterMl / Math.max(1, ctx.waterGoal)) * 100))
    const left = Math.max(0, ctx.waterGoal - ctx.waterMl)
    return `Вода: ${ctx.waterMl} из ${ctx.waterGoal} мл (${pct}%). ` +
      (left > 0
        ? `Осталось примерно ${Math.ceil(left / 250)} стаканов. Держите бутылку на виду — так пьётся само. 💧`
        : 'Норма выполнена — отличная работа! 💧')
  }

  if (has('шаг', 'ходьб', 'прогул', 'актив')) {
    const pct = Math.min(100, Math.round((ctx.steps / Math.max(1, ctx.stepsGoal)) * 100))
    return `Шаги: ${ctx.steps} из ${ctx.stepsGoal} (${pct}%). ` +
      (pct >= 100
        ? 'Цель дня закрыта — можно и отдохнуть! 🎉'
        : `До цели ${ctx.stepsGoal - ctx.steps} шагов — это минут 15–20 спокойной прогулки. 🚶`)
  }

  if (has('похуд', 'худе', 'снизить вес', 'сброс', 'скинуть')) {
    return 'Главное — небольшой, но стабильный дефицит калорий и больше движения в быту. ' +
      `Ваш ориентир на сегодня — ${ctx.goal} ккал. Не падайте ниже 1200 ккал и худейте не быстрее 0,5–1 кг в неделю. 🐻`
  }

  if (has('набрать', 'набор', 'потолстет')) {
    return 'Для набора веса нужен небольшой профицит и достаточно белка в каждом приёме пищи. ' +
      `Ваш ориентир на сегодня — ${ctx.goal} ккал. ` +
      'Силовые тренировки помогут расти в мышцах, а не в жире. 🐻'
  }

  if (has('поддержать', 'поддержива', 'удержать', 'удержива')) {
    return 'Поддерживать вес — это про стабильные привычки: та же норма калорий, вода и движение каждый день. ' +
      `Ваш ориентир — ${ctx.goal} ккал. Удерживать форму — уже победа. ⚖️`
  }

  if (has('вес', 'имт', 'взвес', 'фигур')) {
    if (!ctx.bmi) return 'Запишите свой вес и рост в разделе «Тело» — и я подскажу, как дела.'
    const cat =
      ctx.bmi < 18.5 ? 'ниже нормы' :
      ctx.bmi < 25 ? 'в норме' :
      ctx.bmi < 30 ? 'избыточный вес' : 'ожирение'
    return `Ваш ИМТ — ${ctx.bmi} (${cat}) при весе ${ctx.weightKg} кг и росте ${ctx.heightCm} см. ` +
      (ctx.bmi < 18.5
        ? 'Вес ниже нормы — аккуратный профицит 300–500 ккал и силовые дадут набор без вреда. 💪'
        : ctx.bmi < 25
          ? 'Держать такой режим — уже победа. 👏'
          : 'Мягкий дефицит 300–500 ккал и ежедневные прогулки дают устойчивый результат без стресса.')
  }

  if (has('белок', 'бжу', 'протеин', 'мышц')) {
    return 'Белок — база любой цели: на дефиците бережёт мышцы и даёт сытость, на наборе — строительный материал. ' +
      'Ориентир — 1,2–2 г на кг веса: творог, яйца, рыба, курица, бобовые. Раскладывайте белок по всем приёмам пищи.'
  }

  if (has('спасиб', 'благодар')) {
    return 'Всегда рад помочь! 🐻💚 Маленькие шаги каждый день — и результат придёт.'
  }

  if (has('что делать', 'совет', 'как начать', 'помоги')) {
    return 'Три простых шага: 1) держите норму калорий по питанию, 2) закрывайте норму воды, 3) проходите 7–10 тысяч шагов. ' +
      'Начните с чего-то одного сегодня — остальное подтянется.'
  }

  return 'Я офлайн-помощник и подскажу по вашим данным: калории, вода, шаги, вес и ИМТ. ' +
    'А полный ИИ-нутрициолог включится, как только появится сеть. Спросите, например: «Сколько калорий я съел?»'
}
