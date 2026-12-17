
export function toBuildItem(f) {
  return {
    id: f.id,
    name: f.name,
    emoji: f.emoji,
    kcal100: f.kcal,
    p: f.p,
    f: f.f,
    c: f.c,
    fib: f.fib,
    sug: f.sug,

    fe: f.fe,
    ca: f.ca,
    k: f.k,
    mg: f.mg,
    vitc: f.vitc,
    vita: f.vita,
    defaultGrams: f.defaultGrams,
    pieceGrams: f.pieceGrams,
    source: 'local',
  }
}
