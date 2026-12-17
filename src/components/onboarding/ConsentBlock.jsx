

import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Check } from 'lucide-react-native'
import { useOnboardingStore } from '@/store/useOnboardingStore'
import { LegalDocModal } from '@/components/more/LegalDocModal'
import { useThemeColors } from '@/lib/use-theme'

const CONSENTS = [
  {
    key: 'pd',
    label: 'Персональные данные — имя, рост, вес, дневник',
  },
  {
    key: 'health',
    label: 'Здоровье — цикл и шаги, только на устройстве',
  },
  {
    key: 'crossBorder',
    label: 'ИИ-чат и фото — зарубежные сервисы (Cloudflare, OpenAI)',
  },
  {
    key: 'policy',
    label: 'Принимаю условия и Политику',
  },
]

function DocLink({ onPress, children }) {
  const themeColors = useThemeColors()
  return (
    <Text
      onPress={onPress}
      accessibilityRole="link"
      style={{ color: themeColors.link, textDecorationLine: 'underline' }}
    >
      {children}
    </Text>
  )
}

function ConsentRow({ checked, onToggle, label, last }) {
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !!checked }}
      accessibilityLabel={label}
      className={`flex-row items-start gap-2 py-1 active:opacity-80 ${last ? '' : 'mb-0.5'}`}
    >
      <View
        className="h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border-2"
        style={{
          borderColor: checked ? '#4D7CFE' : 'rgba(255,255,255,0.28)',
          backgroundColor: checked ? 'rgba(77,124,254,0.18)' : 'transparent',
        }}
      >
        {checked ? <Check size={11} color="#8FA7FF" strokeWidth={3.2} /> : null}
      </View>
      <Text
        maxFontSizeMultiplier={1.2}
        className="min-w-0 flex-1 font-sans text-[12px] leading-[15px] text-bear-dim"
      >
        {label}
      </Text>
    </Pressable>
  )
}

export function ConsentBlock() {
  const consent = useOnboardingStore((s) => s.consent)
  const toggleConsent = useOnboardingStore((s) => s.toggleConsent)

  const [doc, setDoc] = useState(null)

  return (

    <View className="w-full px-0.5">
      {CONSENTS.map((c, i) => (
        <ConsentRow
          key={c.key}
          checked={consent?.[c.key]}
          onToggle={() => toggleConsent(c.key)}
          label={c.label}
          last={i === CONSENTS.length - 1}
        />
      ))}

      { }
      <Text
        maxFontSizeMultiplier={1.25}
        className="mt-1 font-sans text-[11px] leading-[14px] text-bear-dim"
        style={{ marginLeft: 24 }}
      >
        <DocLink onPress={() => setDoc('privacy')}>
          Политика конфиденциальности
        </DocLink>
        {' · '}
        <DocLink onPress={() => setDoc('terms')}>Соглашение</DocLink>
      </Text>

      <LegalDocModal doc={doc} onClose={() => setDoc(null)} />
    </View>
  )
}

export function useAllConsent() {
  const consent = useOnboardingStore((s) => s.consent)
  return !!(consent?.pd && consent?.health && consent?.crossBorder && consent?.policy)
}
