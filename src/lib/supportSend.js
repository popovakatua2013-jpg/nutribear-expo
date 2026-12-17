

import { File } from 'expo-file-system'
import * as LegacyFileSystem from 'expo-file-system/legacy'
import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { AI_CONFIG } from './ai-config'
import { asciiFilename, buildMultipartBody, decodeBase64ToBytes } from './multipart'
import { SUPPORT_LIMITS, guessMimeFromName } from './supportLimits'

export function isDirectSupportAvailable() {
  return Boolean(AI_CONFIG.proxyUrl)
}

function fileSizeOf(uri) {
  try {
    return new File(uri).size || 0
  } catch {
    return 0
  }
}

function localError(message) {
  const e = new Error(message)
  e.local = true
  return e
}

async function fileBytesOf(uri) {
  try {
    const b64 = await new File(uri).base64()
    return decodeBase64ToBytes(b64)
  } catch {
    const b64 = await LegacyFileSystem.readAsStringAsync(uri, {
      encoding: 'base64',
    })
    return decodeBase64ToBytes(b64)
  }
}

export async function sendSupportDirect({ topicLabel, message, contact = '', files = [] }) {
  const base = String(AI_CONFIG.proxyUrl || '').replace(/\/+$/, '')
  const url = `${base}/support`

  if (files.length > SUPPORT_LIMITS.FILES_MAX) {
    throw localError(`Вложений слишком много (макс. ${SUPPORT_LIMITS.FILES_MAX})`)
  }
  let total = 0
  for (const f of files) {
    const size = fileSizeOf(f.uri)
    if (size > SUPPORT_LIMITS.FILE_MAX_BYTES) {
      throw localError(`Файл «${f.name}» больше 10 МБ — уберите его или пришлите по почте`)
    }
    total += size
    if (total > SUPPORT_LIMITS.TOTAL_MAX_BYTES) {
      throw localError('Вложения слишком большие — суммарно до 16 МБ')
    }
  }

  const fields = [
    { name: 'topic', value: String(topicLabel || 'Другое') },
    { name: 'message', value: String(message || '') },
    { name: 'contact', value: String(contact || '') },
    { name: 'version', value: Constants?.expoConfig?.version || '' },
    { name: 'platform', value: Platform.OS === 'ios' ? 'iOS' : 'Android' },
  ]

  const parts = []
  const realNames = []
  for (let i = 0; i < files.length; i++) {
    const f = files[i]
    const bytes = await fileBytesOf(f.uri)
    realNames.push(String(f.name || '').slice(0, 120))
    parts.push({
      name: 'file',
      filename: asciiFilename(f.name, i),
      type: guessMimeFromName(f.name),
      bytes,
    })
  }
  if (realNames.length > 0) {
    fields.push({ name: 'filenames', value: JSON.stringify(realNames) })
  }

  const { body, contentType } = buildMultipartBody([...fields, ...parts])
  const headers = { 'Content-Type': contentType }
  if (AI_CONFIG.proxyUrl && AI_CONFIG.proxySecret) {
    headers['X-NB-Secret'] = AI_CONFIG.proxySecret
  }

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), SUPPORT_LIMITS.TIMEOUT_MS)
  let res
  try {
    res = await fetch(url, { method: 'POST', headers, body, signal: ctrl.signal })
  } catch (e) {
    const err = new Error('Сервер не отвечает — проверьте интернет')
    err.network = true
    throw err
  } finally {
    clearTimeout(timer)
  }

  const data = await res.json().catch(() => null)
  if (res.ok && data?.ok) {
    return {
      ok: true,
      filesSent: data.files_sent || 0,
      filesFailed: data.files_failed || 0,
    }
  }

  if (res.status === 503 && data?.error === 'support_not_configured') {
    return { notConfigured: true }
  }

  if (res.status === 400 || res.status === 413) {
    throw localError(data?.error || `Сервер отклонил обращение (${res.status})`)
  }
  throw new Error(data?.error || `Сервер ответил ошибкой ${res.status}`)
}
