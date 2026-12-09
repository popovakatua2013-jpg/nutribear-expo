// Окно «Разбор недели от напарника» — Premium-функция этапа 2
// монетизации. Открывается строкой в карточке «Прогресс» (PlanScreen).
// Free — честный paywall с PremiumCard (активация по коду — окно само
// переключается на разбор). Premium — разбор считается по
// журналу дневника за ТЕКУЩУЮ неделю (week-review.js): ИИ-ответ выбранного
// медведя либо, без сети, офлайн-разбор по правилам — с честной подписью.
// Готовый разбор хранится в useWeekReviewStore — повторное открытие
// бесплатное, «Обновить» пересчитывает.

import { useMemo, useRef, useState } from 'react'
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { RefreshCw, Sparkles } from 'lucide-react-native'
import ModalClose from '../ui/ModalClose'
import { tapGuard } from '@/lib/tap-guard'
import { macroNormsFor } from '@/lib/data/bju'
import {
  generateWeekReview,
  weekDayKeys,
  weekFoodStats,
} from '@/lib/week-review'
import { useProStore } from '@/store/useProStore'
import { useFoodStore } from '@/store/useFoodStore'
import { useGoalsStore } from '@/store/useGoalsStore'
import { useProfileStore } from '@/store/useProfileStore'
import { useWeekReviewStore } from '@/store/useWeekReviewStore'
import { diaryAgeDays } from '@/lib/data/reports'
import { useHistoryStore } from '@/store/useHistoryStore'
import { weekKeyOf } from '@/store/useMealPlanStore'
import { useToast } from '../ui/Toast'
import { PremiumCard } from '@/components/more/PremiumCard'
import { usePlanPalette } from './planPalette'
import { spacing, radius, F, type } from '@/features/workouts/theme'

