

import { Image, Pressable, Text, View } from 'react-native'
import { Check } from 'lucide-react-native'
import { ObShell } from './ObShell'
import { ConsentBlock, useAllConsent } from '../ConsentBlock'
import { useOnboardingStore } from '@/store/useOnboardingStore'

const BEAR = require('../../../../assets/images/bear.webp')

const CHIPS = [
  { id: 'lose', emoji: '🔥', label: 'Похудеть' },
  { id: 'cut', emoji: '⚡', label: 'Сушка' },
  { id: 'maintain', emoji: '⚖️', label: 'Поддерживать' },
  { id: 'gain', emoji: '💪', label: 'Набрать вес' },
]

const CHIP_ROWS = [CHIPS.slice(0, 2), CHIPS.slice(2, 4)]

export function WelcomeStep({ onNext }) {
  const goalId = useOnboardingStore((s) => s.answers.goalId)
  const patch = useOnboardingStore((s) => s.patchAnswers)
  const consentOk = useAllConsent()

  return (
    <ObShell
      title="NutriBear"
      onNext={onNext}
      nextDisabled={!goalId || !consentOk}
      nextLabel="Далее"
    >
      <View className="items-center pt-1">
        { }
        <View className="relative mt-2 h-28 w-40 items-center justify-center">
          { }
          <View
            className="absolute h-20 w-40 rounded-full"
            style={{ backgroundColor: 'rgba(124,92,252,0.26)' }}
          />
          <View
            className="absolute h-14 w-32 rounded-full"
            style={{ backgroundColor: 'rgba(139,108,255,0.26)' }}
          />
          <View className="h-24 w-24 overflow-hidden rounded-3xl bg-bear-overlay">
            <Image
              source={BEAR}
              accessibilityLabel="Медвежонок NutriBear"
              resizeMode="cover"
              style={{ width: '100%', height: '100%' }}
            />
          </View>
        </View>

        { }
        <Text className="mx-auto mt-1 max-w-[280px] text-center font-sans text-[17.5px] leading-relaxed text-bear-sub">
          Персональный план питания и тренировок под твои цели
        </Text>

        { }
        <View className="mt-4 w-full rounded-3xl border border-bear-line bg-bear-card p-4">
          <Text className="font-bold text-[17.5px] text-bear-sub2">Твоя цель</Text>
          <View className="mt-3 gap-2.5">
            {CHIP_ROWS.map((row, ri) => (
              <View key={ri} className="flex-row gap-2.5">
                {row.map((c) => (
                  <GoalChip
                    key={c.id}
                    chip={c}
                    active={goalId === c.id}
                    onPress={() => patch({ goalId: c.id })}
                  />
                ))}
              </View>
            ))}
          </View>
        </View>

        { }
        <View className="mt-3 w-full">
          <ConsentBlock />
        </View>

        { }
        {!goalId ? (
          <Text className="mt-2.5 text-center font-sans text-[14px] leading-snug text-bear-dim">
            Выберите цель — и пойдём дальше
          </Text>
        ) : !consentOk ? (
          <Text className="mt-2.5 text-center font-sans text-[14px] leading-snug text-bear-dim">
            Отметьте согласия — и пойдём дальше
          </Text>
        ) : null}
      </View>
    </ObShell>
  )
}

function GoalChip({ chip, active, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={chip.label}
      accessibilityState={{ selected: active }}
      className="min-w-0 flex-1"
    >
      <View
        className={`items-center rounded-2xl border px-1 pb-3 pt-3.5 ${
          active ? 'border-[#A45BFF] bg-[#A45BFF]/10' : 'border-bear-line bg-bear-overlay'
        }`}
      >
        {active ? (
          <View className="absolute right-1.5 top-1.5 h-[18px] w-[18px] items-center justify-center rounded-full bg-[#A45BFF]">
            <Check size={15} color="#FFFFFF" strokeWidth={3.2} />
          </View>
        ) : null}
        <Text className="text-[26px]">{chip.emoji}</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          className={`mt-1.5 text-center font-bold text-[15px] leading-[18px] ${
            active ? 'text-white' : 'text-bear-sub'
          }`}
        >
          {chip.label}
        </Text>
      </View>
    </Pressable>
  )
}
