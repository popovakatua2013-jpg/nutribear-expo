

const SUGAR = { tsp: 5, tbsp: 15 }
const GROATS = { tsp: 8, tbsp: 25 }
const FLOUR = { tsp: 8, tbsp: 25 }
const FLAKES = { tsp: 6, tbsp: 12 }
const COCOA = { tsp: 6, tbsp: 15 }
const STARCH = { tsp: 6, tbsp: 20 }
const GELATIN = { tsp: 5, tbsp: 15 }
const POWDER = { tsp: 5, tbsp: 15 }
const YEAST = { tsp: 4, tbsp: 12 }
const COFFEE = { tsp: 3, tbsp: 8 }
const BREADCRUMBS = { tsp: 6, tbsp: 18 }
const MILK_POWDER = { tsp: 6, tbsp: 20 }
const PROTEIN = { tsp: 10, tbsp: 30 }
const SEEDS = { tsp: 5, tbsp: 15 }

const BY_ID = {
  sugar: SUGAR,
  'xl-protein-powder': PROTEIN,
  'xl-cornflakes': FLAKES,
}

const RULES = [
  [/сахарная пудра|фруктоза/, SUGAR],
  [/сахар-песок|сахар тростниковый|сахар-рафинад|сахарный песок/, SUGAR],
  [/мука/, FLOUR],
  [/манка|манная/, GROATS],
  [/какао[- ]порошок/, COCOA],
  [/крахмал/, STARCH],
  [/желатин/, GELATIN],
  [/разрыхлитель/, POWDER],
  [/сода/, POWDER],
  [/дрожжи/, YEAST],
  [/кофе растворимый|растворимый кофе/, COFFEE],
  [/панировочн/, BREADCRUMBS],
  [/сухое молоко|сухого молока/, MILK_POWDER],
  [/протеин/, PROTEIN],
  [/семена чиа|семена льна|семя льна/, SEEDS],

  [
    /макарон|спагетти|вермишель|лапша|фарфалле|пенне|рожки|ракушки|бантики|перья|феттучине/,
    null,
  ],
  [/хлопья|геркулес|мюсли/, FLAKES],

  [/\(сух(ой|ая|ое|ие)\)/, GROATS],
]

export function spoonsFor(food) {
  if (!food) return null
  if (Number(food.tsp) > 0 && Number(food.tbsp) > 0) {
    return { tsp: Number(food.tsp), tbsp: Number(food.tbsp) }
  }
  const byId = BY_ID[food.id]
  if (byId) return byId
  const name = String(food.name || '').toLowerCase()
  for (const [re, sp] of RULES) {
    if (re.test(name)) return sp
  }
  return null
}
