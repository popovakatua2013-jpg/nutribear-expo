// Карточка «Итоги недели» для шеринга: красивый слепок периода —
// мишка, средние калории, шаги, вода, сжигание и стрик. Кнопка
// «Поделиться» снимает карточку в PNG (react-native-view-shot) и
// открывает системное меню («Сохранить в файл», WhatsApp, Telegram…).
// Иконки показателей — из общего реестра lib/data/metrics.js
// («Сожжено» — Sparkles, как на графиках и карточках отчётов).

import { useRef, useState } from 'react'
import { Image, Modal, Pressable, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { captureRef } from 'react-native-view-shot'
import * as Sharing from 'expo-sharing'
import { ArrowDownRight, ArrowUpRight, BookOpen, Droplets, Flame, Footprints, Share2, Sparkles, Timer, X } from 'lucide-react-native'
import { formatNum, pluralDays } from '@/lib/format'
import { formatLiters, deltaDisplay, deltaTone } from '@/lib/data/reports'
import { METRICS } from '@/lib/data/metrics'
import { withAlpha } from '@/lib/themes'
import { useThemeColors } from '@/lib/use-theme'


const BEAR = require('../../../../assets/images/bear.webp')
const MAX = 1.25

function Stat({ Icon, color, value, label }) {
  return (
    <View className="min-w-0 flex-1 rounded-2xl bg-white/5 px-3 py-2.5">
      <View className="flex-row items-center gap-1.5">
        <Icon size={15} color={color} />
        <Text maxFontSizeMultiplier={MAX} className="font-sans text-[12px] text-white/60">
          {label}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={MAX}
        className="mt-1 font-extrabold text-[19px] leading-tight text-white"
      >
        {value}
      </Text>
    </View>
  )
}

export function WeeklyShareCard({ open, onClose, totals, prev, recorded, streak = 0, days = 7 }) {
  const themeColors = useThemeColors()
  const cardRef = useRef(null)
  const [busy, setBusy] = useState(false)

  const avgKcal = Math.round((totals?.kcal || 0) / Math.max(1, days))
  const title = days === 7 ? 'Итоги недели' : `Итоги за ${days} ${pluralDays(days)}`

  async function share() {
    if (busy || !cardRef.current) return
    setBusy(true)
    try {
      const uri = await captureRef(cardRef, { result: 'tmpfile', format: 'png', quality: 1 })
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'Итоги NutriBear',
        })
      }
    } catch {
      // шаринг недоступен или отменён — молча закрывать не будем
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/70 px-8">
        {/* Карточка для снятия в PNG */}
        <View
          ref={cardRef}
          collapsable={false}
          accessibilityLabel="Карточка итогов для поделиться"
          className="w-full overflow-hidden rounded-3xl border border-bear-line"
          style={{ backgroundColor: themeColors.card }}
        >
          <LinearGradient colors={[withAlpha(themeColors.accentBright, 0.18), withAlpha(themeColors.accent, 0.06), 'rgba(0,0,0,0)']} style={{ padding: 20 }}>
            {/* Шапка: мишка + бренд */}
            <View className="flex-row items-center gap-2.5">
              <View className="h-9 w-9 overflow-hidden rounded-full border border-bear-line bg-white/5">
                <Image source={BEAR} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-extrabold text-[17px] leading-tight text-white">NutriBear</Text>
                <Text className="font-sans text-[12px] text-white/50">дневник питания и активности</Text>
              </View>
              <View className="rounded-full bg-white/10 px-2.5 py-1">
                <Text maxFontSizeMultiplier={MAX} className="font-semibold text-[12px] text-white/70">
                  {days} {pluralDays(days)}
                </Text>
              </View>
            </View>

            {/* Заголовок периода */}
            <Text maxFontSizeMultiplier={MAX} className="mt-4 font-extrabold text-[25px] leading-tight tracking-tight text-white">
              {title} 🐻
            </Text>

            {/* Сетка показателей 2×2 */}
            <View className="mt-3.5 flex-row gap-2.5">
              <Stat Icon={Timer} color={themeColors.mKcal} value={formatNum(avgKcal)} label="ккал в день, в среднем" />
              <Stat Icon={Footprints} color={themeColors.mSteps} value={formatNum(totals?.steps || 0)} label="шагов за период" />
            </View>
            <View className="mt-2.5 flex-row gap-2.5">
              <Stat Icon={Droplets} color={themeColors.mWater} value={formatLiters(totals?.waterMl || 0)} label="воды выпито" />
              <Stat Icon={Sparkles} color={themeColors.mBurned} value={formatNum(totals?.burned || 0)} label="ккал сожжено" />
            </View>

            {/* Сравнение с прошлым периодом: только показатели, по которым
                есть данные ОБОИХ периодов — иначе Δ бессмысленна (отзыв
                Кати 03.12: «почему 100% при пустых данных?» — показатель,
                не записанный в текущем периоде, это не «−100%», а «нечего
                сравнивать»; тот же гейт, что у карточек «Отчётов»).
                Сон не в полосе: карточка сравнивает четыре больших показателя
                (шаги, калории, вода, сожжено), а суммарные часы сна за период
                в паре «+N%» читаются плохо — сон виден в истории и в окне сна */}
            {METRICS.some((m) => m.key !== 'sleepMin' && (prev?.[m.key] || 0) > 0 && (totals?.[m.key] || 0) > 0) ? (
              <View className="mt-2.5 rounded-2xl bg-white/5 px-3 py-2.5">
                <Text maxFontSizeMultiplier={MAX} className="font-sans text-[12px] text-white/50">
                  К прошлому периоду
                </Text>
                <View className="mt-1.5 flex-row flex-wrap gap-x-3 gap-y-1">
                  {METRICS.filter((m) => m.key !== 'sleepMin' && (prev?.[m.key] || 0) > 0 && (totals?.[m.key] || 0) > 0).map((m) => {
                    // Общее правило deltaDisplay (запрос Кати 05.12):
                    // рост выше +100% — «в N раза больше» вместо «+358%»
                    const delta = deltaDisplay(totals?.[m.key] || 0, prev?.[m.key] || 0)
                    const tone = deltaTone(delta.pct, m.invert, themeColors.dim, themeColors.good, themeColors.bad)
                    const Arrow = delta.pct > 0 ? ArrowUpRight : delta.pct < 0 ? ArrowDownRight : null
                    return (
                      <View key={m.key} className="flex-row items-center gap-1">
                        {Arrow ? <Arrow size={13} color={tone} /> : null}
                        <Text maxFontSizeMultiplier={MAX} className="font-semibold text-[12.5px]" style={{ color: tone }}>
                          {`${m.label.toLowerCase()} ${delta.text}`}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              </View>
            ) : null}

            {/* Стрик */}
            {streak > 0 ? (
              <View className="mt-2.5 flex-row items-center gap-1.5 self-start rounded-full bg-bear-accentFaint2 px-3 py-1.5">
                <Flame size={15} color={themeColors.warn} />
                <Text maxFontSizeMultiplier={MAX} className="font-bold text-[14px]" style={{ color: themeColors.warn }}>
                  {`${streak} ${pluralDays(streak)} подряд 🔥`}
                </Text>
              </View>
            ) : null}

            {/* Дисциплина: сколько дней ПЕРИОДА велся дневник. «недели»
                вместо безликого «дней» — вопрос Кати 09.12: «ведётся
                25 дней, а дней с записями почему 7 из 7?» — она читала
                «7 из 7» как счётчик всего дневника, хотя это окно
                карточки (неделя). Теперь окно названо прямо: у недельной
                карточки — «дней недели с записями», у 30/90 — «дней
                периода с записями»; общая ведённость дневника — рядом,
                в чипе серии «N дней подряд» */}
            {recorded != null ? (
              <View className="mt-2 flex-row items-center gap-1.5 self-start rounded-full bg-bear-accentFaint2 px-3 py-1.5">
                <BookOpen size={15} color={themeColors.link} />
                <Text maxFontSizeMultiplier={MAX} className="font-bold text-[14px] text-bear-link">
                  {`дней ${days === 7 ? 'недели' : 'периода'} с записями: ${recorded} из ${days}`}
                </Text>
              </View>
            ) : null}

            {/* Подвал карточки */}
            <Text className="mt-4 font-sans text-[11.5px] text-white/40">
              Данные хранятся только на устройстве · NutriBear
            </Text>
          </LinearGradient>
        </View>

        {/* Кнопки под карточкой (в PNG не попадают) */}
        <Pressable
          onPress={share}
          accessibilityRole="button"
          accessibilityLabel="Поделиться карточкой итогов"
          disabled={busy}
          className="mt-4 w-full overflow-hidden rounded-2xl active:opacity-80"
        >
          <LinearGradient start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} colors={[themeColors.accentBright, themeColors.accent, themeColors.accentBright]}>
            <View className="flex-row items-center justify-center gap-2 py-3.5">
              <Share2 size={19} color={themeColors.accentOn} />
              <Text className="font-bold text-[18px]" style={{ color: themeColors.accentOn }}>
                {busy ? 'Готовим…' : 'Поделиться'}
              </Text>
            </View>
          </LinearGradient>
        </Pressable>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Закрыть карточку итогов"
          className="mt-1 w-full items-center py-3"
        >
          <View className="flex-row items-center gap-1.5">
            <X size={17} color={themeColors.dim} />
            <Text className="font-semibold text-[15.5px] text-bear-sub">Закрыть</Text>
          </View>
        </Pressable>
      </View>
    </Modal>
  )
}
