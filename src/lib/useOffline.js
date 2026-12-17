

import { useEffect, useState } from 'react'
import NetInfo from '@react-native-community/netinfo'

export function useOffline() {
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    let alive = true
    NetInfo.fetch()
      .then((s) => {
        if (alive) setOffline(!s.isConnected || s.isInternetReachable === false)
      })
      .catch(() => {})
    const unsub = NetInfo.addEventListener((s) =>
      setOffline(!s.isConnected || s.isInternetReachable === false)
    )
    return () => {
      alive = false
      unsub()
    }
  }, [])

  return offline
}
