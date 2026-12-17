

import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ChevronLeft } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ShoppingListScreen } from '@/components/planner/ShoppingListScreen'

import { usePlanPalette } from '@/components/planner/planPalette'
import { spacing, F } from '@/features/workouts/theme'

const makeStyles = (P) => ({
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginHorizontal: spacing.xl,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  backText: { fontSize: 14, fontWeight: '700', fontFamily: F[700], color: P.accent },
})

export default function ShoppingPage() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { P } = usePlanPalette()
  const styles = makeStyles(P)

  return (
    <View style={{ flex: 1, backgroundColor: P.bg, paddingTop: insets.top }}>
      { }
      <Pressable
        onPress={() => router.back()}
        style={styles.back}
        accessibilityRole="button"
        accessibilityLabel="Назад к плану"
      >
        <ChevronLeft size={18} color={P.accent} />
        <Text style={styles.backText}>План</Text>
      </Pressable>
      <ShoppingListScreen />
    </View>
  )
}
