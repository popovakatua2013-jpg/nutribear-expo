

export function tapGuard(windowMs = 1200) {
  let last = 0
  return function run(fn) {
    const now = Date.now()
    if (now - last < windowMs) return false
    last = now
    fn()
    return true
  }
}
