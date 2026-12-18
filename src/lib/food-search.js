

const WORD_SPLIT = /[\s,;.!?()[\]«»"'№:/\\+-]+/

const STEM = 5

export function normalizeFoodText(s) {
  return (s || '').toLowerCase().replace(/ё/g, 'е')
}

function words(s) {
  return normalizeFoodText(s)
    .split(WORD_SPLIT)
    .filter(Boolean)
}

function commonPrefixLen(a, b) {
  const n = Math.min(a.length, b.length)
  let i = 0
  while (i < n && a[i] === b[i]) i++
  return i
}

function skeleton(w) {
  return w.replace(/[аеиоуыэюя]/g, '')
}

function wordMatch(nameWord, queryWord) {

  if (nameWord.includes(queryWord)) return true

  if (nameWord.slice(0, STEM) === queryWord.slice(0, STEM)) return true

  if (Math.abs(queryWord.length - nameWord.length) <= 1) {
    const common = commonPrefixLen(nameWord, queryWord)
    if (common >= STEM - 1) return true
    if (nameWord.length <= STEM && common >= nameWord.length - 1) return true
    const sn = skeleton(nameWord)
    if (sn.length >= 2 && sn === skeleton(queryWord)) return true
  }

  return false
}

export function foodMatchesQuery(name, query) {
  const qWords = words(query)
  if (!qWords.length) return true
  const nameWords = words(name)
  return qWords.every((w) => nameWords.some((nw) => wordMatch(nw, w)))
}

export function foodMatchesQueryAnyAlias(food, query) {
  if (!food) return false
  if (foodMatchesQuery(food.name, query)) return true
  return (food.al || []).some((a) => foodMatchesQuery(a, query))
}
