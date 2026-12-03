// Глобальный вибро-отклик на каждый тап (запрос Кати 03.12: «если человек
// поставил вибрацию в настройках, куда бы он ни тапнул — вода,
// тренировки, вес, завтрак, обед и т.д. — была вибрация»).
//
// Проблема: hapticFeedback() стоял точечно всего в 6 файлах (меню «Ещё»,
// тумблеры уведомлений, голодание, темы, приветствие) — вся остальная
// кнопочная поверхность (сотни Pressable: вода, еда, вес, тренировки,
// карточки, кольца) молчала, и настройка казалась нерабочей.
//
// Решение: один раз при старте подменяем Pressable из react-native на
// обёртку, которая перед пользовательским onPress вызывает
// hapticFeedback('light') — а он сам проверяет тумблер «Вибро-отклик»
// (выключен — приложение молчит) и на web он no-op. Экспорт Pressable в
// react-native — конфигурируемый геттер, Object.defineProperty подменяет
// его для ВСЕХ последующих обращений (Babel-interop читает свойство в
// момент использования), поэтому патч покрывает весь компонентный код.
// Внутренние компоненты самого react-native (Switch и т.п.) требуют
// Pressable относительным путём мимо index.js — не патчятся, как и надо.
// Там, где в обработчике уже был свой hapticFeedback, вибрация сработает
// дважды в один тап (light+light ощущается как один отклик) — не страшно.
// Тап определяется самим Pressable (onPress не срабатывает при свайпе
// списка или на disabled-кнопке) — ложных вибраций на скролле нет.

import { Platform } from 'react-native'
import { hapticFeedback } from './haptics'

let installed = false

export function installPressHaptics() {
  if (installed || Platform.OS === 'web') return
  installed = true
  try {
    const React = require('react')
    const RN = require('react-native')
    const Original = RN.Pressable
    if (!Original || Original.__nbHaptic) return

    const HapticPressable = React.forwardRef(function HapticPressable(props, ref) {
      const { onPress, ...rest } = props
      return React.createElement(
        Original,
        {
          ref,
          ...rest,
          // Вибро-отклик ДО пользовательского обработчика; ошибки
          // haptics не должны ломать нажатие (hapticFeedback уже
          // глушит промисы, здесь — страховка)
          onPress: (e) => {
            try { hapticFeedback('light') } catch {}
            if (onPress) onPress(e)
          },
        }
      )
    })
    HapticPressable.__nbHaptic = true
    HapticPressable.displayName = 'Pressable'

    Object.defineProperty(RN, 'Pressable', {
      value: HapticPressable,
      configurable: true,
      writable: true,
    })
  } catch (e) {
    // Патч — усиление, а не критичный путь: не установился —
    // работают точечные hapticFeedback в обработчиках
    console.warn('press-haptics не установлен:', e)
  }
}
