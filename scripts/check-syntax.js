

const fs = require('fs')
const path = require('path')
const babel = require('@babel/core')

const EXT = ['.js', '.jsx', '.ts', '.tsx']
const ROOTS = ['src', 'app', 'scripts', '__tests__']

const SKIP_DIRS = new Set(['node_modules', '.expo', 'android', 'ios', '.git', 'build'])

function walk(dir, acc) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const full = path.join(dir, name)
    const st = fs.statSync(full)
    if (st.isDirectory()) {
      walk(full, acc)
    } else if (EXT.includes(path.extname(name).toLowerCase())) {
      acc.push(full)
    }
  }
  return acc
}

const args = process.argv.slice(2)
const files = args.length
  ? args
  : [

      ...fs
        .readdirSync('.')
        .filter(
          (n) =>
            EXT.includes(path.extname(n).toLowerCase()) &&
            fs.statSync(n).isFile()
        ),
      ...ROOTS.filter((r) => fs.existsSync(r)).flatMap((r) => walk(r, [])),
    ]

let failed = false

for (const f of files) {
  const full = path.resolve(f)
  try {
    babel.transformSync(fs.readFileSync(full, 'utf8'), {
      filename: full,
      presets: ['babel-preset-expo'],
      configFile: false,
      babelrc: false,
    })
    if (args.length) console.log(`OK   ${f}`)
  } catch (e) {
    failed = true
    console.error(`FAIL ${f}\n${e.message}`)
  }
}

if (!args.length) {
  console.log(`check-syntax: проверено файлов: ${files.length}, ошибок: ${failed ? 1 : 0}`)
}
process.exit(failed ? 1 : 0)
