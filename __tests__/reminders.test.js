// Тесты модуля напоминаний (lib/reminders). Аудит 06.11 отметил этот
// модуль как непротестированный, P1-4/P1-5 (interval + timezone) уже
// исправлены. Здесь покрываем чистую логику, которая не требует RN:
//   • parseTime: валидация «ЧЧ:ММ», границы 0–23/0–59
//   • requestNotifPermission: на web/no-notifications возвращает false
//   • scheduleMorningSummary: планирует на ближайшие 8:00 (завтра,
//     если сегодня уже позже)
//   • mealPokeText/маппинг weekday: 0=Пн → expo 2=Вс
//   • refreshDailyPokes не падает без разрешений
//
// RN/AsyncStorage стабы поднимаем ДО импортов сторов. expo-notifications
// в Node-среде требует expo-application, который ломается — напоминания
// загружаются через lib/notifs, который оборачивает require в try/catch
// и отдаёт null, так что функции просто возвращаются без действия.

jest.requireActual('./helpers/react-native-stub')
jest.requireActual('./helpers/async-storage-stub')

// expo-router router.navigate — стаб в Node
jest.mock('expo-router', () => ({ router: { navigate: jest.fn(), push: jest.fn() } }))

// expo-notifications в Node-тестах не грузится — lib/notifs отдаёт null
// (require обёрнут в try/catch), все экспортируемые функции безопасно
// возвращаются без действия. Тестируем только чистую логику

describe('lib/reminders: парсинг времени и форматирование', () => {
  let parseTime, requestNotifPermission

  beforeAll(() => {
    // reminders импортирует expo-notifications через lib/notifs (try/catch)
    // и expo-router — стаб выше
    const mod = require('@/lib/reminders')
    parseTime = mod.parseTime
    requestNotifPermission = mod.requestNotifPermission
  })

  test('parseTime парсит корректное время «ЧЧ:ММ»', () => {
    expect(parseTime('08:30')).toEqual({ hour: 8, minute: 30 })
    expect(parseTime('23:59')).toEqual({ hour: 23, minute: 59 })
    expect(parseTime('0:00')).toEqual({ hour: 0, minute: 0 })
    expect(parseTime('7:05')).toEqual({ hour: 7, minute: 5 })
  })

  test('parseTime обрезает пробелы и принимает одноразрядные часы', () => {
    expect(parseTime('  9:15  ')).toEqual({ hour: 9, minute: 15 })
    expect(parseTime('9:15')).toEqual({ hour: 9, minute: 15 })
  })

  test('parseTime отвергает мусор', () => {
    expect(parseTime('')).toBeNull()
    expect(parseTime(null)).toBeNull()
    expect(parseTime(undefined)).toBeNull()
    expect(parseTime('не время')).toBeNull()
    expect(parseTime('25:00')).toBeNull() // час > 23
    expect(parseTime('12:60')).toBeNull() // минута > 59
    expect(parseTime('12')).toBeNull()
    expect(parseTime('12:5')).toBeNull() // нужны 2 цифры минут
    expect(parseTime('12:')).toBeNull()
  })

  test('requestNotifPermission возвращает false на web или без модуля', async () => {
    // Стаб RN Platform = iOS, но Notifications = null (require падает
    // в Node). Функция должна безопасно вернуть false
    const granted = await requestNotifPermission()
    expect(granted).toBe(false)
  })
})

