// Аудит мёртвого кода (запрос Кати 03.12: «проверь на мертвый код, мусор»).
// 1) Файлы src/**, на которые не ссылается ни один импорт.
// 2) Экспортируемые символы lib/…, не используемые больше нигде.
// 3) Картинки-ассеты без единого упоминания.
// Вывод — только отчёт в stdout; решения о удалении принимает человек.

const fs = require('fs')
const path = require('path')

const ROOT = process.cwd()
const SRC = path.join(ROOT, 'src')
const APP = path.join(ROOT, 'app')
const ASSETS = path.join(ROOT, 'assets', 'images')

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (/\.jsx?$/.test(e.name)) out.push(p)
  }
  return out
}

const srcFiles = walk(SRC)
const appFiles = fs.existsSync(APP) ? walk(APP) : []
const testFiles = fs.existsSync(path.join(ROOT, '__tests__'))
  ? walk(path.join(ROOT, '__tests__'))
  : []
// Граф импортов — по src+app (продуктовый код), а ссылки на символы
// ищем и в тестах: экспорт, который жив только ради теста, удалять нельзя
const allFiles = [...srcFiles, ...appFiles]
const scanFiles = [...allFiles, ...testFiles]
const rel = (p) => path.relative(ROOT, p)

// ── граф импортов ────────────────────────────────────────────────────
const importsOf = new Map() // file -> Set(file)
const importLines = new Map()

for (const f of scanFiles) {
  const code = fs.readFileSync(f, 'utf8')
  const deps = new Set()
  const re = /(?:import[\s\S]*?from\s*|require\(\s*)['"]([^'"]+)['"]/g
  let m
  while ((m = re.exec(code))) {
    const spec = m[1]
    let target = null
    if (spec.startsWith('@/')) target = path.join(ROOT, 'src', spec.slice(2))
    else if (spec.startsWith('.')) target = path.resolve(path.dirname(f), spec)
    else continue // node_modules
    for (const cand of [
      target,
      `${target}.js`,
      `${target}.jsx`,
      `${target}.tsx`,
      path.join(target, 'index.js'),
      path.join(target, 'index.jsx'),
    ]) {
      if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
        deps.add(cand)
        break
      }
    }
  }
  importsOf.set(f, deps)
  importLines.set(f, code)
}

// ── 1. файлы без входящих ссылок (только из продуктового кода src+app:
// файл, который живёт лишь ради собственного теста, — тоже мёртвый) ────
const inbound = new Map(allFiles.map((f) => [f, 0]))
for (const f of allFiles) {
  for (const d of importsOf.get(f)) {
    if (inbound.has(d)) inbound.set(d, inbound.get(d) + 1)
  }
}

const orphans = srcFiles.filter((f) => (inbound.get(f) || 0) === 0)

// ── 2. неиспользуемые экспорты lib ───────────────────────────────────
// DEAD — символ не встречается нигде, кроме своего объявления (в том
// числе внутри своего файла): мёртвый код. WIDE — используется только
// внутри своего файла (экспорт шире нужного) или только тестами
// (экспорт ради регрессии — не трогаем)
const unusedExports = []
for (const f of srcFiles.filter((p) => p.includes(`${path.sep}lib${path.sep}`))) {
  const code = importLines.get(f)
  const names = []
  const re = /export\s+(?:async\s+)?(?:function|const|class)\s+([A-Za-z0-9_$]+)/g
  let m
  while ((m = re.exec(code))) names.push(m[1])
  for (const name of names) {
    const useRe = new RegExp(`\\b${name}\\b`)
    const outsideProduct = allFiles
      .filter((o) => o !== f)
      .some((o) => useRe.test(importLines.get(o)))
    const outsideTests = testFiles.some((o) => useRe.test(importLines.get(o)))
    // СЧЁТ вхождений в своём файле — ТОЛЬКО с флагом g: без него
    // String.match возвращает один матч и «использование внутри файла»
    // всегда false (потом все внутренние вызовы попадали в DEAD)
    const insideUses = (code.match(new RegExp(`\\b${name}\\b`, 'g')) || []).length > 1
    if (!outsideProduct && !outsideTests && !insideUses) {
      unusedExports.push({ file: rel(f), name, kind: 'DEAD' })
    } else if (!outsideProduct && insideUses) {
      unusedExports.push({ file: rel(f), name, kind: 'WIDE' })
    }
  }
}

// ── 3. ассеты без упоминаний ────────────────────────────────────────
const allCode = allFiles.map((f) => importLines.get(f)).join('\n')
const unusedAssets = fs.existsSync(ASSETS)
  ? fs.readdirSync(ASSETS).filter((a) => !allCode.includes(a))
  : []

// ── отчёт ───────────────────────────────────────────────────────────
console.log('=== 1. Файлы src без входящих импортов ===')
console.log(orphans.length ? orphans.map(rel).join('\n') : '(нет)')
console.log('\n=== 2. Экспорты lib: мёртвые (DEAD) и лишний export (WIDE) ===')
console.log(
  unusedExports.length
    ? unusedExports.map((u) => `${u.kind}  ${u.file} :: ${u.name}`).join('\n')
    : '(нет)'
)
console.log('\n=== 3. Ассеты без упоминаний в коде ===')
console.log(unusedAssets.length ? unusedAssets.join('\n') : '(нет)')
