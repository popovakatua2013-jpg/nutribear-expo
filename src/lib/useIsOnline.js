

import { useEffect, useState } from 'react'
import NetInfo from '@react-native-community/netinfo'

export function useIsOnline() {
  const [online, setOnline] = useState(true)

  useEffect(() => {
    const unsub = NetInfo.addEventListener((st) => {
      setOnline(!!st.isConnected && st.isInternetReachable !== false)
    })
    return () => unsub()
  }, [])

  return online
}
