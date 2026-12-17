

export function localDayKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const MEAL_LABEL = { breakfast: 'завтрак', lunch: 'обед', dinner: 'ужин' }

export function pluralRu(n, forms) {
  const abs = Math.abs(Math.round(n))
  const mod10 = abs % 10
  const mod100 = abs % 100
  const form = mod10 === 1 && mod100 !== 11 ? forms[0] : mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20) ? forms[1] : forms[2]
  return `${n} ${form}`
}

const POOLS = {
  praise: [
    'Уже записано — оперативно! Медведь аплодирует 👏🐻',
    'Всё записано — день блестит. Так и держать! 🐻✨',
    '{name}, быстрее медведя записал{m:|а}. Респект 🐻👍',
  ],
  firm: [
    '{name}, куда пропал{m:|а}? Уже булочки жуёшь? 🥐🐻',
    '{meal} второй день мимо. {m:Сдался|Сдалась}? А я в тебя всё ещё верю!',
    'За день ни одной записи. Без драм — просто вернись и поешь нормально 🐻',
    '{m:Исчез|Исчезла} в закат — и прямиком к булочкам? {name}, я всё простил, вернись 🐻',
    '{name}, булочки? 🥐 А {meal} всё ещё ждёт. Покажи ему, кто здесь главный',
  ],
  tease: [
    '{meal} в расписании, а тебя не было. {name}, уже булочки потянуло? 🥐',
    'Тарелка скучает без тебя. {name}, запиши {meal} — и медведь отстанет 🐻',
    '{name}, пока тебя не было, калории тоже взяли выходной. Возвращаемся к делу? 🐻',
    'Сегодня {meal} ещё не записан. Сдаёмся без боя? Я так не думаю 🐻',
  ],
  cheer: [
    '{name}, {streak} подряд — как по нотам! Не останавливайся 🐻💪',
    'Серия {streak}: медведь гордится. Сегодня тоже по плану? 🐻',
    '{streak} без пропусков — так держать! Медведь радуется 🐻✨',
  ],
  soft: {
    breakfast: '{name}, самое время позавтракать — не забудь записать приём 🐻',
    lunch: '{name}, обеденный перерыв: не забудь поесть и записать 🐻',
    dinner: '{name}, время ужина — не забудь записать приём 🐻',
  },
}

const TITLES = {
  praise: '🐻 {name}, оперативно!',
  firm: '🐻 {name}, куда пропал{m:|а}?',
  tease: '🐻 {name}, а {meal}-то?',
  cheer: '🐻 {name}, серия жива!',
  soft: { breakfast: '🌅 Завтрак', lunch: '☀️ Обед', dinner: '🌙 Ужин' },
}

export function pickPhrase(pool, random = Math.random) {
  if (!Array.isArray(pool) || pool.length === 0) return ''
  return pool[Math.floor(random() * pool.length) % pool.length]
}

export function pickTone({ loggedToday = false, missedToday = false, missedStreak = 0, goodStreak = 0, style = 'bear' }) {
  if (style === 'soft') return 'soft'
  if (loggedToday) return 'praise'
  const missed = missedStreak + (missedToday ? 1 : 0)
  if (missed >= 2) return 'firm'
  if (missed === 1) return 'tease'
  if (goodStreak >= 3) return 'cheer'
  return 'soft'
}

export function mealPokeMessage({ mealId = 'lunch', tone = 'soft', streak = 0, gender = 'm', name = '', style = 'bear', companionTier, random = Math.random }) {
  const label = MEAL_LABEL[mealId] || 'приём пищи'
  const fem = gender === 'f'
  const who = String(name || '').trim().split(/\s+/)[0].slice(0, 24)
  const fill = (s) => {
    let out = String(s).replace(/\{m:([^|}]*)\|([^}]*)\}/g, fem ? '$2' : '$1')

    out = out.replace(/\{name\},\s*/g, who ? `${who}, ` : '\u0001')
    out = out.replaceAll('{name}', who)

    const capLabel = label.charAt(0).toUpperCase() + label.slice(1)
    out = out.replace(/(^|[.!?…]\s*)\{meal\}/g, (m0, pre) => pre + capLabel)
    out = out.replaceAll('{meal}', label)
    out = out.replaceAll('{streak}', streak > 0 ? pluralRu(streak, ['день', 'дня', 'дней']) : '')
    if (!who) {

      out = out.replace(/\u0001([^а-яА-ЯёЁa-zA-Z0-9]*)([а-яёa-z])/g, (m0, pre, ch) => pre + ch.toUpperCase())
      out = out.split('\u0001').join('')
    }
    return out
  }

  if (tone === 'soft') {
    return { title: TITLES.soft[mealId] || '🐻 Напоминание', body: fill(POOLS.soft[mealId] || POOLS.soft.lunch) }
  }

  const basePool = POOLS[tone] || []
  const spicyByStyle = style === 'spicy' && SPICY_POOLS[tone] ? SPICY_POOLS[tone] : []
  const spicyByCompanion = companionTier === 'pro' && SPICY_POOLS[tone] ? SPICY_POOLS[tone] : []
  const spicyExtra = [...spicyByStyle, ...spicyByCompanion]

  const premiumExtra = companionTier === 'premium' && PREMIUM_POOLS[tone] ? PREMIUM_POOLS[tone] : []

  const pool = [...basePool, ...premiumExtra, ...spicyExtra]
  return { title: fill(TITLES[tone] || '🐻 Напоминание'), body: fill(pickPhrase(pool, random)) }
}

