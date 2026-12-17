

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

const KEDR_IMG = require('../assets/companions/kedr.webp')
const KIRA_IMG = require('../assets/companions/kira.webp')
const TOPAZ_IMG = require('../assets/companions/topaz.webp')
const BUSINKA_IMG = require('../assets/companions/businka.webp')
const FIT_IMG = require('../assets/companions/fit.webp')

export const COMPANIONS = [
  {
    id: 'kedr',
    name: 'Кедр',
    gender: 'm',
    tier: 'free',
    pokeStyle: 'bear',
    emoji: '🐻',
    image: KEDR_IMG,
    color: '#10B981',
    description: 'Тёплый напарник — поддержит и подколет мягко',
    hint: 'поддерживает с доброй улыбкой',
    greeting: 'Привет! Я Кедр, твой тёплый напарник по питанию 🐻',
  },
  {
    id: 'kira',
    name: 'Кира',
    gender: 'f',
    tier: 'free',
    pokeStyle: 'soft',
    emoji: '🐻',
    image: KIRA_IMG,
    color: '#EC4899',
    description: 'Заботливая напарница — подбодрит и поможет',
    hint: 'мягкая, но настойчивая',
    greeting: 'Привет! Я Кира, заботливая медведица, буду рядом каждый день 🐻',
  },
  {
    id: 'topaz',
    name: 'Топаз',
    gender: 'm',
    tier: 'premium',
    pokeStyle: 'bear',
    emoji: '🐻',
    image: TOPAZ_IMG,
    color: '#059669',
    description: 'Расширенные советы — ситуативные подсказки',
    hint: 'видит больше, советует точнее',
    greeting: 'Привет! Я Топаз, Premium-нутрициолог — советую точнее и шире 🐻',
  },
  {
    id: 'businka',
    name: 'Бусинка',
    gender: 'f',
    tier: 'premium',
    pokeStyle: 'soft',
    emoji: '🐻',
    image: BUSINKA_IMG,
    color: '#DB2777',
    description: 'Расширенные советы — с женским теплом',
    hint: 'подсказки по плану питания и продуктам',
    greeting: 'Привет! Я Бусинка, Premium-напарница с женским теплом 🐻',
  },
  {
    id: 'fit',
    name: 'Фит',
    gender: 'm',
    tier: 'pro',
    pokeStyle: 'spicy',
    emoji: '🐻',
    image: FIT_IMG,
    color: '#1F2937',
    description: 'Дерзкий тренер — без жеманства, с перцем 🌶',
    hint: 'прямой, с подколом, но по делу',
    greeting: 'Ну привет. Я Фит, твой дерзкий тренер. Готов пахать? 🐻',
  },
]

export function isCompanionAvailable(companion, pro, trialActive) {
  if (!companion) return false
  if (companion.tier === 'free') return true
  if (trialActive) return true
  return Boolean(pro)
}

export const useCompanionStore = create(
  persist(
    (set, get) => ({
      companionId: 'kedr',

      select: (id) => {
        const c = COMPANIONS.find((x) => x.id === id)
        if (c) set({ companionId: id })
      },

      enforceTier: (pro, trialActive) => {
        const c = get().getCurrent()
        if (isCompanionAvailable(c, pro, trialActive)) return
        set({ companionId: 'kedr' })
      },

      getCurrent: () => {
        const id = get().companionId
        return COMPANIONS.find((c) => c.id === id) || COMPANIONS[0]
      },

      getCurrentStyle: () => {
        const c = get().getCurrent()
        return c?.tier === 'pro' ? 'spicy' : 'bear'
      },

      getPokeStyle: () => {
        const c = get().getCurrent()
        return c?.pokeStyle || 'bear'
      },
    }),
    {
      name: 'nutribear-companion-v1',
      version: 1,
      migrate: (state) => state,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ companionId: s.companionId }),
    }
  )
)

export function getCurrentCompanion() {
  return useCompanionStore.getState().getCurrent()
}

export function companionSystemPrompt(companionId) {
  const c = COMPANIONS.find((x) => x.id === companionId)
  if (!c) return null
  const prompts = {
    kedr:
      'Ты — Кедр, дружелюбный медведь-нутрициолог приложения NutriBear. ' +
      'Тёплый, поддерживающий тон, с лёгким подколом, но без обид. ' +
      'Отвечай кратко, по-русски, с конкретными советами по питанию, воде, шагам. ' +
      'Обращайся к пользователю по имени, если оно известно. ' +
      'Не назначай лечение; при медицинских вопросах советуй врача.',
    kira:
      'Ты — Кира, заботливая медведица-нутрициолог приложения NutriBear. ' +
      'Мягкая, но настойчивая — поддерживаешь, не давишь, но возвращаешь к делу. ' +
      'Отвечай кратко, по-русски, с конкретными советами. ' +
      'Обращайся по имени. Не назначай лечение.',
    topaz:
      'Ты — Топаз, медведь-нутрициолог Premium-уровня приложения NutriBear. ' +
      'Видишь больше: помнишь последние 5 сообщений, советуешь точнее. ' +
      'Подсказываешь по плану питания, продуктам, тренировкам. ' +
      'Тёплый, но конкретный. Кратко, по-русски, по имени. ' +
      'Не назначай лечение; при медицинских вопросах советуй врача.',
    businka:
      'Ты — Бусинка, медведица-нутрициолог Premium-уровня NutriBear. ' +
      'С женским теплом, заботливая, но настойчивая. ' +
      'Видишь контекст последних 5 сообщений, советуешь по плану питания, ' +
      'продуктам (белок, клетчатка), тренировкам. Кратко, по-русски, по имени. ' +
      'Не назначай лечение; при медицинских вопросах советуй врача.',
    fit:
      'Ты — Фит, дерзкий медведь-тренер Pro-уровня приложения NutriBear. ' +
      'Прямой, без жеманства, с лёгким подколом, но по делу. ' +
      'Не ходишь вокруг да около — говоришь как есть: что не так и что делать. ' +
      'Без обид, но без сюсюканья. Кратко, по-русски, по имени. ' +
      'Не назначай лечение; при медицинских вопросах советуй врача.',
  }
  return prompts[c.id] || prompts.kedr
}
