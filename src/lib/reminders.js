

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

const QUIET_FROM = 8
const QUIET_TO = 23

const MORNING_HOUR = 8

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

      planWaterLoop()
    } else if (kind === 'meal') {

      const mealId = n?.request?.content?.data?.mealId
      const today = dayKeyOf()
      const hist = useFoodStore.getState().history || []
      show = !hist.some((e) => e && e.day === today && e.mealId === mealId)

      chainMealNext(mealId)
    } else if (kind === 'exercise') {

      const logs = useExerciseStore.getState().logs || {}
      show = !(logs[dayKeyOf()] || []).length

      chainWorkoutNext()
    } else if (kind === 'fast-goal') {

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

function schedulePush(request) {
  if (!Notifications) return Promise.resolve()
  return Notifications.scheduleNotificationAsync({
    ...request,
    content: { ...request.content, color: activeAccent() },
  })
}

export function parseTime(t) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim())
  if (!m) return null
  const hour = Number(m[1])
  const minute = Number(m[2])
  if (hour > 23 || minute > 59) return null
  return { hour, minute }
}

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

export function nextDailyAt(t, now = Date.now(), loggedToday = false) {
  if (!t) return null
  const d = new Date(now)
  d.setHours(t.hour, t.minute, 0, 0)
  if (d.getTime() <= now || loggedToday) d.setDate(d.getDate() + 1)
  return d.getTime()
}

function waterGoalReached() {
  const goals = useGoalsStore.getState().goals
  const goal = Math.max(0, Number(goals?.waterMl) || 0)
  if (goal <= 0) return true
  const drank = Number(useActivityStore.getState().waterMl) || 0
  return drank >= goal
}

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

export async function getAlarmPermissionState() {
  if (Platform.OS === 'web' || !Notifications?.getExactAlarmPermissionsAsync) {
    return 'unknown'
  }
  try {
    const st = await Notifications.getExactAlarmPermissionsAsync()
    return st?.granted ? 'granted' : 'denied'
  } catch {
    return 'unknown'
  }
}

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

export async function scheduleMorningSummary() {
  if (Platform.OS === 'web' || !Notifications) return
  try {
    const granted = await requestNotifPermission()
    if (!granted) return
    await ensureChannels()

    const fire = new Date()
    fire.setHours(MORNING_HOUR, 0, 0, 0)
    if (fire.getTime() <= Date.now()) fire.setDate(fire.getDate() + 1)

    const yst = new Date(fire)
    yst.setDate(yst.getDate() - 1)
    const yKey = dayKeyOf(yst)
    const t = summaryTotalsFor(yKey)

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

export const FAST_SOON_MS = 30 * 60 * 1000

export function fastingSignalTimes(startedAt, fastHours, now = Date.now()) {
  const start = Number(startedAt)
  const hours = Number(fastHours)
  if (!Number.isFinite(start) || !Number.isFinite(hours) || start <= 0 || hours <= 0) {
    return null
  }
  const endMs = start + hours * 3600000
  if (endMs <= now) return null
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
  if (!signals) return
  const granted = await requestNotifPermission()
  if (!granted) return
  try {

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

  if (tone === 'praise') tone = st.goodStreak >= 3 ? 'cheer' : 'soft'

  const { name, sex } = useProfileStore.getState()

  const companionTier = useCompanionStore.getState().getCurrent()?.tier
  return mealPokeMessage({
    mealId,
    tone,

    streak: st.goodStreak,
    gender: sex === 'female' ? 'f' : 'm',
    name,
    style: useCompanionStore.getState().getPokeStyle(),
    companionTier,
  })
}

const MEAL_KEYS = ['breakfast', 'lunch', 'dinner']
const praisedAt = {}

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
  if (!beforeReminder) return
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

async function chainMealNext(mealId) {
  if (Platform.OS === 'web' || !Notifications) return
  const meals = useActivityStore.getState().reminder?.meals
  if (!meals?.enabled) return
  const t = parseTime(meals[mealId])
  const at = nextDailyAt(t, Date.now(), true)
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

async function scheduleWeigh(reminder) {
  const weigh = reminder?.weigh
  if (!weigh?.enabled) return
  const t = parseTime(weigh.time)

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

async function chainWorkoutNext() {
  if (Platform.OS === 'web' || !Notifications) return
  const { reminder } = useActivityStore.getState()
  if (!reminder?.exercise?.enabled) return
  try {
    await Notifications.cancelScheduledNotificationAsync('workout-daily')
  } catch {}
  await scheduleWorkout(reminder)
}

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

let seq = 0
export async function rescheduleReminders() {
  if (!Notifications) return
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

  await planWaterLoop()

  const meals = reminder?.meals
  if (meals?.enabled) await scheduleMeals(meals)

  await scheduleWeigh(reminder)

  await scheduleWorkout(reminder)

  await scheduleSleep(reminder)

  if (my !== seq) return
  await scheduleMorningSummary()

  await scheduleFastingGoal()
}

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

  await scheduleFastingGoal()

  await planWaterLoop({ respectPending: true })
}

function handleNotificationTap(data) {
  const kind = data?.kind
  try {
    if (kind === 'water' || kind === 'meal' || kind === 'meal-praise') {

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

      requestOpenWeightModal()
    } else if (kind === 'exercise') {

      router.navigate('/')
    } else if (kind === 'sleep') {

      router.navigate('/activity')
      requestOpenSleepModal()
    } else if (kind === 'day') {

      router.navigate('/')
    } else if (kind === 'fast-goal') {

      router.navigate('/workouts')
      requestOpenFasting()
    }
  } catch (e) {
    console.warn('Не удалось открыть экран по тапу:', e)
  }
}

let started = false

export function startReminderAgent() {
  if (started || Platform.OS === 'web' || !Notifications) return () => {}
  started = true

  rescheduleReminders()

  let respSub = null
  try {
    respSub = Notifications.addNotificationResponseReceivedListener((resp) => {
      handleNotificationTap(resp?.notification?.request?.content?.data)
    })
  } catch {}

  const appSub = AppState.addEventListener('change', (st) => {
    if (st === 'active') refreshDailyPokes()
  })

  const unsub = useActivityStore.subscribe((s, prev) => {
    if (s.reminder !== prev.reminder) rescheduleReminders()

    else if (s.dayKey !== prev.dayKey) rescheduleReminders()

    else if (s.waterMl !== prev.waterMl) queuePlanWater()
  })

  const foodUnsub = useFoodStore.subscribe((s, prev) => {
    queueRescheduleMeals()
    maybePraiseNow(s, prev)
  })

  const exUnsub = useExerciseStore.subscribe((s, prev) => {
    const today = dayKeyOf()
    const n = ((s && s.logs) || {})[today]?.length || 0
    const p = ((prev && prev.logs) || {})[today]?.length || 0
    if (n !== p) queueRescheduleWorkout()
  })

  const profUnsub = useProfileStore.subscribe((s, prev) => {
    if (s.name !== prev.name || s.sex !== prev.sex) queueRescheduleMeals()
  })

  const fastUnsub = useFastingStore.subscribe((s, prev) => {
    if (s.startedAt !== prev.startedAt || s.fastHours !== prev.fastHours) {
      scheduleFastingGoal()
    }
  })

  const themeUnsub = useUiPrefsStore.subscribe((s, prev) => {
    if (s.themeId !== prev.themeId) rescheduleReminders()
  })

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
