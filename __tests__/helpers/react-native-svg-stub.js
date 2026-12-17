

function Stub() {
  return null
}

module.exports = new Proxy(Stub, {
  get(target, prop) {
    if (prop === 'default') return target
    if (prop === '__esModule') return true
    return target
  },
})
