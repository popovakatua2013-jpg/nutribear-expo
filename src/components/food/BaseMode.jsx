

import { useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native'
import { Cloud, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react-native'
import { FoodList } from './FoodList'
import { UserFoodForm } from './UserFoodForm'
import { FOODS } from '@/lib/data/foods'
import { foodMatchesQuery, foodMatchesQueryAnyAlias } from '@/lib/food-search'
import { toBuildItem } from '@/lib/data/to-item'
import { useUserFoodsStore } from '@/store/useUserFoodsStore'
import { searchOFFCached } from '@/store/useOffCacheStore'
import { useToast } from '../ui/Toast'
import { useThemeColors } from '@/lib/use-theme'

export function BaseMode({ mealId, onPick }) {
  const themeColors = useThemeColors()
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState(null)

  const [offResults, setOffResults] = useState([])
  const [offLoading, setOffLoading] = useState(false)
  const [offSearched, setOffSearched] = useState(false)
  const userFoods = useUserFoodsStore((s) => s.items)
  const removeUserFood = useUserFoodsStore((s) => s.remove)
  const { toast } = useToast()

  const q = query.trim().toLowerCase()

  const qKey = q
  const lastQRef = useState({ current: '' })[0]
  if (lastQRef.current !== qKey) {
    lastQRef.current = qKey
    if (offSearched || offResults.length || offLoading) {
      setOffResults([])
      setOffSearched(false)

    }
  }

  const mine = useMemo(
    () =>
      userFoods
        .filter((f) => !q || foodMatchesQueryAnyAlias(f, q))
        .map((f) => ({
          id: f.id,
          name: f.name,
          kcal100: f.kcal,
          emoji: f.emoji,
          p: f.p,
          f: f.f,
          c: f.c,
          fib: f.fib,
          sug: f.sug,
          defaultGrams: f.defaultGrams,
          pieceGrams: f.pieceGrams,
          source: 'user',
          sub: 'мой продукт',
        })),
    [userFoods, q]
  )

  const local = useMemo(
    () =>
      FOODS.filter(
        (f) =>
          (mealId.startsWith('custom-') || !q || f.tags.includes(mealId)) &&
          foodMatchesQueryAnyAlias(f, q)
      ).map((f) => toBuildItem(f)),
    [mealId, q]
  )

  const showOFFButton = q.length >= 2 && local.length + mine.length < 5 && !offSearched
  const showOFFResults = offSearched && offResults.length > 0

  async function runOFFSearch() {
    if (!q || offLoading) return
    setOffLoading(true)
    try {
      const items = await searchOFFCached(q)
      setOffResults(items)
      setOffSearched(true)
      if (items.length === 0) {
        toast({ title: 'В Open Food Facts не нашлось', description: `«${q}» — попробуйте иначе или добавьте свой продукт +` })
      } else {
        toast({ title: `Найдено в OFF: ${items.length}`, description: 'Кеш сохранён — повтор будет мгновенным' })
      }
    } catch {
      toast({ title: 'OFF недоступен', description: 'Проверьте сеть и попробуйте снова' })
    } finally {
      setOffLoading(false)
    }
  }

  return (
    <View style={{ flex: 1 }}>
      { }
      <View className="flex-row items-end gap-2">
        <View className="min-w-0 flex-1 flex-row items-center gap-2 border-b border-bear-line px-1 pb-1.5">
          <Search size={18} color={themeColors.dim} />
          <TextInput
            accessibilityLabel="Поиск блюда"
            placeholder="Найти блюдо…"
            placeholderTextColor={themeColors.dim}
            value={query}
            onChangeText={setQuery}
            className="min-w-0 flex-1 font-sans text-[17.5px] text-bear-text"
          />
        </View>
        <Pressable
          onPress={() => setFormOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Добавить свой продукт"
          className="h-[36px] w-[42px] shrink-0 items-center justify-center rounded-xl active:opacity-80"
          style={{ backgroundColor: themeColors.accent }}
        >
          <Plus size={20} color={themeColors.accentOn} />
        </Pressable>
      </View>

      { }
      {mine.length > 0 && (
        <View className="mt-3">
          <View className="flex-row items-center gap-1.5 px-1">
            <Star size={14} color={themeColors.warn} />
            <Text className="font-semibold text-[15px] uppercase tracking-wide text-bear-sub">
              {`Мои продукты · ${mine.length}`}
            </Text>
          </View>
          <View className="mt-1.5 gap-1">
            {mine.map((f) => (
              <View
                key={f.id}
                className="flex-row items-center gap-2 rounded-2xl bg-bear-accentFaint px-3 py-1.5"
              >
                <Pressable
                  onPress={() => onPick(f)}
                  accessibilityRole="button"
                  accessibilityLabel={`Добавить «${f.name}» (${f.kcal100} ккал на 100 г)`}
                  className="min-w-0 flex-1 flex-row items-center gap-2"
                >
                  <Text numberOfLines={1} className="min-w-0 flex-1 font-semibold text-[17px] text-bear-text">
                    {f.name}
                  </Text>
                  <Text className="shrink-0 font-sans text-[15px] text-bear-sub">
                    {f.kcal100} ккал/100 г
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setEditItem(f)}
                  accessibilityLabel={`Изменить продукт «${f.name}»`}
                  accessibilityRole="button"
                  hitSlop={6}
                  className="rounded p-1"
                >
                  <Pencil size={15} color={themeColors.dim} />
                </Pressable>
                <Pressable
                  onPress={() => {
                    removeUserFood(f.id)
                    toast({ title: '🗑 Продукт удалён', description: f.name })
                  }}
                  accessibilityLabel={`Удалить продукт «${f.name}»`}
                  accessibilityRole="button"
                  hitSlop={6}
                  className="rounded p-1"
                >
                  <Trash2 size={16} color={themeColors.sub2} />
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      )}

      <View className="mt-3 min-h-0 flex-1">
        <FoodList
          items={local}
          emptyText="Ничего не нашлось 🤷 Добавьте свой продукт кнопкой + или ищите в Open Food Facts ниже"
          onPick={onPick}
        />
      </View>

      { }
      {showOFFButton && (
        <Pressable
          onPress={runOFFSearch}
          disabled={offLoading}
          accessibilityRole="button"
          accessibilityLabel={`Искать «${q}» в Open Food Facts`}
          className="mt-2 flex-row items-center justify-center gap-2 rounded-2xl border border-bear-accentBorder bg-bear-accentFaint px-4 py-3 active:opacity-80"
        >
          {offLoading ? (
            <ActivityIndicator size="small" color={themeColors.accent} />
          ) : (
            <Cloud size={18} color={themeColors.accentSoft} />
          )}
          <Text className="font-semibold text-[15.5px] text-bear-accentSoft">
            {offLoading ? 'Ищем в Open Food Facts…' : `Искать «${q}» в Open Food Facts`}
          </Text>
        </Pressable>
      )}

      { }
      {showOFFResults && (
        <View className="mt-3">
          <View className="flex-row items-center gap-1.5 px-1">
            <Cloud size={14} color={themeColors.accentSoft} />
            <Text className="font-semibold text-[15px] uppercase tracking-wide text-bear-sub">
              {`Open Food Facts · ${offResults.length}`}
            </Text>
          </View>
          <View className="mt-1.5">
            <FoodList
              items={offResults.map((f) => toBuildItem(f))}
              onPick={onPick}
              emptyText=""
            />
          </View>
        </View>
      )}

      { }
      {offSearched && offResults.length === 0 && !offLoading && (
        <Text className="mt-2 px-1 text-center text-[14px] text-bear-sub2">
          В Open Food Facts «{q}» не нашлось. Добавьте свой продукт кнопкой +
        </Text>
      )}

      { }
      {(formOpen || editItem) && (
        <UserFoodForm
          open
          initial={editItem || undefined}
          onClose={() => {
            setFormOpen(false)
            setEditItem(null)
          }}
        />
      )}
    </View>
  )
}
