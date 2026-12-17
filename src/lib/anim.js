

import { LayoutAnimation, Platform, UIManager } from 'react-native'

let enabled = Platform.OS !== 'web'

if (enabled && Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true)
}

export function animateExpandCollapse() {
  if (!enabled) return
  LayoutAnimation.configureNext({
    duration: 240,
    update: { type: LayoutAnimation.Types.spring, springDamping: 0.85 },
    create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
    delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
  })
}
