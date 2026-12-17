

export const AI_CONFIG = {

  baseUrl: process.env.EXPO_PUBLIC_AI_BASE_URL || 'https://api.proxyapi.ru/v1',

  apiKey: process.env.EXPO_PUBLIC_AI_KEY || '',
  model: process.env.EXPO_PUBLIC_AI_MODEL || 'gpt-4o-mini',
  voiceModel: process.env.EXPO_PUBLIC_AI_VOICE_MODEL || '',

  proxyUrl: process.env.EXPO_PUBLIC_AI_PROXY_URL || '',

  proxySecret: process.env.EXPO_PUBLIC_AI_PROXY_SECRET || '',
}