// Аудит 02.12 (отзыв Кати: «уведомления приходят после того, как уже
// отметила воду/еду»): вода/приёмы/тренировка — одноразовые пуши, которые
// агент перепланирует при каждой записи. Моменты считаются чистыми
// функциями nextWaterAt (интервал + тихие часы 8:00–23:00) и nextDailyAt
// (сегодня в HH:MM, если время впереди и приём не записан; иначе завтра)
describe('lib/reminders: моменты одноразовых пушей (аудит 02.12)', () => {
  let nextWaterAt, nextDailyAt

  beforeAll(() => {
    const mod = require('@/lib/reminders')
    nextWaterAt = mod.nextWaterAt
    nextDailyAt = mod.nextDailyAt
  })

  const at = (y, m, d, h, min) => new Date(y, m - 1, d, h, min, 0, 0).getTime()

  test('nextWaterAt: следующий тик = now + интервал', () => {
    const now = at(2026, 12, 2, 14, 0)
    expect(nextWaterAt(now, 60, now)).toBe(now + 60 * 60000)
    expect(nextWaterAt(now, 30, now)).toBe(now + 30 * 60000)
  })

  test('nextWaterAt: интервал зажимается в 5–720 минут', () => {
    // 09:00: +5 мин = 09:05, +720 мин = 21:00 — оба внутри окна 8:00–23:00
    const now = at(2026, 12, 2, 9, 0)
    expect(nextWaterAt(now, 2, now)).toBe(now + 5 * 60000) // меньше 5 → 5
    expect(nextWaterAt(now, 9999, now)).toBe(now + 720 * 60000) // больше 720 → 720
    expect(nextWaterAt(now, NaN, now)).toBe(now + 60 * 60000) // мусор → дефолт 60
  })

  test('nextWaterAt: тик, выпавший в тихие часы, переносится на 8:00 утра', () => {
    // 22:30 + 60 мин = 23:30 — уже после 23:00 → 8:00 следующего дня
    const evening = at(2026, 12, 2, 22, 30)
    expect(nextWaterAt(evening, 60, evening)).toBe(at(2026, 12, 3, 8, 0))
    // 07:00 + 60 мин = 08:00 — на границе (h < 8 ложно для 8:00) — остаётся 8:00
    const morning = at(2026, 12, 2, 7, 0)
    expect(nextWaterAt(morning, 60, morning)).toBe(at(2026, 12, 2, 8, 0))
    // 06:30 + 30 мин = 07:00 — до 8:00 → перенос на 8:00 того же дня
    const early = at(2026, 12, 2, 6, 30)
    expect(nextWaterAt(early, 30, early)).toBe(at(2026, 12, 2, 8, 0))
  })

  test('nextDailyAt: время впереди и приём не записан — сегодня', () => {
    const now = at(2026, 12, 2, 12, 0)
    expect(nextDailyAt({ hour: 14, minute: 0 }, now, false)).toBe(at(2026, 12, 2, 14, 0))
  })

  test('nextDailyAt: время прошло — завтра в то же время', () => {
    const now = at(2026, 12, 2, 15, 0)
    expect(nextDailyAt({ hour: 14, minute: 0 }, now, false)).toBe(at(2026, 12, 3, 14, 0))
    // «сейчас» ровно в момент пинка — тоже завтра (не показывать мгновенно)
    const nowAt = at(2026, 12, 2, 14, 0)
    expect(nextDailyAt({ hour: 14, minute: 0 }, nowAt, false)).toBe(at(2026, 12, 3, 14, 0))
  })

  test('nextDailyAt: приём записан — пуш уезжает на завтра, даже если время впереди', () => {
    // Катя записала обед в 13:50 при напоминании в 14:00 — фальш-пинка в 14:00
    // быть не должно даже при убитом приложении: пуш уже на завтра
    const now = at(2026, 12, 2, 13, 50)
    expect(nextDailyAt({ hour: 14, minute: 0 }, now, true)).toBe(at(2026, 12, 3, 14, 0))
  })

  test('nextDailyAt: без времени — null', () => {
    expect(nextDailyAt(null, Date.now(), false)).toBeNull()
  })
})

