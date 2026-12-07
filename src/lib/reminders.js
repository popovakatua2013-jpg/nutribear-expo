// Реальные напоминания через локальные уведомления (expo-notifications):
// 1) вода — одноразовый тик через интервал, 2) приёмы пищи — одноразовые
// пушки на ближайшее время, 3) взвешивание — раз в неделю, 4) тренировка
// и сон — ежедневно. Аудит 02.12 (отзыв Кати: «отмечаю воду и питание —
// уведомления приходят после и просят снова поесть/попить! Тоесть не
// видит что я уже внесла в дневник»): повторяющиеся триггеры ОС не видят
// дневник, пока приложение убито из памяти — обработчик в момент
// срабатывания просто не запускается. Поэтому вода/приёмы/тренировка —
// ОДНОРАЗОВЫЕ пуши, которые агент снимает с очереди ОС при каждой записи
// в дневник: отметила воду — тик снят (норма выпита — тишина до конца
// дня), записала обед — его пуш уезжает на завтра. Системная очередь без
// знания дневника больше не создаёт фальш-пинков.
//
// Тап по уведомлению открывает нужное место приложения: вода — окно
// воды на главной, приём — окно добавления еды, вес — вкладку BMI.
//
// Планировщик (startReminderAgent) запускается один раз из корневого
// макета и следит за настройками стора: любое изменение reminder
// (тумблер, интервал, время приёмов) перепланирует уведомления.

import { AppState, DeviceEventEmitter, Platform } from 'react-native'
import Notifications from '@/lib/notifs'
import { router } from 'expo-router'
import { useActivityStore, selectTotalSteps } from '@/store/useActivityStore'
import { useFoodStore } from '@/store/useFoodStore'
import { useHistoryStore, dayKeyOf } from '@/store/useHistoryStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useProfileStore } from '@/store/useProfileStore'
import { useExerciseStore } from '@/store/useExerciseStore'
import { useCompanionStore } from '@/store/useCompanionStore'
import { useFastingStore } from '@/store/useFastingStore'
import { totalConsumed } from '@/lib/data/diary'
import { formatNum } from '@/lib/format'
import {
  requestOpenWeightModal,
  requestOpenSleepModal,
  requestOpenFasting,
} from '@/lib/navEvents'
import {
  mealPokeMessage,
  mealStreaks,
  pickTone,
  waterPokeMessage,
  weighPokeMessage,
  gonePokeBody,
  workoutPokeMessage,
  sleepPokeMessage,
} from '@/lib/bearPhrases'
import { THEMES, resolveThemeId, DEFAULT_THEME_ID } from '@/lib/themes'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { useProStore } from '@/store/useProStore'

// Тихие часы для воды: напоминаем только с 8:00 до 23:00
const QUIET_FROM = 8
const QUIET_TO = 23

// Во сколько утром приходит «Новый день» с итогами вчерашнего дня
const MORNING_HOUR = 8

// Обработчик на момент срабатывания: показывать уведомление или нет
// (только если библиотека загрузилась — см. lib/notifs.js)
Notifications?.setNotificationHandler({
  handleNotification: async (n) => {
    const kind = n?.request?.content?.data?.kind
    let show = true
    if (kind === 'water') {
      const goals = useGoalsStore.getState().goals
      const goal = Math.max(0, Number(goals?.waterMl) || 0)
      const act = useActivityStore.getState()
      const h = new Date().getHours()
      show =
        goal > 0 &&
        h >= QUIET_FROM &&
        h < QUIET_TO &&
        act.waterMl < goal
      // Цепочка одноразовых тиков: этот пуш сработал — планируем следующий
      // от текущего момента (норма выпита — planWaterLoop сам всё снимет)
      planWaterLoop()
    } else if (kind === 'meal') {
      // Медвежий пинок: приём уже записан — молчим, дёргать не нужно
      const mealId = n?.request?.content?.data?.mealId
      const today = dayKeyOf()
      const hist = useFoodStore.getState().history || []
      show = !hist.some((e) => e && e.day === today && e.mealId === mealId)
      // Одноразовый триггер сработал — следующий пинок приёма на завтра
      chainMealNext(mealId)
    } else if (kind === 'exercise') {
      // Пинок о тренировке: занятие уже записано сегодня — молчим
      const logs = useExerciseStore.getState().logs || {}
      show = !(logs[dayKeyOf()] || []).length
      // Следующий пинок о тренировке — на завтра в то же время
      chainWorkoutNext()
    } else if (kind === 'fast-goal') {
      // Сигнал о конце окна без еды: сеанс уже завершён вручную —
      // молчим (страховка: уведомление отменяется при «Завершить»,
      // но могло сработать чуть раньше обработки)
      show = Boolean(useFastingStore.getState().startedAt)
    }
    return {
      shouldShowBanner: show,
      shouldShowList: show,
      shouldPlaySound: show,
      shouldSetBadge: false,
    }
  },
})

// Спросить разрешение на уведомления (Android 13+ требует явно).
// false — пользователь отказал или платформа не поддерживается.
export async function requestNotifPermission() {
  if (Platform.OS === 'web' || !Notifications) return false
  try {
    const cur = await Notifications.getPermissionsAsync()
    if (cur?.granted) return true
    const req = await Notifications.requestPermissionsAsync()
    return Boolean(req?.granted)
  } catch {
    return false
  }
}

