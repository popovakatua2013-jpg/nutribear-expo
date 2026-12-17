

export function remainderOf(target, consumed, burned = 0, countBurned = false) {
  if (!target || target <= 0) return null
  const base = target - consumed
  return Math.round(countBurned ? base + burned : base)
}
