// Мотивационный баннер «Отчётов»: цитата дня на карточке активной темы.
//
// История правок:
// — раньше здесь было фото мишки на скале с фиолетово-розовым закатом
//   (banner-bear.webp). На скрине Кати 03.12 («медвежонок отделился
//   от основной темы, сделай по другому как видишь») фото жило своей
//   палитрой поверх любой темы: в зелёной читалось чужим сиреневым
//   пятном, в plain-режиме («Классика» без эффектов) — совсем инородно,
//   а затемняющие градиенты поверх него уже дважды приходилось
//   подгонять под темы (25.11 и 28.11). Фото убрано, ассет удалён.
// — теперь баннер — карточка на NeonCard, тот же язык, что у всех
//   блоков «Отчётов» и «Главной»: тонкая градиентная кайма, градиентная
//   поверхность темы, в plain-режиме — плоская карточка с рамкой.
// — «медвежонок» остался, но в языке темы: справа — «след мишки»,
//   три лапки-шага, поднимающиеся вверх (мотив цитаты «маленькие шаги
//   приводят к большим результатам»); каждая дальше — меньше и бледнее,
//   шаги «растворяются» к большому результату. Цвет лапок — акцент
//   активной темы, цитата — цветом темы, сердечко — good-цветом.

import { Text, View } from 'react-native'
import { Heart, PawPrint } from 'lucide-react-native'
import { NeonCard } from '../ui/NeonCard'
import { useThemeColors } from '@/lib/use-theme'
import { withAlpha } from '@/lib/themes'

const QUOTE = 'Маленькие шаги приводят к большим результатам'

// След мишки: три лапки «шагами» вверх-вправо. Координаты рассчитаны
// под карточку minHeight 108 — лапки не вылезают за кайму (наклон
// иконки ±3px учтён: самая верхняя заканчивается на ~19px от верха)
const PAW_STEPS = [
  { size: 38, alpha: 0.3, bottom: 8, right: 42 },
  { size: 29, alpha: 0.2, bottom: 40, right: 22 },
  { size: 21, alpha: 0.13, bottom: 68, right: 6 },
]

export function MotivationBanner() {
  const c = useThemeColors()
  return (
    <NeonCard accessibilityLabel="Мотивационная цитата">
      {/* Цитата слева; правый отступ держит текст вне колонки лапок.
          minHeight — чтобы на широких экранах (цитата в одну строку)
          след мишки не обрезался: лапки стоят от нижнего края */}
      <View
        className="min-w-0 flex-row items-center"
        style={{ minHeight: 108, paddingVertical: 22, paddingLeft: 20, paddingRight: 92 }}
      >
        <View className="min-w-0 flex-row items-end">
          <Text
            maxFontSizeMultiplier={1.2}
            className="font-extrabold text-[20px] leading-snug tracking-tight text-bear-text"
          >
            {QUOTE}
          </Text>
          <View style={{ marginLeft: 6, marginBottom: 2 }}>
            <Heart size={18} color={c.good} fill={c.good} />
          </View>
        </View>
      </View>

      {/* След мишки — декор справа, касания и читалки не перехватывает */}
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: 84 }}
      >
        {PAW_STEPS.map(({ size, alpha, bottom, right }) => (
          <PawPrint
            key={size}
            size={size}
            color={withAlpha(c.accent, alpha)}
            strokeWidth={2.2}
            style={{ position: 'absolute', bottom, right, transform: [{ rotate: '-20deg' }] }}
          />
        ))}
      </View>
    </NeonCard>
  )
}
