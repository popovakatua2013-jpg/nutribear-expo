// Генератор партии кодов активации Premium NutriBear (месячный тариф).
// Аудит 12.12: выяснилось, что месячный тариф невозможно исполнить —
// все коды в promo-codes.js активируют план 'promo' (год). Эта партия —
// месячные коды: активируют план 'month' (31 день).
//
// Формат NB-XXXXX-XXXXX, алфавит без I/O/0/1 (не путаются при вводе),
// SHA-256 от нормализованной строки (без дефисов, верхний регистр) —
// именно эти хэши попадают в src/lib/promo-codes.js. Сами коды НИКОГДА
// не коммитятся: файл выдаётся владельцу отдельно.
//
// Запуск:  node scripts/gen-month-codes.js [кол-во] [партия]
// Результат: /home/z/my-project/download/NutriBear-коды-месяц-<партия>.txt
//            + хэши в stdout (для вставки в promo-codes.js)

const crypto = require('crypto')

// Тот же алфавит, что у партии 1 (без I/O/0/1 — не путаются при вводе)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

// Нормализация как в promo-codes.js: normalizePromoCode()
function normalize(code) {
  return String(code)
    .replace(/[\s\u00A0-\u2013\u2014-]/g, '')
    .toUpperCase()
}

function sha256Hex(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex')
}

function genCode() {
  const pick = () => ALPHABET[crypto.randomInt(ALPHABET.length)]
  const part = (n) => Array.from({ length: n }, pick).join('')
  return `NB-${part(5)}-${part(5)}`
}

const count = Number(process.argv[2] || 20)
const batch = process.argv[3] || '2'

const codes = new Set()
while (codes.size < count) codes.add(genCode())

const lines = []
lines.push('NutriBear — коды активации Premium, МЕСЯЧНЫЙ тариф (31 день)')
lines.push(`Партия ${batch}, сгенерирована ${new Date().toISOString().slice(0, 10)}`)
lines.push(`Количество: ${count}`)
lines.push('Выдавать покупателям месячного тарифа (299 ₽). Один код — один покупатель;')
lines.push('технически код многоразовый, поэтому не публикуйте его нигде.')
lines.push('')
for (const c of [...codes].sort()) lines.push(c)

const fs = require('fs')
const out = `/home/z/my-project/download/NutriBear-коды-месяц-партия${batch}.txt`
fs.writeFileSync(out, lines.join('\n') + '\n', 'utf8')

console.log('Файл с кодами:', out)
console.log('Хэши для src/lib/promo-codes.js (MONTH_CODE_HASHES):')
for (const c of [...codes].sort()) console.log(`  '${sha256Hex(normalize(c))}',`)
console.log(`\nСонтроль: сгенерировано ${codes.size} уникальных кодов.`)