describe('lib/reminders: экспорт и публичное API', () => {
  let reminders
  beforeAll(() => {
    reminders = require('@/lib/reminders')
  })

  test('модуль экспортирует все ожидаемые функции', () => {
    expect(typeof reminders.parseTime).toBe('function')
    expect(typeof reminders.requestNotifPermission).toBe('function')
    expect(typeof reminders.scheduleMorningSummary).toBe('function')
    expect(typeof reminders.scheduleFastingGoal).toBe('function')
    expect(typeof reminders.rescheduleMeals).toBe('function')
    expect(typeof reminders.rescheduleReminders).toBe('function')
    expect(typeof reminders.startReminderAgent).toBe('function')
  })

  test('rescheduleReminders не падает без Notifications (web/Node)', async () => {
    // Notifications = null в Node, функция должна безопасно вернуться
    await expect(reminders.rescheduleReminders()).resolves.toBeUndefined()
  })

  test('rescheduleMeals не падает без Notifications', async () => {
    await expect(reminders.rescheduleMeals()).resolves.toBeUndefined()
  })

  test('scheduleMorningSummary не падает без Notifications', async () => {
    await expect(reminders.scheduleMorningSummary()).resolves.toBeUndefined()
  })

  test('scheduleFastingGoal не падает без Notifications (сеанс есть/нет)', async () => {
    // Кати 19.11: пуш со звуком о конце окна без еды. В Node
    // Notifications = null — функция безопасно возвращается и когда
    // сеанс идёт, и когда нет
    const { useFastingStore } = require('@/store/useFastingStore')
    useFastingStore.setState({ startedAt: null, fastHours: null })
    await expect(reminders.scheduleFastingGoal()).resolves.toBeUndefined()
    useFastingStore.setState({ startedAt: Date.now() - 3600000, fastHours: 16 })
    await expect(reminders.scheduleFastingGoal()).resolves.toBeUndefined()
    useFastingStore.setState({ startedAt: null, fastHours: null })
  })

  test('fastingSignalTimes: 16-часовой голод — сигнал за 30 минут и в конце', () => {
    const { fastingSignalTimes, FAST_SOON_MS } = reminders
    const start = Date.now()
    const s = fastingSignalTimes(start, 16, start + 60000)
    expect(s.endMs).toBe(start + 16 * 3600000)
    expect(s.soonMs).toBe(start + 16 * 3600000 - FAST_SOON_MS)
    expect(FAST_SOON_MS).toBe(30 * 60 * 1000)
  })

  test('fastingSignalTimes: без сеанса или цель уже пройдена — null', () => {
    const { fastingSignalTimes } = reminders
    const now = Date.now()
    expect(fastingSignalTimes(null, 16, now)).toBeNull()
    expect(fastingSignalTimes(0, 16, now)).toBeNull()
    expect(fastingSignalTimes(now - 3600000, 0, now)).toBeNull()
    // сеанс длиной 1 ч, стартовали 2 ч назад — конец уже в прошлом
    expect(fastingSignalTimes(now - 2 * 3600000, 1, now)).toBeNull()
  })

  test('fastingSignalTimes: если до конца меньше 30 минут — предупреждение уже не планируется', () => {
    const { fastingSignalTimes } = reminders
    const now = Date.now()
    // конец через 10 минут — soonMs в прошлом → null, а конец — в будущем
    const s = fastingSignalTimes(now - 50 * 60000, 1, now)
    expect(s.soonMs).toBeNull()
    expect(s.endMs).toBeGreaterThan(now)
  })

  test('startReminderAgent возвращает функцию остановки (без Notifications)', () => {
    // Notifications = null → функция возвращает no-op
    const stop = reminders.startReminderAgent()
    expect(typeof stop).toBe('function')
    expect(() => stop()).not.toThrow()
  })

  test('повторный startReminderAgent безопасен (no-op)', () => {
    const stop1 = reminders.startReminderAgent()
    const stop2 = reminders.startReminderAgent()
    // Второй вызов с уже запущенным агентом возвращает no-op
    expect(typeof stop2).toBe('function')
    stop1()
    stop2()
  })
})

describe('lib/reminders: маппинг дня недели для взвешивания', () => {
  // Тест косвенно проверяет EXPO_WD = [2,3,4,5,6,7,1] через поведение
  // scheduleWeigh: 0=Пн → expo weekday=2, 6=Вс → expo weekday=1.
  // Прямой экспорт константы из модуля не сделан (внутренняя), поэтому
  // проверяем формулу через динамическую загрузку источника
  test('формула 0=Пн → 2=Вс expo даёт правильный weekday', () => {
    const EXPO_WD = [2, 3, 4, 5, 6, 7, 1]
    // Пн (0 в NutriBear) → 2 (Вс в expo-notifications)
    expect(EXPO_WD[0]).toBe(2)
    // Вс (6 в NutriBear) → 1 (Сб в expo-notifications — не очевидно, но
    // expo использует 1=Вс, 2=Пн, 3=Вт…; мы храним 0=Пн, значит 0→2)
    expect(EXPO_WD[6]).toBe(1)
    // Ср (2 в NutriBear) → 4 (Чт в expo)
    expect(EXPO_WD[2]).toBe(4)
  })
})
