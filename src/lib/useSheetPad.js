// Единый нижний отступ низовых шторок (запрос Кати 07.12: «кнопка
// сохранить не доступна — закрывает шторка тел[ефона] — проверь этот
// момент везде»). Приложение рисует контент под системными панелями
// (edge-to-edge, targetSdk 36): полоса навигации Android ложится
// поверх нижних 12dp шторки — кнопка «Сохранить» становится
// недоступной. Отступ = 12dp дизайна + высота полосы навигации
// (insets.bottom). Если поле в шторке в фокусе и открыта клавиатура,
// useKeyboardGuard отдаёт отступ клавиатуры (он УЖЕ включает
// insets.bottom) — прибавляем те же 12dp и берём его целиком.
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export function useSheetPad(kbPadBottom = 0) {
  const insets = useSafeAreaInsets()
  return kbPadBottom > 0 ? kbPadBottom + 12 : 12 + (insets.bottom || 0)
}
