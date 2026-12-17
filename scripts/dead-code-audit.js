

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

const allFiles = [...srcFiles, ...appFiles]
const scanFiles = [...allFiles, ...testFiles]
const rel = (p) => path.relative(ROOT, p)

const importsOf = new Map()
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
    else continue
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

const inbound = new Map(allFiles.map((f) => [f, 0]))
for (const f of allFiles) {
  for (const d of importsOf.get(f)) {
    if (inbound.has(d)) inbound.set(d, inbound.get(d) + 1)
  }
}

const orphans = srcFiles.filter((f) => (inbound.get(f) || 0) === 0)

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

    const insideUses = (code.match(new RegExp(`\\b${name}\\b`, 'g')) || []).length > 1
    if (!outsideProduct && !outsideTests && !insideUses) {
      unusedExports.push({ file: rel(f), name, kind: 'DEAD' })
    } else if (!outsideProduct && insideUses) {
      unusedExports.push({ file: rel(f), name, kind: 'WIDE' })
    }
  }
}

const allCode = allFiles.map((f) => importLines.get(f)).join('\n')
const unusedAssets = fs.existsSync(ASSETS)
  ? fs.readdirSync(ASSETS).filter((a) => !allCode.includes(a))
  : []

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