// ── Цвет уведомлений — по активной теме (просьба Кати 30.11: «уведомления
// на лаймовой теме тёмно-синие из темы классика — нужно сделать по темам») ──
// Акцентный цвет пушка (подсветка иконки и названия приложения в шторке)
// раньше был один на всё приложение — #7B6CF6 из config-плагина
// expo-notifications в app.json, то есть всегда «Классика». В SDK 58
// setNotificationColorAsync удалён, но нативный сборщик контента читает
// поле color из payload каждого уведомления (ArgumentsNotification
// ContentBuilder.getColor → Color.parseColor), поэтому цвет активной
// темы подставляется в content при планировании. Агент перепланирует
// уведомления при запуске и смене настроек — после смены темы и
// следующего планирования пушки приходят уже в цветах темы
function activeAccent() {
  try {
    const themeId = useUiPrefsStore.getState().themeId
    const pro = useProStore.getState().pro
    const theme = THEMES[resolveThemeId(themeId, pro) || DEFAULT_THEME_ID]
    return theme?.colors?.accent || '#7B6CF6'
  } catch {
    return '#7B6CF6'
  }
}

// Обёртка планирования: во все уведомления подставляется акцент активной
// темы (экран блокировки/шторка Android подкрашивают им иконку пушка)
function schedulePush(request) {
  if (!Notifications) return Promise.resolve()
  return Notifications.scheduleNotificationAsync({
    ...request,
    content: { ...request.content, color: activeAccent() },
  })
}

// «ЧЧ:ММ» → { hour, minute } или null
export function parseTime(t) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim())
  if (!m) return null
  const hour = Number(m[1])
  const minute = Number(m[2])
  if (hour > 23 || minute > 59) return null
  return { hour, minute }
}

// ── Чистые моменты пушей (покрываются тестами) ──────────────────────────
// Аудит 02.12 (отзыв Кати: «отмечаю воду и питание — а уведомления
// приходят после и просят снова поесть/попить»): повторяющиеся триггеры
// ОС (TIME_INTERVAL/DAILY) не видят дневник, когда приложение убито из
// памяти — обработчик handleNotification просто не запускается. Поэтому
// вода/приёмы/тренировка теперь ОДНОРАЗОВЫЕ пушки, которые агент
// перепланирует при каждой записи в дневник: отметила воду — пуш снят с
// очереди ОС, съела обед — его пуш уезжает на завтра. Фальш-пинков нет
// даже при убитом приложении, потому что непоказанные пуши просто не
// висят в системной очереди в момент записи

// Момент следующего водного пинка: now + интервал; тихие часы 8:00–23:00 —
// выпавший в ночь момент переносится на ближайшие 8:00 утра
export function nextWaterAt(fromMs, everyMin, now = Date.now()) {
  const every = Math.min(720, Math.max(5, Math.round(Number(everyMin) || 60))) * 60000
  let at = Math.max(Number(fromMs) || 0, now) + every
  const d = new Date(at)
  if (d.getHours() >= QUIET_TO || d.getHours() < QUIET_FROM) {
    const m = new Date(at)
    m.setHours(QUIET_FROM, 0, 0, 0)
    if (m.getTime() <= at) m.setDate(m.getDate() + 1)
    at = m.getTime()
  }
  return at
}

// Момент следующего ежедневного пинка (приём пищи, тренировка): сегодня
// в HH:MM, если время ещё впереди и приём не записан; иначе — завтра
export function nextDailyAt(t, now = Date.now(), loggedToday = false) {
  if (!t) return null
  const d = new Date(now)
  d.setHours(t.hour, t.minute, 0, 0)
  if (d.getTime() <= now || loggedToday) d.setDate(d.getDate() + 1)
  return d.getTime()
}

// Вода выпита до нормы (или нормы нет) — напоминаний быть не должно
function waterGoalReached() {
  const goals = useGoalsStore.getState().goals
  const goal = Math.max(0, Number(goals?.waterMl) || 0)
  if (goal <= 0) return true // цель не задана — не дёргаем вообще
  const drank = Number(useActivityStore.getState().waterMl) || 0
  return drank >= goal
}

