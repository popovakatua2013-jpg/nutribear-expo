

import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useOnboardingStore } from '@/store/useOnboardingStore'
import { ObProgress } from './ob/ObProgress'
import { WelcomeStep } from './ob/WelcomeStep'
import { ProfileStep } from './ob/ProfileStep'
import { CompanionStep } from './ob/CompanionStep'
import { RevealStep } from './ob/RevealStep'
import { PermissionsStep } from './ob/PermissionsStep'

const STEPS = [WelcomeStep, ProfileStep, CompanionStep, RevealStep, PermissionsStep]

export function OnboardingFlow() {
  const insets = useSafeAreaInsets()
  const step = useOnboardingStore((s) => s.step)
  const setStep = useOnboardingStore((s) => s.setStep)
  const Current = STEPS[Math.min(step, STEPS.length - 1)]

  const onNext = () => setStep(Math.min(STEPS.length - 1, step + 1))
  const onBack = () => setStep(Math.max(0, step - 1))

  return (
    <View
      className="flex-1 bg-bear-bg"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <ObProgress current={step} total={STEPS.length} />
      <View key={step} className="flex-1">
        <Current onBack={onBack} onNext={onNext} />
      </View>
    </View>
  )
}
