

import * as FileSystem from 'expo-file-system/legacy'
import * as Sharing from 'expo-sharing'
import { Share } from 'react-native'

const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

const dateFmt = (iso) => {
  const [y, m, d] = String(iso || '').split('-')
  return y ? `${d}.${m}.${y}` : ''
}

export function buildCsv(rows, mealName) {
  const head = 'Дата;Время;Приём;Продукт;Граммы;Ккал;Белки;Жиры;Углеводы'
  const lines = rows.map((r) =>
    [
      dateFmt(r.day),
      r.time,
      mealName(r.mealId),
      r.name,
      r.grams,
      r.kcal,
      r.p != null ? r.p : '',
      r.f != null ? r.f : '',
      r.c != null ? r.c : '',
    ]
      .map(esc)
      .join(';')
  )
  return [head, ...lines].join('\r\n')
}

export async function shareCsv(filename, csv) {
  const fileUri = `${FileSystem.cacheDirectory}${filename}`

  await FileSystem.writeAsStringAsync(fileUri, '\uFEFF' + csv, {
    encoding: FileSystem.EncodingType.UTF8,
  })
  if (!(await Sharing.isAvailableAsync())) {

    await Share.share({ title: filename, message: csv })
    try {
      await FileSystem.deleteAsync(fileUri, { idempotent: true })
    } catch {}
    return
  }
  await Sharing.shareAsync(fileUri, {
    mimeType: 'text/csv',
    dialogTitle: 'Экспорт дневника NutriBear',
    UTI: 'public.comma-separated-values-text',
  })

  try {
    await FileSystem.deleteAsync(fileUri, { idempotent: true })
  } catch {}
}