// Запланировать (перепланировать) водный тик 'water-loop' от текущего
// момента. respectPending — на простом возврате в приложение живой тик
// не отодвигаем (иначе каждое открытие приложения откладывало бы пуш на
// полный интервал — та же причина, по которой раньше refreshDailyPokes
// не трогал INTERVAL-воду), но норма, выпитая в другой сессии, всё равно
// снимает пуш с очереди ОС
async function planWaterLoop({ respectPending = false } = {}) {
  if (Platform.OS === 'web' || !Notifications) return
  const { reminder } = useActivityStore.getState()
  if (!reminder?.enabled || waterGoalReached()) {
    try {
      await Notifications.cancelScheduledNotificationAsync('water-loop')
    } catch {}
    return
  }
  if (respectPending) {
    try {
      const list = await Notifications.getScheduledNotificationsAsync()
      if (list?.some((n) => n?.request?.identifier === 'water-loop')) return
    } catch {}
  }
  try {
    await Notifications.cancelScheduledNotificationAsync('water-loop')
  } catch {}
  const at = nextWaterAt(Date.now(), reminder.everyMin)
  const waterMsg = waterPokeMessage({ style: useCompanionStore.getState().getPokeStyle() })
  try {
    await schedulePush({
      identifier: 'water-loop',
      content: {
        title: waterMsg.title,
        body: waterMsg.body,
        sound: 'default',
        data: { kind: 'water' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(at),
        channelId: 'water',
      },
    })
  } catch (e) {
    console.warn('Напоминание о воде не запланировано:', e)
  }
}

// Debounce водных правок: быстрый набор «+250 мл» не должен спамить
// планировщик
let waterSeq = 0
let waterTimer = null
function queuePlanWater() {
  const my = ++waterSeq
  if (waterTimer) clearTimeout(waterTimer)
  waterTimer = setTimeout(() => {
    waterTimer = null
    if (my === waterSeq) planWaterLoop()
  }, 1000)
}

// ── Диагностика «уведомления не приходят» (отзыв Кати 28.11) ───────────
// Три частые причины, что пушки не доходят:
//  1) нет разрешения POST_NOTIFICATIONS (Android 13+);
//  2) нет права «Будильники и напоминания» SCHEDULE_EXACT_ALARM
//     (Android 12+, по умолчанию ВЫКЛЮЧЕНО на Android 14+) — тогда
//     пушки планируются «неточно» и тонут в дремоте устройства;
//  3) батарейная оптимизация глушит будильники (Huawei/Xiaomi/OPPO).
// Ниже — состояние, запросы и тестовое уведомление для проверки

// Состояние права на точные будильники: 'granted' | 'denied' | 'unknown'
export async function getAlarmPermissionState() {
  if (Platform.OS === 'web' || !Notifications?.getExactAlarmPermissionsAsync) {
    return 'unknown'
  }
  try {
    const st = await Notifications.getExactAlarmPermissionsAsync()
    return st?.granted ? 'granted' : 'denied'
  } catch {
    return 'unknown' // до сборки с правом в манифесте модуль бросает исключение
  }
}

// Запрос точных будильников — ОТКРЫВАЕТ системный экран «Будильники и
// напоминания». Звать только из действий пользователя (диагностика
// напоминаний), не на старте приложения
export async function requestAlarmPermission() {
  if (Platform.OS === 'web' || !Notifications?.requestExactAlarmPermissionsAsync) {
    return false
  }
  try {
    const st = await Notifications.requestExactAlarmPermissionsAsync()
    return Boolean(st?.granted)
  } catch {
    return false
  }
}

// Сводная диагностика для раздела «Напоминания»: поддерживаются ли
// уведомления вообще, выдано ли разрешение, включены ли точные будильники
export async function notifDiagnostics() {
  if (Platform.OS === 'web' || !Notifications) {
    return { supported: false, permission: 'unknown', alarms: 'unknown' }
  }
  let permission = 'unknown'
  try {
    const st = await Notifications.getPermissionsAsync()
    permission = st?.granted ? 'granted' : st?.status === 'denied' ? 'denied' : 'unknown'
  } catch {}
  const alarms = await getAlarmPermissionState()
  return { supported: true, permission, alarms }
}

// Батарейная оптимизация: системный диалог «разрешить работу в фоне»
// (REQUEST_IGNORE_BATTERY_OPTIMIZATIONS). Пакет берём из expo-application,
// с запасным «com.nutribear.app» (android.package из app.json).
// false — модуль не в сборке / система отказалась показать диалог:
// вызывающий код переводит пользователя в настройки приложения
export async function requestIgnoreBatteryOptimizations() {
  if (Platform.OS === 'web') return false
  try {
    const IntentLauncher = require('expo-intent-launcher')
    let pkg = 'com.nutribear.app'
    try {
      pkg = require('expo-application').applicationId || pkg
    } catch {}
    await IntentLauncher.startActivityAsync(
      IntentLauncher.ActivityAction.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
      { data: `package:${pkg}` }
    )
    return true
  } catch {
    return false
  }
}

// Тестовое уведомление через 4 секунды — проверка «приходит ли пуш»,
// не отходя от раздела «Напоминания». false — нет разрешения/ошибка
export async function scheduleTestNotification() {
  if (Platform.OS === 'web' || !Notifications) return false
  try {
    const granted = await requestNotifPermission()
    if (!granted) return false
    await ensureChannels()
    await schedulePush({
      identifier: 'nb-test-notif',
      content: {
        title: '🔔 Проверка уведомлений',
        body: 'Разрешение есть, пуш дошёл — напоминания работают. Медведь на связи! 🐻',
        sound: 'default',
        data: { kind: 'test' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + 4000),
        channelId: 'day',
      },
    })
    return true
  } catch (e) {
    console.warn('Тестовое уведомление не запланировано:', e)
    return false
  }
}

// Часовой пояс устройства для ежедневных/еженедельных триггеров:
// без явного пояса после перевода часов (DST) или перелёта время
// срабатывания может уплыть на час
function deviceTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  } catch {
    return undefined
  }
}

async function ensureChannels() {
  if (Platform.OS !== 'android' || !Notifications) return
  try {
    await Notifications.setNotificationChannelAsync('water', {
      name: 'Напоминания о воде',
      importance: Notifications.AndroidImportance.HIGH,
    })
    await Notifications.setNotificationChannelAsync('meals', {
      name: 'Напоминания о приёмах пищи',
      importance: Notifications.AndroidImportance.HIGH,
    })
    await Notifications.setNotificationChannelAsync('weigh', {
      name: 'Напоминания о взвешивании',
      importance: Notifications.AndroidImportance.HIGH,
    })
    await Notifications.setNotificationChannelAsync('workout', {
      name: 'Напоминания о тренировках',
      importance: Notifications.AndroidImportance.HIGH,
    })
    await Notifications.setNotificationChannelAsync('sleep', {
      name: 'Напоминания о сне',
      importance: Notifications.AndroidImportance.HIGH,
    })
    await Notifications.setNotificationChannelAsync('day', {
      name: 'Утро и итоги дня',
      importance: Notifications.AndroidImportance.HIGH,
    })
    await Notifications.setNotificationChannelAsync('fast', {
      name: 'Голодание',
      importance: Notifications.AndroidImportance.HIGH,
    })
  } catch {}
}

