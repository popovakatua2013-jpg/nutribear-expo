

import * as FileSystem from 'expo-file-system/legacy'
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator'
import { makeId } from '@/lib/format'
import { useProgressPhotosStore } from '@/store/useProgressPhotosStore'

const DIR = `${FileSystem.documentDirectory}progress-photos`

export async function ensureDir() {
  const info = await FileSystem.getInfoAsync(DIR)
  if (!info.exists) await FileSystem.makeDirectoryAsync(DIR, { intermediates: true })
}

export async function savePhoto(sourceUri) {
  await ensureDir()
  const small = await manipulateAsync(
    sourceUri,
    [{ resize: { width: 720 } }],
    { compress: 0.7, format: SaveFormat.JPEG }
  )
  const dest = `${DIR}/photo-${Date.now()}-${Math.round(Math.random() * 1e6)}.jpg`
  await FileSystem.copyAsync({ from: small.uri, to: dest })
  try {
    await FileSystem.deleteAsync(small.uri, { idempotent: true })
  } catch {}
  return dest
}

export async function deletePhotoFile(uri) {
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true })
  } catch {}
}

const RECIPE_DIR = `${FileSystem.documentDirectory}recipe-photos`

export async function saveRecipePhoto(sourceUri) {
  const info = await FileSystem.getInfoAsync(RECIPE_DIR)
  if (!info.exists) await FileSystem.makeDirectoryAsync(RECIPE_DIR, { intermediates: true })
  const small = await manipulateAsync(
    sourceUri,
    [{ resize: { width: 540 } }],
    { compress: 0.7, format: SaveFormat.JPEG }
  )
  const dest = `${RECIPE_DIR}/recipe-${Date.now()}-${Math.round(Math.random() * 1e6)}.jpg`
  await FileSystem.copyAsync({ from: small.uri, to: dest })
  try {
    await FileSystem.deleteAsync(small.uri, { idempotent: true })
  } catch {}
  return dest
}

export async function wipePhotoDir() {
  try {
    await FileSystem.deleteAsync(DIR, { idempotent: true })
  } catch {}
}

const BACKUP_WIDTH = 540
const BACKUP_MAX = 24

export async function collectPhotosForBackup(items) {
  const out = []
  for (const p of (items || []).slice(0, BACKUP_MAX)) {
    if (!p?.uri) continue
    try {
      const small = await manipulateAsync(
        p.uri,
        [{ resize: { width: BACKUP_WIDTH } }],
        { compress: 0.5, format: SaveFormat.JPEG }
      )
      const data = await FileSystem.readAsStringAsync(small.uri, {
        encoding: FileSystem.EncodingType.Base64,
      })
      try {
        await FileSystem.deleteAsync(small.uri, { idempotent: true })
      } catch {}
      out.push({ id: p.id, date: p.date, data })
    } catch {

    }
  }
  return out
}

let restoreInFlight = null

export function restorePhotos(list) {
  if (restoreInFlight) return restoreInFlight
  restoreInFlight = doRestorePhotos(list).finally(() => {
    restoreInFlight = null
  })
  return restoreInFlight
}

async function doRestorePhotos(list) {
  if (!Array.isArray(list)) return
  await ensureDir()
  const items = []
  for (const p of list) {
    if (!p || typeof p !== 'object' || typeof p.data !== 'string' || !p.data) continue
    const uri = `${DIR}/photo-${Date.now()}-${makeId()}.jpg`
    try {
      await FileSystem.writeAsStringAsync(uri, p.data, {
        encoding: FileSystem.EncodingType.Base64,
      })
      items.push({
        id: String(p.id || makeId()),
        date: typeof p.date === 'string' && p.date ? p.date : new Date().toISOString(),
        uri,
      })
    } catch {}
  }

  for (const p of useProgressPhotosStore.getState().items) {
    await deletePhotoFile(p.uri)
  }
  useProgressPhotosStore.setState({ items })
}
