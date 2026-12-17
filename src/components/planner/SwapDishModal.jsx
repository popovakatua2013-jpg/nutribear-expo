

import { useMemo } from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import ModalClose from '../ui/ModalClose'

import { formatNum } from '@/lib/format'
import { swapCandidates, gramsForSameKcal } from '@/lib/data/swap'

import { spacing, radius, F, type } from '@/features/workouts/theme'
import { usePlanPalette } from './planPalette'

export function SwapDishModal({ item, onClose, onReplace }) {
  const colors = usePlanPalette().C
  const styles = makeStyles(colors)

  const list = useMemo(() => swapCandidates(item), [item])

  const open = !!item
  const kcal = Math.round(Number(item?.kcal) || 0)

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          { }
          <View style={styles.head}>
            <View style={styles.headTexts}>
              <Text style={styles.name} numberOfLines={1}>{item?.name || ''}</Text>
              <Text style={styles.sub} numberOfLines={1}>
                {formatNum(kcal)} ккал · похожие по ккал из базы
              </Text>
            </View>
            <ModalClose onPress={onClose} label="Закрыть окно замены" />
          </View>

          { }
          {list.length === 0 ? (
            <Text style={styles.empty}>
              Похожего в базе нет — можно убрать блюдо крестиком и добавить другое
            </Text>
          ) : (
            list.map((f) => {
              const grams = gramsForSameKcal(f.kcal, kcal)
              const kcalPortion = Math.round((f.kcal * grams) / 100)
              return (
                <Pressable
                  key={f.id}
                  style={styles.row}
                  onPress={() =>
                    onReplace({
                      name: f.name,
                      emoji: f.emoji,
                      grams,
                      kcal: kcalPortion,
                      kcal100: f.kcal,
                      p: f.p,
                      f: f.f,
                      c: f.c,
                      source: 'local',
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Заменить на ${f.name}: ${grams} грамм, ${formatNum(kcalPortion)} калорий`}
                >
                  <View style={styles.rowTexts}>
                    <Text style={styles.rowName} numberOfLines={1}>{f.name}</Text>
                    <Text style={styles.rowMeta} numberOfLines={1}>{f.kcal} ккал/100 г</Text>
                  </View>
                  <Text style={styles.rowPortion} numberOfLines={1}>
                    {grams} г · {formatNum(kcalPortion)} ккал
                  </Text>
                </Pressable>
              )
            })
          )}

          <Text style={styles.hint}>Порция подогнана под те же ккал, что у текущего блюда</Text>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const makeStyles = (colors) => ({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  sheet: {
    backgroundColor: colors.surface2, borderColor: colors.line, borderWidth: 1,
    borderRadius: radius.screen, padding: spacing.xl, width: '86%', gap: spacing.m,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  emoji: { fontSize: 20, width: 26, textAlign: 'center' },
  headTexts: { flex: 1, minWidth: 0 },
  name: { ...type.title, color: colors.text, fontSize: 15.5 },
  sub: { ...type.caption, color: colors.text3, marginTop: 1 },
  closeBtn: {
    width: 34, height: 34, borderRadius: 12, backgroundColor: colors.card,
    alignItems: 'center', justifyContent: 'center',
  },
  empty: { ...type.caption, color: colors.text2, textAlign: 'center', paddingVertical: spacing.s },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.s,
    backgroundColor: colors.card, borderColor: colors.line, borderWidth: 1,
    borderRadius: radius.row, paddingHorizontal: 12, paddingVertical: 10,
    minHeight: 46,
  },
  rowEmoji: { fontSize: 18, width: 24, textAlign: 'center' },
  rowTexts: { flex: 1, minWidth: 0 },
  rowName: { ...type.body, color: colors.text, fontWeight: '700', fontFamily: F[700], fontSize: 13.5 },
  rowMeta: { ...type.caption, color: colors.text3, marginTop: 1 },
  rowPortion: {
    fontSize: 12, fontWeight: '700', fontFamily: F[700], color: colors.accentText,
    fontVariant: ['tabular-nums'], flexShrink: 0,
  },
  hint: { ...type.caption, color: colors.text3, textAlign: 'center', marginTop: -spacing.xs },
})