// ── Утренний пуш «Новый день» с итогами вчерашнего дня ────────────────
// В 8:00 утра приходит «Вчера: 1 850 ккал, 6 400 шагов». Итоги берём
// из дневной истории (там лежат финальные значения за завершившийся
// день). Поскольку устройство может быть выключено в полночь, финал
// невозможно знать заранее — поэтому планируем ОДНОРАЗОВО на ближайшие
// 8:00 и перепланируем при каждом открытии приложения: содержимое —
// итоги дня, ПРЕДШЕСТВУЮЩЕГО утру срабатывания. Если это сегодня —
// вчерашний день уже заархивирован; если завтра — берём живые значения
// сегодняшнего дня (обновятся при следующем открытии приложения).
function summaryTotalsFor(key) {
  const row = useHistoryStore.getState().days?.[key]
  if (row && (row.kcal > 0 || row.steps > 0)) {
    return { kcal: row.kcal || 0, steps: row.steps || 0 }
  }
  if (key === dayKeyOf()) {
    const act = useActivityStore.getState()
    return { kcal: totalConsumed(useFoodStore.getState().entries || {}), steps: selectTotalSteps(act) }
  }
  return null
}

// Перепланировать одноразовое утреннее уведомление (безопасно звать
// сколько угодно раз — старое с тем же identifier отменяется)
export async function scheduleMorningSummary() {
  if (Platform.OS === 'web' || !Notifications) return
  try {
    const granted = await requestNotifPermission()
    if (!granted) return
    await ensureChannels()

    const fire = new Date()
    fire.setHours(MORNING_HOUR, 0, 0, 0)
    if (fire.getTime() <= Date.now()) fire.setDate(fire.getDate() + 1)

    // «Вчера» относительно утра срабатывания — день перед fire
    const yst = new Date(fire)
    yst.setDate(yst.getDate() - 1)
    const yKey = dayKeyOf(yst)
    const t = summaryTotalsFor(yKey)
    // Вчера ни одной записи — фраза «пропал из приложения» (вторая серия);
    // в мягком стиле остаётся стандартный текст «Новый день…»
    const gone = t ? null : gonePokeBody({ style: useCompanionStore.getState().getPokeStyle() })
    const body = t
      ? `Вчера: ${formatNum(Math.round(t.kcal))} ккал, ${formatNum(Math.round(t.steps))} шагов. Хорошего дня! 🐻`
      : gone
        ? `${gone} 🐻`
        : 'Новый день — запишите завтрак и не забудьте про воду 🐻'

    await Notifications.cancelScheduledNotificationAsync('morning-summary')
    await schedulePush({
      identifier: 'morning-summary',
      content: {
        title: '🌅 Новый день',
        body,
        sound: 'default',
        data: { kind: 'day' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fire,
        channelId: 'day',
      },
    })
  } catch (e) {
    console.warn('Утренняя сводка не запланирована:', e)
  }
}

// ── Голодание: сигнал о конце окна без еды ──────────────────────
// Два одноразовых уведомления: за 30 минут до конца («собирайте еду»)
// и в момент достижения цели («можно есть», со звуком). Срабатывают
// даже когда приложение закрыто. Планируются при старте/остановке
// сеанса (подписка на стор в агенте ниже) и перепланируются вместе
// с остальными напоминаниями — rescheduleReminders делает cancelAll
// и сносит их тоже. Вопрос Кати 19.11 и 23.11 («запускаем голод на
// 16 ч, по истечении времени не приходит ни одного уведомления»):
// кроме пушей экран голодания при старте сам проверяет разрешение
// на уведомления — без него сигнал не планировался молча

// За сколько до конца окна предупредить («скоро можно есть»)
export const FAST_SOON_MS = 30 * 60 * 1000

// Чистая функция (покрывается тестами): моменты пушей для сеанса.
// endMs — конец голода (старт + fastHours), soonMs — за 30 минут до него;
// soonMs = null, если момент уже прошёл. null — сеанса нет/цель уже пройдена
export function fastingSignalTimes(startedAt, fastHours, now = Date.now()) {
  const start = Number(startedAt)
  const hours = Number(fastHours)
  if (!Number.isFinite(start) || !Number.isFinite(hours) || start <= 0 || hours <= 0) {
    return null
  }
  const endMs = start + hours * 3600000
  if (endMs <= now) return null // цель уже пройдена — баннер покажет экран
  const soonMs = endMs - FAST_SOON_MS
  return { soonMs: soonMs > now ? soonMs : null, endMs }
}

export async function scheduleFastingGoal() {
  if (Platform.OS === 'web' || !Notifications) return
  const { startedAt, fastHours } = useFastingStore.getState()
  try {
    await Notifications.cancelScheduledNotificationAsync('fast-goal')
    await Notifications.cancelScheduledNotificationAsync('fast-soon')
  } catch {}
  const signals = fastingSignalTimes(startedAt, fastHours)
  if (!signals) return // сеанса нет или цель уже пройдена
  const granted = await requestNotifPermission()
  if (!granted) return
  try {
    // Предупреждение за 30 минут: «скоро можно есть» — полезно само по
    // себе и страхует от сбоев точных будильников Android 12+ (SCHEDULE_
    // EXACT_ALARM): даже если основной сигнал запоздает, этот — тоже дойдёт
    if (signals.soonMs) {
      await schedulePush({
        identifier: 'fast-soon',
        content: {
          title: 'Голод почти закончен',
          body: 'Через 30 минут окно откроется — можно планировать приём пищи 🐻',
          sound: 'default',
          data: { kind: 'fast-goal' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(signals.soonMs),
          channelId: 'fast',
        },
      })
    }
    await schedulePush({
      identifier: 'fast-goal',
      content: {
        title: 'Окно без еды: цель достигнута',
        body: `${fastHours} ч без еды — окно открыто, можно есть. Молодец! 🐻`,
        sound: 'default',
        data: { kind: 'fast-goal' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(signals.endMs),
        channelId: 'fast',
      },
    })
  } catch (e) {
    console.warn('Сигнал о конце голодания не запланирован:', e)
  }
}

// ── Медвежьи пинки: адаптивные напоминания о приёмах ────────────────────
// Текст выбирается при планировании по реальному поведению: пропускает
// приёмы — медведь подкалывает («Куда пропал? / Куда пропала?»),
// держит серию — хвалит. Триггер ежедневный (надёжно, даже если
// приложение не открывали), а проверка «записан ли приём» происходит
// в момент срабатывания в setNotificationHandler — записан: молчим.
function mealPokeText(mealId, meals) {
  const st = mealStreaks(useFoodStore.getState().history, mealId, dayKeyOf())
  const t = parseTime(meals?.[mealId]) || { hour: 0, minute: 0 }
  const now = new Date()
  const passed =
    now.getHours() > t.hour ||
    (now.getHours() === t.hour && now.getMinutes() >= t.minute)
  let tone = pickTone({
    loggedToday: st.loggedToday,
    missedToday: passed && !st.loggedToday,
    missedStreak: st.missedStreak,
    goodStreak: st.goodStreak,
    style: useCompanionStore.getState().getPokeStyle(),
  })
  // Похвалу («Уже записано — оперативно!») нельзя показывать из
  // ежедневного пинка: к его срабатыванию приём либо уже записан (пинок
  // молчит), либо ещё нет — и похвала прозвучала бы ложью. Похвала живёт
  // отдельно — мгновенным пушем при ранней записи (maybePraiseNow),
  // здесь вместо неё — гордость за серию или мягкий тон
  if (tone === 'praise') tone = st.goodStreak >= 3 ? 'cheer' : 'soft'
  // Пол и имя из профиля: фразы подстраиваются («Куда пропал?» /
  // «Куда пропала?», «Катя, булочки?»)
  const { name, sex } = useProfileStore.getState()
  // Помощник: Pro (Фит) включает spicy-серию, Premium (Топаз/Бусинка)
  // — расширенный пул. Free (Кедр/Кира) — базовые фразы
  const companionTier = useCompanionStore.getState().getCurrent()?.tier
  return mealPokeMessage({
    mealId,
    tone,
    // Серия — для cheer-фраз: «5 дней подряд», иначе выходило «,  подряд»
    streak: st.goodStreak,
    gender: sex === 'female' ? 'f' : 'm',
    name,
    style: useCompanionStore.getState().getPokeStyle(),
    companionTier,
  })
}

// ── Мгновенная похвала за оперативность ──────────────────────────────
// Приём записан РАНЬШЕ своего напоминания — мишка аплодирует сразу
// (one-shot через пару секунд, раз в день на приём). Правила:
//  • одиночная запись — массовое копирование дня («Повторить день»)
//    не оперативность, за неё не хвалим;
//  • стиль не «Мягко» — чип обещает спокойные напоминания «как раньше»;
//  • только встроенные приёмы с настроенным временем — для остальных
//    непонятно, что значит «раньше».
const MEAL_KEYS = ['breakfast', 'lunch', 'dinner']
const praisedAt = {} // mealId → dayKey последней похвалы

async function maybePraiseNow(state, prev) {
  if (Platform.OS === 'web' || !Notifications) return
  const meals = useActivityStore.getState().reminder?.meals
  if (!meals?.enabled || useCompanionStore.getState().getPokeStyle() === 'soft') return
  const today = dayKeyOf()
  const prevIds = new Set((prev?.history || []).map((e) => e?.id))
  const added = (state.history || []).filter((e) => e && e.day === today && !prevIds.has(e.id))
  if (added.length !== 1) return
  const entry = added[0]
  if (!MEAL_KEYS.includes(entry.mealId) || praisedAt[entry.mealId] === today) return
  const t = parseTime(meals[entry.mealId])
  if (!t) return
  const now = new Date()
  const beforeReminder =
    now.getHours() < t.hour || (now.getHours() === t.hour && now.getMinutes() < t.minute)
  if (!beforeReminder) return // после своего времени — это уже не «оперативно»
  praisedAt[entry.mealId] = today
  const { name, sex } = useProfileStore.getState()
  const msg = mealPokeMessage({
    mealId: entry.mealId,
    tone: 'praise',
    gender: sex === 'female' ? 'f' : 'm',
    name,
    style: 'bear',
    companionTier: useCompanionStore.getState().getCurrent()?.tier,
  })
  try {
    await schedulePush({
      identifier: `meal-praise-${entry.mealId}`,
      content: {
        title: msg.title,
        body: msg.body,
        sound: 'default',
        data: { kind: 'meal-praise', mealId: entry.mealId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + 2000),
        channelId: 'meals',
      },
    })
  } catch {}
}

// Запланировать 3 напоминания о приёмах (вызывается, когда разрешение
// уже получено — из rescheduleReminders/refreshDailyPokes). ОДНОРАЗОВЫЕ
// пушки на ближайшее время каждого приёма (аудит 02.12): приём уже
// записан сегодня — его пушка ставится сразу на завтра, поэтому после
// записи в дневник в системной очереди не остаётся пуша, который
// выстрелил бы «пора есть», пока приложение убито. Пока приложение
// живо, обработчик молчит по тому же условию — двойная страховка
async function scheduleMeals(meals) {
  const today = dayKeyOf()
  const hist = useFoodStore.getState().history || []
  for (const key of ['breakfast', 'lunch', 'dinner']) {
    const t = parseTime(meals[key])
    if (!t) continue
    const loggedToday = hist.some((e) => e && e.day === today && e.mealId === key)
    const at = nextDailyAt(t, Date.now(), loggedToday)
    if (!at) continue
    const { title, body } = mealPokeText(key, meals)
    try {
      await schedulePush({
        identifier: `meal-${key}`,
        content: {
          title,
          body,
          sound: 'default',
          data: { kind: 'meal', mealId: key },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(at),
          channelId: 'meals',
        },
      })
    } catch (e) {
      console.warn(`Напоминание «${key}» не запланировано:`, e)
    }
  }
}

// Цепочка приёма: одноразовый пуш сработал (показался или был заглушен
// обработчиком) — ставим следующий на завтра в то же время
async function chainMealNext(mealId) {
  if (Platform.OS === 'web' || !Notifications) return
  const meals = useActivityStore.getState().reminder?.meals
  if (!meals?.enabled) return
  const t = parseTime(meals[mealId])
  const at = nextDailyAt(t, Date.now(), true) // сегодня уже прозвучал — завтра
  if (!at) return
  try {
    await Notifications.cancelScheduledNotificationAsync(`meal-${mealId}`)
  } catch {}
  const { title, body } = mealPokeText(mealId, meals)
  try {
    await schedulePush({
      identifier: `meal-${mealId}`,
      content: {
        title,
        body,
        sound: 'default',
        data: { kind: 'meal', mealId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(at),
        channelId: 'meals',
      },
    })
  } catch {}
}

// Перепланировать ТОЛЬКО приёмы пищи (вода и взвешивание не трогаются):
// зовём при каждой правке дневника и возврате в приложение — тексты
// пинков всегда отражают свежее поведение. С небольшим debounce,
// чтобы быстрые правки не заспамили планировщик.
let mealSeq = 0
let mealTimer = null
export async function rescheduleMeals() {
  if (Platform.OS === 'web' || !Notifications) return
  const my = ++mealSeq
  try {
    for (const id of ['meal-breakfast', 'meal-lunch', 'meal-dinner']) {
      await Notifications.cancelScheduledNotificationAsync(id)
    }
  } catch {}
  if (my !== mealSeq) return
  const meals = useActivityStore.getState().reminder?.meals
  if (meals?.enabled) await scheduleMeals(meals)
}

function queueRescheduleMeals() {
  if (mealTimer) return
  mealTimer = setTimeout(() => {
    mealTimer = null
    rescheduleMeals()
  }, 1500)
}

// Взвешивание: раз в неделю в выбранное время (общая для полного
// перепланирования и обновления пинков)
async function scheduleWeigh(reminder) {
  const weigh = reminder?.weigh
  if (!weigh?.enabled) return
  const t = parseTime(weigh.time)
  // weekday хранится как 0=Пн…6=Вс, у expo-notifications 1=Вс…7=Сб
  const EXPO_WD = [2, 3, 4, 5, 6, 7, 1]
  const wd = EXPO_WD[Math.min(6, Math.max(0, Math.round(weigh.weekday ?? 5)))]
  if (!t) return
  const weighMsg = weighPokeMessage({ style: useCompanionStore.getState().getPokeStyle() })
  try {
    await schedulePush({
      identifier: 'weigh-weekly',
      content: {
        title: weighMsg.title,
        body: weighMsg.body,
        sound: 'default',
        data: { kind: 'weigh' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: wd,
        hour: t.hour,
        minute: t.minute,
        timezone: deviceTimeZone(),
        channelId: 'weigh',
      },
    })
  } catch (e) {
    console.warn('Напоминание о взвешивании не запланировано:', e)
  }
}

// Тренировка: ОДНОРАЗОВЫЙ пинок на ближайшее время (аудит 02.12 — та же
// причина, что у приёмов: занятие записано, а пуш «пора тренироваться»
// выстреливал из системной очереди, пока приложение убито). Занятие уже
// записано сегодня — пушка ставится сразу на завтра. Обработчик молчит
// по тому же условию, пока приложение живо. Стиль «Мягко» — спокойный
// текст без мемов, как у воды и весов
async function scheduleWorkout(reminder) {
  const exercise = reminder?.exercise
  if (!exercise?.enabled) return
  const t = parseTime(exercise.time)
  if (!t) return
  const loggedToday = Boolean(
    (useExerciseStore.getState().logs || {})[dayKeyOf()]?.length,
  )
  const at = nextDailyAt(t, Date.now(), loggedToday)
  if (!at) return
  const workoutMsg = workoutPokeMessage({ style: useCompanionStore.getState().getPokeStyle() })
  try {
    await schedulePush({
      identifier: 'workout-daily',
      content: {
        title: workoutMsg.title,
        body: workoutMsg.body,
        sound: 'default',
        data: { kind: 'exercise' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(at),
        channelId: 'workout',
      },
    })
  } catch (e) {
    console.warn('Напоминание о тренировке не запланировано:', e)
  }
}

// Цепочка тренировки: одноразовый пуш сработал — следующий на завтра
async function chainWorkoutNext() {
  if (Platform.OS === 'web' || !Notifications) return
  const { reminder } = useActivityStore.getState()
  if (!reminder?.exercise?.enabled) return
  try {
    await Notifications.cancelScheduledNotificationAsync('workout-daily')
  } catch {}
  await scheduleWorkout(reminder)
}

// Тренировка ЗАПИСАНА — пинок «пора тренироваться» снимается с очереди
// ОС СРАЗУ (просьба Кати 08.12: «если добавлена тренировка — не нужно
// напоминание»): раньше запись убирала пуш только в живом приложении
// (обработчик молчал по условию), а пока приложение убито, пуш
// выстреливал из системной очереди. Тренировка УДАЛЕНА — пуш
// возвращается. Ждём 1,5 с (как у приёмов): серия правок не заспамит
// планировщик
async function rescheduleWorkoutPoke() {
  if (Platform.OS === 'web' || !Notifications) return
  try {
    await Notifications.cancelScheduledNotificationAsync('workout-daily')
  } catch {}
  const reminder = useActivityStore.getState().reminder
  if (reminder?.exercise?.enabled) await scheduleWorkout(reminder)
}

let workoutTimer = null
function queueRescheduleWorkout() {
  if (workoutTimer) return
  workoutTimer = setTimeout(() => {
    workoutTimer = null
    rescheduleWorkoutPoke()
  }, 1500)
}

// Сон: ежедневно в выбранное время (по умолчанию 22:30). Проверки
// «уже записан?» нет — будущую ночь нельзя записать заранее, пинок
// всегда уместен. Тап открывает окно «Записать сон» (navEvents)
async function scheduleSleep(reminder) {
  const sleep = reminder?.sleep
  if (!sleep?.enabled) return
  const t = parseTime(sleep.time)
  if (!t) return
  const sleepMsg = sleepPokeMessage({ style: useCompanionStore.getState().getPokeStyle() })
  try {
    await schedulePush({
      identifier: 'sleep-daily',
      content: {
        title: sleepMsg.title,
        body: sleepMsg.body,
        sound: 'default',
        data: { kind: 'sleep' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: t.hour,
        minute: t.minute,
        timezone: deviceTimeZone(),
        channelId: 'sleep',
      },
    })
  } catch (e) {
    console.warn('Напоминание о сне не запланировано:', e)
  }
}

// Перепланировать все напоминания по текущим настройкам стора.
// Сначала отменяем всё и планируем заново только включённое.
let seq = 0
export async function rescheduleReminders() {
  if (!Notifications) return // уведомления недоступны — тихо пропускаем
  const my = ++seq
  const granted = await requestNotifPermission()
  if (my !== seq) return
  try {
    await Notifications.cancelAllScheduledNotificationsAsync()
  } catch {}
  if (!granted) return
  await ensureChannels()
  if (my !== seq) return

  const { reminder } = useActivityStore.getState()

  // Вода: одноразовый тик через интервал (5–720 минут, из окна «Вода»).
  // Аудит 02.12: INTERVAL repeats выстреливал «пей!» даже после выпитой
  // нормы, когда приложение убито и обработчик не запускается. Теперь
  // агент снимает тик с очереди ОС при каждой отметке воды — норма
  // выпита, пушей нет; при следующих правках тик перезапускается
  await planWaterLoop()

  // Приёмы пищи: одноразовые пушки на ближайшее время, тексты —
  // медвежьи пинки (записанный приём уезжает на завтра)
  const meals = reminder?.meals
  if (meals?.enabled) await scheduleMeals(meals)

  // Взвешивание: раз в неделю в выбранное время
  await scheduleWeigh(reminder)

  // Тренировка: ежедневно в выбранное время
  await scheduleWorkout(reminder)

  // Сон: ежедневно в выбранное время (вечерний пинок «пора спать»)
  await scheduleSleep(reminder)

  // Утренняя сводка «Новый день» — не зависит от тумблеров напоминаний
  if (my !== seq) return
  await scheduleMorningSummary()
  // Сигнал о конце голодания: cancelAll выше его снёс — возвращаем
  // (если сеанс идёт и цель ещё впереди)
  await scheduleFastingGoal()
}

// Обновить ежедневные/еженедельные пинки и утреннюю сводку на возврате
// в приложение, НЕ отодвигая живой тик воды: раньше на каждый возврат
// звали полный cancelAll — отсчёт интервала воды начинался заново,
// и напоминания приходили реже настроенного. Здесь отменяются только
// пинки с известными identifier; вода — planWaterLoop с respectPending
// (живой тик живёт дальше, снятый/сработавший — перепланируется)
async function refreshDailyPokes() {
  if (Platform.OS === 'web' || !Notifications) return
  const my = ++seq
  const granted = await requestNotifPermission()
  if (my !== seq || !granted) return
  try {
    for (const id of [
      'meal-breakfast',
      'meal-lunch',
      'meal-dinner',
      'weigh-weekly',
      'workout-daily',
      'sleep-daily',
    ]) {
      await Notifications.cancelScheduledNotificationAsync(id)
    }
  } catch {}
  if (my !== seq) return
  const { reminder } = useActivityStore.getState()
  await scheduleMeals(reminder?.meals)
  await scheduleWeigh(reminder)
  await scheduleWorkout(reminder)
  await scheduleSleep(reminder)
  await scheduleMorningSummary()
  // Голодание: если сеанс идёт — сигнал о цели остаётся запланирован
  await scheduleFastingGoal()
  // Вода: норма выпита в другой сессии — снимаем тик; живой тик не
  // трогаем (не отодвигаем на полный интервал), отсутствующий —
  // планируем (одноразовый тик мог сработать, пока приложение было убито)
  await planWaterLoop({ respectPending: true })
}

// Тап по уведомлению: открываем соответствующее место приложения
function handleNotificationTap(data) {
  const kind = data?.kind
  try {
    if (kind === 'water' || kind === 'meal' || kind === 'meal-praise') {
      // Окна живут на главной — сначала показываем её
      router.navigate('/')
      if (kind === 'water') {
        DeviceEventEmitter.emit('nutribear/open-water')
      } else {
        DeviceEventEmitter.emit('nutribear/open-food', {
          mealId: data.mealId || 'breakfast',
        })
      }
    } else if (kind === 'weigh') {
      router.navigate('/bmi')
      // И сразу окно записи веса — тапом по уведомлению пользователь
      // собрался взвешиваться, не заставляем искать кнопку «+»
      requestOpenWeightModal()
    } else if (kind === 'exercise') {
      // Тап по пинку о тренировке — на «Главную»: тренировки живут
      // блоком на главной (каталог активностей + запись вручную),
      // вкладка «Тренировки» теперь про план питания и покупки
      router.navigate('/')
    } else if (kind === 'sleep') {
      // Тап по пинку «пора спать» — сразу окно «Записать сон» (сон
      // за прошлую ночь удобно записать с утра, а вечером — просто лечь)
      router.navigate('/activity')
      requestOpenSleepModal()
    } else if (kind === 'day') {
      // Тап по утренней сводке — открываем Главную
      router.navigate('/')
    } else if (kind === 'fast-goal') {
      // Тап по «цель голодания достигнута» — окно интервального
      // питания (вкладка «План», окно поверх плана)
      router.navigate('/workouts')
      requestOpenFasting()
    }
  } catch (e) {
    console.warn('Не удалось открыть экран по тапу:', e)
  }
}

let started = false

// Фоновый агент напоминаний: как startRolloverWatcher, запускается один
// раз из корневого макета. Возвращает функцию остановки.
export function startReminderAgent() {
  if (started || Platform.OS === 'web' || !Notifications) return () => {}
  started = true

  rescheduleReminders()

  // Тап по уведомлению, когда приложение уже запущено
  let respSub = null
  try {
    respSub = Notifications.addNotificationResponseReceivedListener((resp) => {
      handleNotificationTap(resp?.notification?.request?.content?.data)
    })
  } catch {}

  // Вернулись в приложение — обновляем только пинки (приёмы, веса,
  // тренировка) и утреннюю сводку: тексты пересчитываются на свежих
  // данных дневника, фразы ротируются. Полное перепланирование (с
  // перезапуском интервала воды) — только при смене настроек/дня,
  // иначе каждое открытие приложения отодвигало напоминание о воде
  const appSub = AppState.addEventListener('change', (st) => {
    if (st === 'active') refreshDailyPokes()
  })

  // Любое изменение настроек напоминаний — перепланировать
  const unsub = useActivityStore.subscribe((s, prev) => {
    if (s.reminder !== prev.reminder) rescheduleReminders()
    // Переход на новый день: утренняя сводка должна показать только что
    // завершившийся день, а фразы серий — смениться на свежие
    else if (s.dayKey !== prev.dayKey) rescheduleReminders()
    // Отметили/убрали воду (аудит 02.12: «уведомления приходят после
    // выпитой воды»): следующий тик воды от нового момента, выпитая
    // норма снимает пуш с очереди ОС до конца дня — debounce 1 с,
    // чтобы серия «+250 мл» не заспамила планировщик
    else if (s.waterMl !== prev.waterMl) queuePlanWater()
  })

  // Правка дневника (записали/удалили приём) — перепланируем пинки:
  // медведь должен знать, что приём уже не пропущен (debounce 1,5 с),
  // и похвалить за оперативность, если запись пришла раньше напоминания
  const foodUnsub = useFoodStore.subscribe((s, prev) => {
    queueRescheduleMeals()
    maybePraiseNow(s, prev)
  })

  // Тренировка записана/удалена — пинок «пора тренироваться» снимается
  // с очереди или возвращается СРАЗУ (просьба Кати 08.12: «если добавлена
  // тренировка — напоминание не нужно»): раньше в убитом приложении
  // пуш выстреливал, хотя занятие уже записано (debounce 1,5 с)
  const exUnsub = useExerciseStore.subscribe((s, prev) => {
    const today = dayKeyOf()
    const n = ((s && s.logs) || {})[today]?.length || 0
    const p = ((prev && prev.logs) || {})[today]?.length || 0
    if (n !== p) queueRescheduleWorkout()
  })

  // Сменилось имя или пол в профиле — пинки перетекстовываются
  // («Катя, куда пропала?» ↔ «Куда пропал?» / без имени)
  const profUnsub = useProfileStore.subscribe((s, prev) => {
    if (s.name !== prev.name || s.sex !== prev.sex) queueRescheduleMeals()
  })

  // Сеанс голодания стартовал/завершился — планируем или отменяем
  // сигнал о достижении цели (вопрос Кати 19.11)
  const fastUnsub = useFastingStore.subscribe((s, prev) => {
    if (s.startedAt !== prev.startedAt || s.fastHours !== prev.fastHours) {
      scheduleFastingGoal()
    }
  })

  // Смена темы оформления — пушки перекрашиваются (просьба Кати 30.11:
  // «уведомления на лаймовой теме тёмно-синие из темы классика — нужно
  // сделать по темам»): перепланируем все уведомления с новым акцентом
  // темы. Смена темы редка, полный rescheduleReminders безопасен
  // (тот же путь, что при смене настроек напоминаний)
  const themeUnsub = useUiPrefsStore.subscribe((s, prev) => {
    if (s.themeId !== prev.themeId) rescheduleReminders()
  })
  // Появился/слетел Premium — фактическая тема может смениться
  // (resolveThemeId возвращает «Классику» без подписки) — перепланируем
  const proUnsub = useProStore.subscribe((s, prev) => {
    if (s.pro !== prev.pro) rescheduleReminders()
  })

  return () => {
    if (respSub) respSub.remove()
    try {
      appSub.remove()
    } catch {}
    unsub()
    try {
      foodUnsub()
    } catch {}
    try {
      exUnsub()
    } catch {}
    try {
      profUnsub()
    } catch {}
    try {
      fastUnsub()
    } catch {}
    try {
      themeUnsub()
    } catch {}
    try {
      proUnsub()
    } catch {}
    if (mealTimer) {
      clearTimeout(mealTimer)
      mealTimer = null
    }
    if (workoutTimer) {
      clearTimeout(workoutTimer)
      workoutTimer = null
    }
    if (waterTimer) {
      clearTimeout(waterTimer)
      waterTimer = null
    }
    started = false
  }
}
