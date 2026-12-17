

import { DeviceEventEmitter } from 'react-native'

let pendingWeightModal = false

export function requestOpenWeightModal() {
  pendingWeightModal = true
  try {
    DeviceEventEmitter.emit('nutribear/open-weight')
  } catch {}
}

export function consumeOpenWeightModal() {
  const was = pendingWeightModal
  pendingWeightModal = false
  return was
}

let pendingWeightScroll = false

export function requestScrollToWeight() {
  pendingWeightScroll = true
  try {
    DeviceEventEmitter.emit('nutribear/goto-weight-chart')
  } catch {}
}

export function consumeScrollToWeight() {
  const was = pendingWeightScroll
  pendingWeightScroll = false
  return was
}

let pendingReminders = false

export function requestOpenReminders() {
  pendingReminders = true
  try {
    DeviceEventEmitter.emit('nutribear/open-reminders')
  } catch {}
}

export function consumeOpenReminders() {
  const was = pendingReminders
  pendingReminders = false
  return was
}

let pendingSleepModal = false

export function requestOpenSleepModal() {
  pendingSleepModal = true
  try {
    DeviceEventEmitter.emit('nutribear/open-sleep')
  } catch {}
}

export function consumeOpenSleepModal() {
  const was = pendingSleepModal
  pendingSleepModal = false
  return was
}

let pendingFasting = false

export function requestOpenFasting() {
  pendingFasting = true
  try {
    DeviceEventEmitter.emit('nutribear/open-fasting')
  } catch {}
}

export function consumeOpenFasting() {
  const was = pendingFasting
  pendingFasting = false
  return was
}
