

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

function wordMatch(nameWord, queryWord) {

  if (nameWord.includes(queryWord)) return true

  return nameWord.slice(0, STEM) === queryWord.slice(0, STEM)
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
