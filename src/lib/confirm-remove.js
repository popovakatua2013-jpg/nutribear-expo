

import { Alert } from 'react-native'
import { formatNum } from './format'

export function confirmRemoveEntry({ removeEntry, mealId, entry, mealName, toast }) {
  Alert.alert(
    'Удалить запись?',
    `${entry.name} — ${
      entry.grams > 0 ? `${entry.grams} г · ` : ''
    }${formatNum(entry.kcal)} ккал${mealName ? ` · «${mealName}»` : ''}`,
    [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: () => {
          removeEntry(mealId, entry.id)
          if (toast)
            toast({
              title: '🗑 Запись удалена',
              description: `${entry.name} больше не в записях`,
            })
        },
      },
    ]
  )
}
