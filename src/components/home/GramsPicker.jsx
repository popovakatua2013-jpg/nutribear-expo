

import { Text, TextInput, View } from 'react-native'
import { QUICK_GRAMS, PIECE_COUNTS } from '@/lib/data/foods'
import { spoonsFor } from '@/lib/data/spoons'
import { piecesFor, pieceWord } from '@/lib/data/pieces'
import { kcalForPortion } from '@/lib/data/foods'
import { formatNum } from '@/lib/format'
import { useThemeColors } from '@/lib/use-theme'

const SPOON_OPTIONS = [
  { label: '1 ч.л.', mult: 1 },
  { label: '2 ч.л.', mult: 2 },
  { label: '1 ст.л.', tbsp: true, mult: 1 },
  { label: '2 ст.л.', tbsp: true, mult: 2 },
]

export function GramsPicker({ grams, onChange, food }) {
  const themeColors = useThemeColors()
  const gramsNum = Math.round(Number(grams) || 0)

  const sp = spoonsFor(food)

  const piece = piecesFor(food)

  return (
    <View>
      <Text className="font-medium text-[16.5px] text-bear-sub">Сколько съедите (граммы)?</Text>
      <View className="mt-1.5 flex-row items-center gap-2">
        <TextInput
          accessibilityLabel="Граммовка"
          keyboardType="number-pad"
          maxLength={4}
          value={String(grams)}
          onChangeText={onChange}
          className="flex-1 rounded-2xl border border-bear-line bg-bear-overlay px-3 py-2.5 text-center font-bold text-[24px] text-bear-text"
        />
        <Text className="font-sans text-[22px] text-bear-sub">г</Text>
      </View>

      { }
      {piece ? (
        <>
          <View className="mt-2 flex-row flex-wrap gap-1.5">
            {PIECE_COUNTS.map((n) => {
              const g = piece.grams * n
              const label = `${n} ${pieceWord(n, piece.w)}`
              return (
                <Text
                  key={n}
                  onPress={() => onChange(String(g))}
                  accessibilityRole="button"
                  accessibilityLabel={`${label} — примерно ${g} граммов`}
                  className={`rounded-full px-3 py-1.5 font-semibold text-[16px] ${
                    gramsNum === g ? '' : 'bg-bear-overlay text-bear-sub'
                  }`}
                  style={
                    gramsNum === g
                      ? { backgroundColor: themeColors.accent, color: themeColors.accentOn }
                      : null
                  }
                >
                  {label}
                </Text>
              )
            })}
          </View>
          { }
          <Text
            maxFontSizeMultiplier={1.2}
            className="mt-1.5 font-sans text-[14.5px] text-bear-dim"
          >
            {`1 ${pieceWord(1, piece.w)} ≈ ${piece.grams} г · ≈${formatNum(kcalForPortion(food, piece.grams))} ккал`}
          </Text>
        </>
      ) : null}

      { }
      {sp ? (
        <>
          <View className="mt-2 flex-row flex-wrap gap-1.5">
            {SPOON_OPTIONS.map((o) => {
              const g = sp[o.tbsp ? 'tbsp' : 'tsp'] * o.mult
              return (
                <Text
                  key={o.label}
                  onPress={() => onChange(String(g))}
                  accessibilityRole="button"
                  accessibilityLabel={`${o.label} — примерно ${g} граммов`}
                  className={`rounded-full px-3 py-1.5 font-semibold text-[16px] ${
                    gramsNum === g ? '' : 'bg-bear-overlay text-bear-sub'
                  }`}
                  style={
                    gramsNum === g
                      ? { backgroundColor: themeColors.accent, color: themeColors.accentOn }
                      : null
                  }
                >
                  {o.label}
                </Text>
              )
            })}
          </View>
          { }
          <Text
            maxFontSizeMultiplier={1.2}
            className="mt-1.5 font-sans text-[14.5px] text-bear-dim"
          >
            {`1 ч.л. ≈ ${sp.tsp} г · ≈${formatNum(kcalForPortion(food, sp.tsp))} ккал · 1 ст.л. ≈ ${sp.tbsp} г · ≈${formatNum(kcalForPortion(food, sp.tbsp))} ккал`}
          </Text>
        </>
      ) : null}

      <View className="mt-2 flex-row flex-wrap gap-1.5">
        {QUICK_GRAMS.map((g) => (
          <PressPill key={g} g={g} active={gramsNum === g} onChange={onChange} />
        ))}
      </View>
    </View>
  )
}

function PressPill({ g, active, onChange }) {
  const themeColors = useThemeColors()
  return (
    <Text
      onPress={() => onChange(String(g))}
      accessibilityRole="button"
      className={`rounded-full px-3 py-1.5 font-semibold text-[16px] ${
        active ? '' : 'bg-bear-overlay text-bear-sub'
      }`}
      style={active ? { backgroundColor: themeColors.accent, color: themeColors.accentOn } : null}
    >
      {g} г
    </Text>
  )
}