export function WeekReviewModal({ open, onClose }) {
  const { P } = usePlanPalette()
  const styles = makeStyles(P)
  // Пиксельный лимит высоты шторки: процентные maxHeight внутри Modal
  // на Android местами игнорируются — шторка растягивалась по
  // контенту, overflow hidden резал низ, а ScrollView считал, что
  // листать нечего (скрин Кати 06.12: «не видно кнопки и не листает,
  // чтобы прочесть до конца»). Пиксели работают одинаково везде
  const { height: winH } = useWindowDimensions()
  const { toast } = useToast()
  const pro = useProStore((s) => s.pro)
  const history = useFoodStore((s) => s.history)
  const kcalGoal = useGoalsStore((s) => s.goals.kcal)
  const macroNorms = useGoalsStore((s) => s.goals.macroNorms)
  const name = useProfileStore((s) => s.name)
  const sex = useProfileStore((s) => s.sex)
  const weightKg = useProfileStore((s) => s.weightKg)
  const goalId = useFoodStore((s) => s.goal)
  const setReview = useWeekReviewStore((s) => s.setReview)
  const [busy, setBusy] = useState(false)
  const reviewOnce = useRef(tapGuard()).current

  // Текущая неделя (Пн–Вс) и её разбор, если уже считали
  const weekNow = useMemo(() => weekKeyOf(new Date()), [])
  const dayKeys = useMemo(() => weekDayKeys(new Date()), [])
  const review = useWeekReviewStore((s) => s.reviews[weekNow])

  // Статистика недели из журнала дневника — считается при открытии.
  // Рядом — возраст дневника: «N из 7 дней» — про ЭТУ неделю, а не про
  // весь дневник (скрин Кати 08.12: на второй день недели она прочитала
  // «Записи еды есть за 2 из 7 дней» как «веду дневник всего 2 дня»)
  const stats = useMemo(() => weekFoodStats(history, dayKeys), [history, dayKeys])
  const diaryAge = useMemo(
    () => diaryAgeDays(useHistoryStore.getState().days),
    []
  )

  // Нормы для разбора: свои из целей (0 = авто) или авто — те же доли,
  // что в плане онбординга и сводке дня (macroNormsFor); вес — для
  // потолка белка 2,2 г/кг в авто-нормах
  const norms = useMemo(() => {
    const auto = macroNormsFor(kcalGoal, goalId, weightKg)
    const n = macroNorms || {}
    return {
      p: n.p > 0 ? n.p : auto.p,
      f: n.f > 0 ? n.f : auto.f,
      c: n.c > 0 ? n.c : auto.c,
    }
  }, [kcalGoal, macroNorms, goalId, weightKg])

  const GOAL_LABEL = { lose: 'похудеть', cut: 'подсушиться', maintain: 'удержать вес', gain: 'набрать вес' }

  const run = () => {
    if (busy) return
    if (stats.loggedDays < 2) {
      toast({
        title: 'Мало данных',
        description: 'Запишите еду хотя бы за 2 дня недели — и разбор будет честным',
      })
      return
    }
    reviewOnce(() => {
      setBusy(true)
      generateWeekReview({
        name,
        sex,
        goal: GOAL_LABEL[goalId] || '',
        kcalGoal,
        norms,
        stats,
      })
        .then((res) => {
          setReview(weekNow, res.text, res.source)
          toast({
            title: res.source === 'ai' ? '🧸 Разбор недели готов' : '🧸 Разбор по правилам (без ИИ)',
            description:
              res.source === 'ai'
                ? `${res.text.length > 120 ? 'Напарник разобрал вашу неделю' : 'Готово'}`
                : 'Нет сети — разбор посчитан по правилам нутрициологии',
          })
          setBusy(false)
        })
        .catch((e) => {
          toast({ title: 'Не получилось', description: String(e?.message || 'Попробуйте ещё раз') })
          setBusy(false)
        })
    })
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { maxHeight: Math.round(winH * 0.86) }]} onPress={() => {}}>
          {/* Шапка закреплена, кнопка действия закреплена ВНИЗУ шторки
              (вне скролла — видна всегда, скрин Кати 06.12: «не видно
              кнопки»), между ними — скролл с содержимым. Прежний фикс
              02.12 (flexShrink у шторки и скролла) снова не сработал на
              её Android: кнопка уходила за низ окна и прочесть до конца
              было нечем. Плюс шторка больше не полагается на процентный
              maxHeight и скролл включён nestedScrollEnabled (Android) */}
          <View style={styles.sheetHead}>
            <View style={styles.iconTile}>
              <Sparkles size={16} color={P.accentText} />
            </View>
            <View style={styles.titleTexts}>
              <Text style={styles.title}>Разбор недели</Text>
              <Text style={styles.subtitle}>итоги и советы от вашего напарника</Text>
            </View>
            <ModalClose onPress={onClose} label="Закрыть разбор недели" />
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={{ gap: spacing.m, paddingBottom: 4 }}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
          >
            {!pro ? (
              <>
                <Text style={styles.paywallText}>
                  Напарник посмотрит ваш дневник за 7 дней: что получилось, где растёт
                  калорийность и какие 2–3 шага дадут результат на следующей неделе.
                </Text>
                <PremiumCard embedded />
              </>
            ) : review ? (
              <>
                <View style={styles.reviewCard}>
                  <Text style={styles.reviewText}>{review.text}</Text>
                </View>
                <Text style={styles.meta}>
                  {review.source === 'ai' ? 'Разбор от ИИ-напарника' : 'Разбор по правилам (без ИИ)'} ·{' '}
                  {new Date(review.at).toLocaleDateString('ru-RU')}
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.hint}>
                  {`Записи еды на этой неделе: ${stats.loggedDays} из 7 дней · дневник ведётся ${diaryAge}-й день. `}
                  Разбор посчитает среднюю калорийность, белок и подскажет, что улучшить на следующей неделе.
                </Text>
                <Text style={styles.note}>
                  {busy
                    ? 'Обычно 10–30 секунд. Без сети разбор посчитается по правилам'
                    : 'Данных мало (меньше 2 дней)? Запишите еду — и разбор будет честным'}
                </Text>
              </>
            )}
          </ScrollView>

          {/* Кнопка действия — закреплена под скроллом: длинный разбор
              больше не прячет её за низом окна (скрин Кати 06.12) */}
          {pro && (
            <Pressable
              onPress={run}
              disabled={busy}
              style={[styles.runBtn, busy && styles.runBtnBusy]}
              accessibilityRole="button"
              accessibilityLabel={
                busy
                  ? 'Медведь разбирает неделю'
                  : review
                    ? 'Обновить разбор недели'
                    : 'Разобрать неделю'
              }
            >
              {review && !busy ? (
                <RefreshCw size={14} color={P.accentInk} />
              ) : (
                <Sparkles size={14} color={P.accentInk} />
              )}
              <Text style={styles.runBtnText}>
                {busy ? 'Медведь разбирает неделю…' : review ? 'Обновить разбор' : 'Разобрать неделю'}
              </Text>
            </Pressable>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const makeStyles = (P) => ({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  sheet: {
    backgroundColor: P.tile,
    borderColor: P.line,
    borderWidth: 1,
    borderRadius: radius.screen,
    padding: spacing.xl,
    width: '88%',
    // Пиксельный maxHeight подмешивается снаружи (useWindowDimensions):
    // процентные высоты внутри Modal на Android нестабильны — шторка
    // растягивалась по контенту и резала низ (отзыв Кати 06.12:
    // «не видно кнопки и не листает, чтобы прочесть до конца»)
    // flexShrink + overflow hidden: при длинном контенте шторка сжимается
    // до maxHeight и внутренний ScrollView листается
    flexShrink: 1,
    overflow: 'hidden',
    gap: spacing.m,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconTile: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: P.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleTexts: { flex: 1, minWidth: 0 },
  title: { ...type.title, fontSize: 15.5, color: P.text },
  subtitle: { fontSize: 11.5, fontWeight: '400', fontFamily: F[400], color: P.text3, marginTop: 1 },
  xBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },

  // Paywall для free
  paywallText: { ...type.caption, color: P.text2, lineHeight: 18 },

  // Разбор (Premium): скролл сжимается до рамок шторки — высота
  // контента не ограничена вручную, листается всегда
  body: { flexShrink: 1 },
  reviewCard: {
    backgroundColor: P.card,
    borderColor: P.line,
    borderWidth: 1,
    borderRadius: radius.row,
    padding: spacing.m,
  },
  reviewText: {
    fontSize: 13.5,
    fontWeight: '400',
    fontFamily: F[400],
    color: P.text,
    lineHeight: 20,
  },
  meta: { ...type.caption, color: P.text3, textAlign: 'center' },
  hint: { ...type.caption, color: P.text2, lineHeight: 18 },
  runBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: P.accent,
    borderRadius: 999,
    height: 46,
    marginTop: spacing.s,
  },
  runBtnBusy: { opacity: 0.7 },
  runBtnText: { fontSize: 13.5, fontWeight: '800', fontFamily: F[800], color: P.accentInk },
  note: { ...type.caption, color: P.text3, textAlign: 'center' },
})
