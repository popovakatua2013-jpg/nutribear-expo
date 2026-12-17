

import { useMemo } from 'react'
import { vars } from 'nativewind'
import { THEMES, resolveThemeId, themeToCssVars, DEFAULT_THEME_ID } from '@/lib/themes'
import { useUiPrefsStore } from '@/store/useUiPrefsStore'
import { useProStore } from '@/store/useProStore'

export function useThemeVars() {
  const themeId = useUiPrefsStore((s) => s.themeId)
  const pro = useProStore((s) => s.pro)
  return useMemo(() => {
    const theme = THEMES[resolveThemeId(themeId, pro) || DEFAULT_THEME_ID]
    return { theme, style: vars(themeToCssVars(theme)) }
  }, [themeId, pro])
}

export function useThemeColors() {
  const themeId = useUiPrefsStore((s) => s.themeId)
  const pro = useProStore((s) => s.pro)
  return useMemo(
    () => THEMES[resolveThemeId(themeId, pro) || DEFAULT_THEME_ID].colors,
    [themeId, pro]
  )
}

export function useThemePlain() {
  const themeId = useUiPrefsStore((s) => s.themeId)
  const pro = useProStore((s) => s.pro)
  return useMemo(
    () => Boolean(THEMES[resolveThemeId(themeId, pro) || DEFAULT_THEME_ID].plain),
    [themeId, pro]
  )
}
