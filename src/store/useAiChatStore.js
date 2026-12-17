

import { create } from 'zustand'
import { COMPANIONS } from './useCompanionStore'

export const AI_GREETING = {
  role: 'assistant',
  content:
    'Привет! Я ИИ-помощник NutriBear 🐻 Спросите про питание, калории, воду или привычки — помогу!',
}

function greetingFor(companionId) {
  const c = COMPANIONS.find((x) => x.id === companionId) || COMPANIONS[0]
  return [{ role: 'assistant', greeting: true, content: c.greeting }]
}

export const useAiChatStore = create((set, get) => ({
  messages: [AI_GREETING],
  text: '',
  busy: false,

  companionId: null,

  conversation: 0,

  setMessages: (messages) => set({ messages }),
  setText: (text) => set({ text }),
  setBusy: (busy) => set({ busy }),

  append: (message) => set((s) => ({ messages: [...s.messages, message] })),

  resetFor: (companionId) =>
    set((s) => ({
      messages: greetingFor(companionId),
      text: '',
      busy: false,
      companionId,
      conversation: s.conversation + 1,
    })),

  reset: () => {
    const companionId = get().companionId
    set((s) => ({
      messages: companionId ? greetingFor(companionId) : [AI_GREETING],
      text: '',
      busy: false,
      conversation: s.conversation + 1,
    }))
  },
}))