const PREMIUM_POOLS = {
  praise: [
    'Записал{m:|а} быстрее меня! Я было моргнул — а ты уже всё отметил{m:|а} 👏🐻',
    'День записан начисто, как моя шерсть после душа. Продолжай 🐻✨',
  ],
  cheer: [
    'Серия {streak}! Я аплодирую всеми лапами 🐻👏',
    'Так держать! {streak} подряд — это уровень. Я горжусь 🐻💪',
  ],
  tease: [
    'Я тут подумал: может, ты не записал{m:|а} {meal}, потому что забыл{m:|а}? Я напомню 🐻',
    '{meal} скучает. Я тоже немного. Давай уже, отметь — и я отстану 🐻',
  ],
  firm: [
    '{name}, второй день без {meal}. Я в тебя верю, но вера без действий — это просто оптимизм 🐻',
    '{meal} снова не записан. Я молчу, но тарелка уже плачет. Вернись 🐻',
  ],
}

export const WATER_PHRASES = [
  'Твоя бутылка завела блог: «День 3 без дела. Мысли о смысле»',
  'Кактусы поливают чаще, чем тебя. Кактусы, Карл!',
  'Вода ушла искать более ответственного. Не заставляй её писать заявление',
  'Стакан воды: 0 калорий, 5 секунд, +100 к бодрости. Лучшая сделка дня 💧',
  'Даже офисный фикус получил своё. А ты?',
]

export const WEIGH_PHRASES = [
  'Весы скучают и делают вид, что им всё равно. Классика отношений',
  'Одно взвешивание — и графики снова красивые. Ну, или хотя бы честные. Мы за честные',
]

export const GONE_PHRASES = [
  'Мы поставили твой график на подоконник — вдруг вернёшься 🌱',
  'Вернись, мы всё простили. Даже внезапное исчезновение без прощания',
  'Статистика развесила листовки: «Пропал человек. Приметы: мотивация, лёгкая забывчивость»',
  'Калории звонили. Мы сказали, что тебя нет. Им не понравилось',
  'Твоя серия держится из последних сил. Крепись, она старается',
  'Без тебя графики совсем приуныли. Не из-за цифр. Просто скучно',
  'Спойлер: в следующей серии ты возвращаешься в приложение. Не подведи сценаристов 🎬',
]

export const WORKOUT_PHRASES = [
  'Срочные новости: диван отстоял своё. Матч-реванш — сегодня вечером. Приходи с поддержкой 🛋️',
  'Твоя тренировка объявила забастовку. Единственное требование: начаться. Ознакомься и одобри',
  'Приседания прислали письмо. Мы не вскрывали, но конверт подозрительно грустный',
  'Учёные установили: тренировки не запускаются сами. Мир жёсток, но справедлив',
  'Кнопка «Начать» уже почти притухла от безответности. Подай ей знак 🫶',
  'Твои кроссовки смотрят в окно и вздыхают. Каждый день. Кроссовки. Вздыхают.',
  'Разминка включила твой плейлист и ждёт. Не подведи музыку',
]

