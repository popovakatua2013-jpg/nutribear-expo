

import { Pressable } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Mail } from 'lucide-react-native'
import { router } from 'expo-router'
import { useThemeColors } from '@/lib/use-theme'

export function AiChat() {

  const c = useThemeColors()
  return (
    <Pressable
      onPress={() => router.push('/ai-chat')}
      accessibilityLabel="Открыть ИИ-чат"
      accessibilityRole="button"
      className="absolute bottom-6 right-4 active:opacity-80"
      style={{
        width: 60,
        height: 60,
        elevation: 6,
        shadowColor: c.accent,
        shadowOpacity: 0.55,
        shadowRadius: 12,
      }}
    >
      { }
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        colors={[c.accentBright, c.accent]}
        style={{
          width: 60,
          height: 60,
          borderRadius: 30,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Mail size={28} color="#FFFFFF" strokeWidth={2.2} />
      </LinearGradient>
    </Pressable>
  )
}
