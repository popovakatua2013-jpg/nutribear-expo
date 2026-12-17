

import { useState } from 'react'
import { Linking, Pressable, Text, TextInput, View } from 'react-native'
import { Check } from 'lucide-react-native'
import { PRO_PLANS, useProStore } from '@/store/useProStore'
import { PREMIUM_PERKS } from '@/lib/entitlements'
import { matchPromoCodePlan, PAY_PAGE_URL } from '@/lib/promo-codes'
import { useToast } from '@/components/ui/Toast'
import { useThemeColors } from '@/lib/use-theme'

export function premiumStatusValue(pro, plan) {
  if (!pro) return '299 ₽/мес'
  if (plan === 'trial') return 'триал 3 дня'
  if (plan === 'promo') return 'по коду'
  return 'активна'
}

function planLabel(plan) {
  if (plan === 'trial') return 'триал 3 дня'
  if (plan === 'month') return 'месяц — 299 ₽'
  if (plan === 'promo') return 'по коду активации — год'
  return 'год — 1 490 ₽'
}

export function PremiumCard({ embedded = false }) {
  const themeColors = useThemeColors()
  const pro = useProStore((s) => s.pro)
  const plan = useProStore((s) => s.plan)

  const trialUsedAt = useProStore((s) => s.trialUsedAt)
  const activate = useProStore((s) => s.activate)
  const deactivate = useProStore((s) => s.deactivate)
  const { toast } = useToast()
  const [code, setCode] = useState('')

  const [selPlan, setSelPlan] = useState('year')

  function pickPlan(id) {
    if (id === 'trial') {
      if (trialUsedAt) {
        toast({
          title: 'Триал уже использован',
          description: 'Триал даётся один раз — оформите месяц или год',
        })
        return
      }
      activate('trial')
      toast({
        title: '👑 Premium активирован',
        description: 'Триал 3 дня — все функции Premium без лимитов',
      })
      return
    }
    setSelPlan(id)
  }

  function checkout() {
    Linking.openURL(`${PAY_PAGE_URL}#plan=${selPlan}`).catch(() => {
      toast({
        title: 'Страница оплаты не открылась',
        description: 'Откройте в браузере: popovakatua2013-jpg.github.io/nutribear-expo',
      })
    })
  }

  function redeemCode() {
    const value = code.trim()
    if (!value) return
    const codePlan = matchPromoCodePlan(value)
    if (!codePlan) {
      toast({
        title: 'Код не подошёл',
        description: 'Проверьте код ещё раз — регистр, пробелы и дефисы не важны',
      })
      return
    }
    setCode('')
    if (codePlan === 'month') {
      activate('month')
      toast({
        title: '👑 Premium активирован',
        description: 'Код принят — месяц Premium без лимитов. Спасибо, что вы с нами!',
      })
    } else {
      activate('promo')
      toast({
        title: '👑 Premium активирован',
        description: 'Код принят — год Premium без лимитов. Спасибо, что вы с нами!',
      })
    }
  }

  function drop() {
    deactivate()
    toast({ title: 'Premium отключён', description: 'Вернулись на бесплатный тариф' })
  }

  const content = (
    <View className="gap-2" accessibilityLabel="Премиум">
      {pro ? (
        <>
          { }
          <View className="rounded-2xl border border-amber-400/25 bg-amber-400/10 px-3.5 py-3">
            <Text className="font-bold text-[15.5px] text-amber-300">
              👑 Premium активна
            </Text>
            <Text className="mt-1 font-sans text-[13.5px] leading-snug text-bear-sub">
              План: {planLabel(plan)}. Лимиты сняты: чат, фото и голос — без
              ограничений. Доступны вся история приёмов, комбо без лимита,
              темы оформления и экспорт отчётов в файл.
            </Text>
          </View>
          <Pressable
            onPress={drop}
            accessibilityRole="button"
            accessibilityLabel="Отключить Premium"
            className="items-center rounded-2xl border border-bear-line bg-bear-overlay py-3 active:bg-bear-overlay2"
          >
            <Text className="font-semibold text-[15.5px] text-bear-sub">
              Отключить Premium
            </Text>
          </Pressable>
        </>
      ) : (
        <>
          { }
          <View className="gap-1.5">
            {PREMIUM_PERKS.map((p) => (
              <View key={p.text} className="flex-row items-start gap-2.5 px-1 py-1">
                <Text className="text-[17px]">{p.icon}</Text>
                <View className="min-w-0 flex-1">
                  <Text className="font-semibold text-[14.5px] leading-snug text-bear-text">
                    {p.text}
                  </Text>
                  <Text className="mt-0.5 font-sans text-[12.5px] leading-snug text-bear-sub2">
                    {p.sub}
                  </Text>
                </View>
                <Check size={15} color={themeColors.good} strokeWidth={2.5} style={{ marginTop: 2 }} />
              </View>
            ))}
          </View>

          { }
          <View className="mt-1 gap-2">
            {PRO_PLANS.map((p) => {
              const selected = p.id === selPlan

              const trialUsed = p.id === 'trial' && Boolean(trialUsedAt)
              const noteShown = trialUsed ? 'Триал уже использован' : p.note
              return (
                <Pressable
                  key={p.id}
                  onPress={() => pickPlan(p.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: p.id !== 'trial' && selected, disabled: trialUsed }}
                  accessibilityLabel={
                    p.id === 'trial'
                      ? trialUsed
                        ? 'Триал уже использован'
                        : `Включить бесплатно: ${p.title} ${p.price}`
                      : `Выбрать тариф: ${p.title} ${p.price}`
                  }
                  className={`flex-row items-center justify-between rounded-2xl border px-3.5 py-3 active:opacity-80 ${
                    trialUsed
                      ? 'border-bear-line bg-bear-overlay opacity-60'
                      : p.id === 'trial'
                        ? 'border-bear-line bg-bear-overlay'
                        : selected
                          ? 'border-bear-accentBorder bg-bear-accentFaint'
                          : p.best
                            ? 'border-amber-400/40 bg-amber-400/10'
                            : 'border-bear-line bg-bear-overlay'
                  }`}
                >
                  <View className="min-w-0 flex-1">
                    <Text className="font-bold text-[15px] text-bear-text">{p.title}</Text>
                    {noteShown ? (
                      <Text className="mt-0.5 font-sans text-[12.5px] text-amber-300">{noteShown}</Text>
                    ) : null}
                  </View>
                  <Text className="ml-2 font-bold text-[15px] text-bear-text">{p.price}</Text>
                  {p.id !== 'trial' && selected ? (
                    <Check size={17} color={themeColors.accentBright} strokeWidth={2.6} />
                  ) : null}
                </Pressable>
              )
            })}
            { }
            <Pressable
              onPress={checkout}
              accessibilityRole="button"
              accessibilityLabel={
                selPlan === 'month'
                  ? 'Оформить Premium на месяц — 299 ₽ в месяц'
                  : 'Оформить Premium на год — 1 490 ₽ в год'
              }
              className="mt-0.5 items-center rounded-2xl border border-amber-400/40 bg-amber-400/10 py-3 active:opacity-80"
            >
              <Text className="font-extrabold text-[16px] text-amber-300">
                {selPlan === 'month' ? 'Оформить · месяц — 299 ₽' : 'Оформить · год — 1 490 ₽'}
              </Text>
            </Pressable>
          </View>

          { }
          <View className="mt-1 gap-2">
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder="Код активации"
              placeholderTextColor={themeColors.dim}
              autoCapitalize="characters"
              autoCorrect={false}
              accessibilityLabel="Ввод кода активации Premium"
              className="rounded-2xl border border-bear-line bg-bear-overlay px-3.5 py-3 text-[15px] text-bear-text"
            />
            <Pressable
              onPress={redeemCode}
              accessibilityRole="button"
              accessibilityLabel="Активировать код"
              className={`items-center rounded-2xl border border-amber-400/40 bg-amber-400/10 py-3 active:opacity-80 ${
                code.trim() ? '' : 'opacity-50'
              }`}
            >
              <Text className="font-semibold text-[15.5px] text-amber-300">
                Активировать код
              </Text>
            </Pressable>
          </View>
          <Text className="mt-0.5 px-1 font-sans text-[12px] leading-relaxed text-bear-dim">
            Тап по «Месяц» или «Год» выбирает тариф — переключить можно
            в любой момент. Кнопка «Оформить» откроет страницу оплаты —
            карта или СБП, выбранный тариф уже подсвечен. После оплаты
            код активации придёт на почту: введите его выше. Триал
            включается сразу, бесплатно.
          </Text>
        </>
      )}
    </View>
  )

  if (embedded) {
    return <View accessibilityLabel="Премиум">{content}</View>
  }

  return (
    <View
      accessibilityLabel="Премиум"
      className="rounded-3xl border border-bear-bodyLine bg-bear-bodyCard p-4"
    >
      {content}
    </View>
  )
}