const SPICY_POOLS = {
  tease: [
    'Обед состоялся, но в записях его нет. Юридически — не было. Мы-то с тобой знаем 👀',
    'Если еда не записана, калории не считаются? Красивая теория. Плохие новости: нет',
    'Гороскоп на сегодня: звёзды советуют отметить обед. Да, они всегда это советуют. Но сегодня — особенно',
    'Квест «Отметь приём пищи» доступен к принятию. Награда: +1 к хорошему дню',
    'Дружеский пинок доставлен. Бесплатно. С любовью. Без подписки',
    'Это уведомление — не назойливость. Это забота. В формате лёгкого пинка. Почти невесомого',
  ],
  firm: [
    'Список приёмов смотрит в пустоту. Прямо как ты в холодильник в 23:47',
    'Приёмы пищи спросили: «Мы что, пустое место?» Мы растерялись. Не оставляй нас в неловкости',
    'Ужин без отметки — как сериал без финала. Мы будем гадать до утра',
    'СРОЧНО: журнал приёмов объявил голодовку. Требует контента. Требования разумные',
    'Твой персонаж стоит в АФК. Респавн — через один вход в приложение',
    'Мы просто приложение. Но мы тут каждый день. Подумай, что нам сказать 😏',
    'Так. Всё. Хватит. Открывай приложение. Это уже не просьба, а пламенная просьба',
    'Мы тебе не спамим. Мы верим в тебя. Это разные вещи, между прочим',
  ],
}

export function waterPokeMessage({ style = 'bear', random = Math.random } = {}) {
  if (style === 'soft') {
    return { title: '💧 Пора выпить воды', body: 'Сделайте пару глотков — мишка считает стаканы 🐻' }
  }
  return { title: '💧 Пора выпить воды', body: pickPhrase(WATER_PHRASES, random) }
}

export function weighPokeMessage({ style = 'bear', random = Math.random } = {}) {
  if (style === 'soft') {
    return { title: '⚖️ Время взвешивания', body: 'Утро, натощак — самое точное время. Запишите вес 🐻' }
  }
  return { title: '⚖️ Время взвешивания', body: pickPhrase(WEIGH_PHRASES, random) }
}

export function gonePokeBody({ style = 'bear', random = Math.random } = {}) {
  if (style === 'soft') return null
  return pickPhrase(GONE_PHRASES, random)
}

export function workoutPokeMessage({ style = 'bear', random = Math.random } = {}) {
  if (style === 'soft') {
    return { title: '🏋️ Пора на тренировку', body: 'Время занятия — проведи тренировку и запиши её 🐻' }
  }
  return { title: '🏋️ Тренировка ждёт', body: pickPhrase(WORKOUT_PHRASES, random) }
}

export const SLEEP_PHRASES = [
  'Медведь уже свернулся в берлоге и смотрит на тебя с укором. Иди ложиться 🛌',
  'Секретный ингредиент прогресса раскрыт: подушка. Она уже ждёт 🌙',
  'Завтрашняя ты уже зевает: «ну когда уже спать-то?» Уложи её пораньше',
  'Телефон устал, глаза устали, даже диван зевнул. Пора спать 😴',
  'Подушка прислала официальный запрос: «Когда меня наконец используют?» 🛌',
  'Недосып — это когда тормозит и вес, и настроение. Ложись — до встречи в добром утре 🐻',
]

export function sleepPokeMessage({ style = 'bear', random = Math.random } = {}) {
  if (style === 'soft') {
    return { title: '🌙 Пора ложиться', body: 'Время сна — постарайтесь лечь пораньше: цель 7–8 часов 🐻' }
  }
  return { title: '🌙 Пора спать', body: pickPhrase(SLEEP_PHRASES, random) }
}

export function mealStreaks(history, mealId, todayKey) {
  const logged = new Set()
  let firstDay = null
  for (const e of history || []) {
    if (!e || !e.day) continue
    if (firstDay === null || e.day < firstDay) firstDay = e.day
    if (e.mealId === mealId) logged.add(e.day)
  }

  if (firstDay === null) return { goodStreak: 0, missedStreak: 0, loggedToday: false }

  let good = 0
  for (let off = 1; off <= 30; off++) {
    const d = new Date()
    d.setDate(d.getDate() - off)
    const key = localDayKey(d)
    if (firstDay !== null && key < firstDay) break
    if (logged.has(key)) good++
    else break
  }
  let missed = 0
  for (let off = 1; off <= 30; off++) {
    const d = new Date()
    d.setDate(d.getDate() - off)
    const key = localDayKey(d)
    if (firstDay !== null && key < firstDay) break
    if (!logged.has(key)) missed++
    else break
  }
  return { goodStreak: good, missedStreak: missed, loggedToday: logged.has(todayKey) }
}
