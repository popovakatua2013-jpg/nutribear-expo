

import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { ArrowDownRight, ArrowUpRight, Wheat } from 'lucide-react-native'
import { deltaDisplay, diaryAgeDays, nutrientTotals, nutrientsByDay } from '@/lib/data/reports'
import { FIBER_NORM } from '@/lib/data/nutrition'
import { macroNormsFor, nutrientStatus } from '@/lib/data/bju'
import { dayKeyOf, useHistoryStore } from '@/store/useHistoryStore'
import { useFoodStore } from '@/store/useFoodStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useProfileStore } from '@/store/useProfileStore'
import { BodyChip } from '../../ui/BodyChip'
import { NeonCard } from '../../ui/NeonCard'
import { GradientTile } from '../../ui/GradientTile'
import { NutrientInfoModal } from '../../food/NutrientInfoModal'
import { useThemeColors } from '@/lib/use-theme'

const round1 = (v) => Math.round(v * 10) / 10

const STATS = [
  { key: 'p', label: 'Белки', token: 'nutP' },
  { key: 'f', label: 'Жиры', token: 'nutF' },
  { key: 'c', label: 'Углеводы', token: 'nutC' },
  { key: 'fib', label: 'Клетчатка', token: 'nutFib' },
]
const NUTRIENT_KEYS = ['p', 'f', 'c', 'fib']

function tileStatus(avg, goal, recorded) {
  const st = nutrientStatus(avg, goal)
  if (!st) return null
  if (st.tone === 'good') return { tone: st.tone, text: 'в пределах нормы' }
  const left = goal - avg
  const per = Math.round(Math.abs(left) * Math.max(0, recorded))
  if (st.tone === 'warn') {
    return { tone: 'warn', text: `не хватает ${Math.round(left)} г/день · ${per} г за период` }
  }
  return { tone: 'bad', text: `+${Math.round(-left)} г/день сверх нормы · +${per} г за период` }
}

function Stat({ label, color, value, sub, delta, status, onPress, a11y }) {
  const themeColors = useThemeColors()
  const Arrow = delta?.pct > 0 ? ArrowUpRight : delta?.pct < 0 ? ArrowDownRight : null
  const statusColor =
    status?.tone === 'warn' ? themeColors.warn
      : status?.tone === 'bad' ? themeColors.bad
        : themeColors.good
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}

      style={{ flex: 1, minWidth: 0 }}
      className="active:opacity-80"
    >
      <GradientTile radius={16} className="px-3 py-2.5">
        <View className="flex-row items-center gap-1.5">
          <View className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
          <Text numberOfLines={1} className="font-sans text-[15px] text-bear-sub">
            {label}
          </Text>
        </View>
        <Text numberOfLines={1} className="mt-1 font-extrabold text-[20px] leading-tight text-bear-text">
          {value}
        </Text>
        <Text numberOfLines={1} className="font-sans text-[14.5px] text-bear-dim">
          {sub}
        </Text>
        { }
        {status ? (
          <Text
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            maxFontSizeMultiplier={1.15}
            className="mt-1 font-semibold text-[13.5px] leading-tight"
            style={{ color: statusColor }}
          >
            {status.text}
          </Text>
        ) : null}
        { }
        {delta ? (
          <View className="mt-1 flex-row items-center gap-0.5">
            {Arrow ? <Arrow size={15} color={themeColors.dim} /> : null}
            <Text maxFontSizeMultiplier={1.15} className="font-sans text-[14.5px] text-bear-dim">
              {delta.kind === 'times'
                ? `${delta.text}, чем в прошлом периоде`
                : delta.kind === 'percent'
                  ? `${delta.text} к прошлому периоду`
                  : delta.text}
            </Text>
          </View>
        ) : null}
      </GradientTile>
    </Pressable>
  )
}

