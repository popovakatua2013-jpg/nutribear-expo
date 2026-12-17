

const fs = require('fs')
const path = require('path')

const SRC = path.join(__dirname, '..', 'src')
const APP = path.join(__dirname, '..', 'app')

function listFiles(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name)
    const st = fs.statSync(p)
    if (st.isDirectory()) listFiles(p, acc)
    else if (/\.(jsx?|tsx?)$/.test(name)) acc.push(p)
  }
  return acc
}

function topLevelColorRefs(lines) {
  const hits = []
  let blockEnd = -1
  for (let i = 0; i < lines.length; i++) {
    if (i <= blockEnd) continue
    const l = lines[i]
    if (!l || l.startsWith('//') || l.startsWith('*') || l.startsWith('/*')) continue

    if (/^[^\s/*].*\bcolors\s*[.[]/.test(l)) hits.push({ line: i + 1, text: l.trim() })

    const m = l.match(/^const\s+\w+\s*=\s*\{\s*$/)
    if (m) {
      let end = -1
      for (let j = i + 1; j < lines.length; j++) {
        if (/^\}\s*,?\s*$/.test(lines[j])) { end = j; break }
      }
      if (end > i) {
        for (let j = i + 1; j < end; j++) {
          const t = lines[j]
          if (t.includes('colors.') || /\bcolors\s*\[/.test(t)) hits.push({ line: j + 1, text: t.trim() })
        }
        blockEnd = end
      }
    }
  }
  return hits
}

describe('модульные ссылки на colors (краш Property colors does not exist)', () => {
  const files = [...listFiles(SRC), ...listFiles(APP)]

  test('ни один верхнеуровневый блок не ссылается на colors без его определения в модуле', () => {
    const broken = []
    for (const f of files) {
      const lines = fs.readFileSync(f, 'utf8').split('\n')

      const defined = lines.some((l) =>
        /^import\s[^;]*\bcolors\b/.test(l) ||
        /^(const|let)\s[^=;{]*\bcolors\b/.test(l) ||
        /^(const|let)\s\{[^}]*\bcolors\b[^}]*\}\s*=/.test(l),
      )
      if (defined) continue
      for (const h of topLevelColorRefs(lines)) {
        broken.push(`${path.relative(path.join(__dirname, '..'), f)}:${h.line}: ${h.text.slice(0, 90)}`)
      }
    }
    expect(broken).toEqual([])
  })
})