export function NutrientsCard({ days }) {
  const themeColors = useThemeColors()

  const savedDays = useHistoryStore((s) => s.days)
  const diaryAge = useMemo(() => diaryAgeDays(savedDays), [savedDays])
  const foodHistory = useFoodStore((s) => s.history)
  const goalId = useFoodStore((s) => s.goal)
  const goals = useGoalsStore((s) => s.goals)
  const weightKg = useProfileStore((s) => s.weightKg)
  const byDay = useMemo(() => nutrientsByDay(foodHistory), [foodHistory])
  const cur = useMemo(() => nutrientTotals(byDay, days, 0), [byDay, days])
  const prev = useMemo(() => nutrientTotals(byDay, days, days), [byDay, days])

  const prevDays = useMemo(() => {
    const out = { p: 0, f: 0, c: 0, fib: 0 }
    const now = new Date()
    for (let i = days; i < 2 * days; i++) {
      const d = new Date(now)
      d.setDate(d.getDate() - i)
      const row = byDay[dayKeyOf(d)]
      if (!row) continue
      for (const k of NUTRIENT_KEYS) if ((row[k] || 0) > 0) out[k] += 1
    }
    return out
  }, [byDay, days])

  const statDelta = (s) => {
    if (prev.recorded <= 0) return null
    return deltaDisplay(cur[s.key] / cur.recorded, prev[s.key] / prev.recorded, prevDays[s.key])
  }

  const norms = useMemo(() => {
    const auto = macroNormsFor(goals.kcal || 0, goalId, weightKg)
    const n = goals.macroNorms || {}
    return {
      p: n.p > 0 ? n.p : auto.p,
      f: n.f > 0 ? n.f : auto.f,
      c: n.c > 0 ? n.c : auto.c,
      fib: n.fib > 0 ? n.fib : auto.fib,
    }
  }, [goals.kcal, goals.macroNorms, goalId, weightKg])

  const [infoKey, setInfoKey] = useState(null)
  const infoNutrient = STATS.find((s) => s.key === infoKey)

  return (
    <NeonCard accessibilityLabel="Нутриенты за период" className="p-5">
      <View className="flex-row items-center justify-between gap-2">
        <View className="min-w-0 flex-row items-center gap-2">
          <BodyChip icon={<Wheat size={17} />} />
          <Text className="font-bold text-[20px] tracking-tight text-bear-text">
            Нутриенты
          </Text>
        </View>
        <View className="shrink-0 rounded-full bg-bear-accentFaint px-2.5 py-1.5">
          <Text className="font-semibold text-[15px] text-bear-soft">
            {`${cur.recorded} из ${days} дн. с едой`}
          </Text>
        </View>
      </View>
      <Text className="mt-0.5 font-sans text-[15px] leading-snug text-bear-sub">
        Из журнала питания · в среднем за день с записями · дневник ведётся {diaryAge}-й день · тап — подробнее
      </Text>

      {cur.recorded === 0 ? (
        <Text className="mt-3 font-sans text-[15px] leading-snug text-bear-dim">
          Записей еды за период нет — белки, жиры, углеводы и клетчатка появятся
          здесь, как только добавите еду за день
        </Text>
      ) : (
        <>
          <View className="mt-3 flex-row gap-2">
            {STATS.slice(0, 2).map((s) => {
              const avg = cur[s.key] / cur.recorded
              return (
                <Stat
                  key={s.key}
                  label={s.label}
                  color={themeColors[s.token]}
                  value={`${round1(avg)} г/день`}
                  sub={`${Math.round(cur[s.key])} г за период`}
                  delta={statDelta(s)}
                  status={tileStatus(avg, norms[s.key] || 0, cur.recorded)}
                  onPress={() => setInfoKey(s.key)}
                  a11y={`${s.label}: ${round1(avg)} грамм в день из ${norms[s.key]} — ${tileStatus(avg, norms[s.key] || 0, cur.recorded)?.text || ''}. Тап — подробности`}
                />
              )
            })}
          </View>
          <View className="mt-2 flex-row gap-2">
            {STATS.slice(2).map((s) => {
              const avg = cur[s.key] / cur.recorded
              return (
                <Stat
                  key={s.key}
                  label={s.label}
                  color={themeColors[s.token]}
                  value={`${round1(avg)} г/день`}
                  sub={
                    s.key === 'fib'
                      ? `норма ${FIBER_NORM} г/день · ${Math.round(cur[s.key])} г за период`
                      : `${Math.round(cur[s.key])} г за период`
                  }
                  delta={statDelta(s)}
                  status={tileStatus(avg, norms[s.key] || 0, cur.recorded)}
                  onPress={() => setInfoKey(s.key)}
                  a11y={`${s.label}: ${round1(avg)} грамм в день из ${norms[s.key]} — ${tileStatus(avg, norms[s.key] || 0, cur.recorded)?.text || ''}. Тап — подробности`}
                />
              )
            })}
          </View>
          {days > 60 ? (
            <Text className="mt-2.5 font-sans text-[15px] leading-snug text-bear-dim">
              Журнал питания хранит около 2 месяцев — самые старые дни
              90-дневного периода могут отсутствовать
            </Text>
          ) : null}
        </>
      )}

      { }
      <NutrientInfoModal
        visible={infoKey != null}
        onClose={() => setInfoKey(null)}
        nutrientKey={infoKey || 'p'}
        amount={infoNutrient && cur.recorded > 0 ? cur[infoNutrient.key] / cur.recorded : 0}
        goal={infoKey ? norms[infoKey] || 0 : 0}
        scope="period"
        period={{ recorded: cur.recorded, days }}
      />
    </NeonCard>
  )
}
