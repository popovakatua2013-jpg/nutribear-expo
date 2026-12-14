// Авто-выдача кодов Premium через ЮKassa (13.12, «Предложения делаем» —
// выбор Кати). Проверяем fetch-уровень воркера на моках:
//   • /pay/create создаёт платёж ЮKassa на точную сумму тарифа, пустой
//     пул → 409 ДО оплаты, не настроено → 501;
//   • /pay/webhook НЕ доверяет телу вебхука: перепроверяет платёж у
//     ЮKassa сервер-с-сервер (статус, paid, точная сумма), идемпотентен;
//   • /pay/get-code отдаёт код по paymentId или pending;
//   • платёжные роуты открыты без NB_SECRET (их вызывает pay.html из
//     браузера), а ИИ-роуты по-прежнему закрыты секретом;
//   • pay.html: авто-режим (debounce кнопки, опрос кода, ?paid=).
// KV мокается объектом с get/put, глобальный fetch — подменой.

const worker = require('../server/cloudflare-worker')

function makeEnv(over = {}) {
  const store = {}
  const env = {
    AI_KEY: 'test-ai-key',
    NB_SECRET: 'test-nb-secret',
    AI_UPSTREAM: 'https://upstream.test/v1',
    YOOKASSA_SHOP_ID: 'shop-123',
    YOOKASSA_SECRET_KEY: 'yk-secret',
    RETURN_URL: 'https://popovakatua2013-jpg.github.io/nutribear-expo/pay.html',
    CODES: {
      get: async (k) => (k in store ? store[k] : null),
      put: async (k, v) => {
        store[k] = v
      },
    },
    __store: store,
  }
  return Object.assign(env, over)
}

function post(path, body, headers = {}) {
  return new Request(`https://worker.test${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

const jsonResponse = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status })

afterEach(() => {
  jest.restoreAllMocks()
})

describe('/pay/create: платёж ЮKassa на точную сумму тарифа', () => {
  test('месяц: 299.00, metadata.plan, return_url с ?paid={payment_id}', async () => {
    let captured = null
    jest.spyOn(global, 'fetch').mockImplementation(async (url, init) => {
      captured = { url: String(url), init }
      return jsonResponse({
        id: 'pay-1',
        confirmation: { confirmation_url: 'https://yoomoney.test/checkout' },
      })
    })
    const env = makeEnv()
    env.__store['pool:month'] = 'NB-A\nNB-B\nNB-C'
    const res = await worker.default.fetch(
      post('/pay/create', { plan: 'month' }),
      env
    )
    const data = await res.json()
    expect(res.status).toBe(200)
    expect(data).toEqual({
      confirmationUrl: 'https://yoomoney.test/checkout',
      paymentId: 'pay-1',
    })
    expect(captured.url).toBe('https://api.yookassa.ru/v3/payments')
    const sent = JSON.parse(captured.init.body)
    expect(sent.amount).toEqual({ value: '299.00', currency: 'RUB' })
    expect(sent.capture).toBe(true)
    expect(sent.metadata).toEqual({ plan: 'month' })
    expect(sent.confirmation.return_url).toContain('?paid={payment_id}&plan=month')
    // Idempotence-Key: двойное создание не задвоит платёж
    expect(captured.init.headers['Idempotence-Key']).toBeTruthy()
  })

  test('год: 1490.00', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () =>
        jsonResponse({
          id: 'pay-2',
          confirmation: { confirmation_url: 'https://yoomoney.test/y' },
        })
      )
    const env = makeEnv()
    env.__store['pool:year'] = 'NB-Y1'
    const res = await worker.default.fetch(
      post('/pay/create', { plan: 'year' }),
      env
    )
    const sent = JSON.parse(jest.mocked(global.fetch).mock.calls[0][1].body)
    expect(sent.amount.value).toBe('1490.00')
    expect(sent.metadata).toEqual({ plan: 'year' })
    expect(res.status).toBe(200)
  })

  test('пустой пул тарифа → 409 ДО приёма денег (продавать нечего)', async () => {
    const spy = jest.spyOn(global, 'fetch')
    const env = makeEnv() // пулы не залиты
    const res = await worker.default.fetch(
      post('/pay/create', { plan: 'month' }),
      env
    )
    expect(res.status).toBe(409)
    const data = await res.json()
    expect(data.error).toContain('закончились')
    expect(spy).not.toHaveBeenCalled() // в ЮKassa не ходим
  })

  test('тариф не month/year → 400', async () => {
    const res = await worker.default.fetch(
      post('/pay/create', { plan: 'week' }),
      makeEnv()
    )
    expect(res.status).toBe(400)
  })

  test('ЮKassa не настроена (нет CODES) → 501', async () => {
    const env = makeEnv({ CODES: undefined })
    const res = await worker.default.fetch(
      post('/pay/create', { plan: 'month' }),
      env
    )
    expect(res.status).toBe(501)
  })

  test('ошибка ЮKassa → 502 с описанием', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () =>
        jsonResponse({ description: 'insufficient_funds' }, 400)
      )
    const env = makeEnv()
    env.__store['pool:month'] = 'NB-A'
    const res = await worker.default.fetch(
      post('/pay/create', { plan: 'month' }),
      env
    )
    expect(res.status).toBe(502)
    const data = await res.json()
    expect(data.error).toContain('insufficient_funds')
  })
})

describe('/pay/webhook: перепроверка платежа и выдача кода', () => {
  const succeeded = {
    id: 'pay-1',
    status: 'succeeded',
    paid: true,
    amount: { value: '299.00', currency: 'RUB' },
    metadata: { plan: 'month' },
  }

  test('успешный платёж: код из головы пула, пул ужимается', async () => {
    // первый вызов fetch — перепроверка GET /v3/payments/pay-1
    jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () => jsonResponse(succeeded))
    const env = makeEnv()
    env.__store['pool:month'] = 'NB-1\nNB-2\nNB-3'
    const res = await worker.default.fetch(
      post('/pay/webhook', { event: 'payment.succeeded', object: { id: 'pay-1' } }),
      env
    )
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.ok).toBe(true)
    const issued = JSON.parse(env.__store['code:pay-1'])
    expect(issued.code).toBe('NB-1')
    expect(issued.plan).toBe('month')
    expect(env.__store['pool:month']).toBe('NB-2\nNB-3')
  })

  test('идемпотентность: повторный webhook не выдаёт второй код', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () => jsonResponse(succeeded))
    const env = makeEnv()
    env.__store['pool:month'] = 'NB-1\nNB-2'
    env.__store['code:pay-1'] = JSON.stringify({ code: 'NB-0', plan: 'month' })
    const res = await worker.default.fetch(
      post('/pay/webhook', { event: 'payment.succeeded', object: { id: 'pay-1' } }),
      env
    )
    const data = await res.json()
    expect(data.already).toBe(true)
    expect(env.__store['pool:month']).toBe('NB-1\nNB-2') // пул не тронут
    expect(JSON.parse(env.__store['code:pay-1']).code).toBe('NB-0')
  })

  test('подделка вебхука: перепроверка не подтвердила — кода нет', async () => {
    // тело говорит succeeded, но ЮKassa отвечает pending (подделка/сбой)
    jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () =>
        jsonResponse({ ...succeeded, status: 'pending', paid: false })
      )
    const env = makeEnv()
    env.__store['pool:month'] = 'NB-1'
    const res = await worker.default.fetch(
      post('/pay/webhook', { event: 'payment.succeeded', object: { id: 'pay-1' } }),
      env
    )
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.ok).toBe(false)
    expect(env.__store['code:pay-1']).toBeUndefined()
    expect(env.__store['pool:month']).toBe('NB-1') // пул цел
  })

  test('сумма не совпала с тарифом — код не выдаётся', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () =>
        jsonResponse({ ...succeeded, amount: { value: '1490.00', currency: 'RUB' } })
      )
    const env = makeEnv()
    env.__store['pool:month'] = 'NB-1'
    const res = await worker.default.fetch(
      post('/pay/webhook', { event: 'payment.succeeded', object: { id: 'pay-1' } }),
      env
    )
    const data = await res.json()
    expect(data.ok).toBe(false)
    expect(env.__store['code:pay-1']).toBeUndefined()
  })

  test('чужое событие — молча ок (ЮKassa ждёт 200)', async () => {
    const spy = jest.spyOn(global, 'fetch')
    const res = await worker.default.fetch(
      post('/pay/webhook', { event: 'payment.canceled', object: { id: 'x' } }),
      makeEnv()
    )
    const data = await res.json()
    expect(data.ok).toBe(true)
    expect(spy).not.toHaveBeenCalled()
  })

  test('пул пуст → 503: ЮKassa ретраит, код выдастся после пополнения', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () => jsonResponse(succeeded))
    const env = makeEnv() // pool:month не залит
    const res = await worker.default.fetch(
      post('/pay/webhook', { event: 'payment.succeeded', object: { id: 'pay-1' } }),
      env
    )
    expect(res.status).toBe(503)
  })
})

describe('/pay/get-code: выдача кода по paymentId', () => {
  test('код выдан → issued + code', async () => {
    const env = makeEnv()
    env.__store['code:pay-1'] = JSON.stringify({ code: 'NB-9', plan: 'year' })
    const res = await worker.default.fetch(
      post('/pay/get-code', { paymentId: 'pay-1' }),
      env
    )
    const data = await res.json()
    expect(data).toEqual({ status: 'issued', code: 'NB-9', plan: 'year' })
  })

  test('webhook ещё не пришёл → pending', async () => {
    const res = await worker.default.fetch(
      post('/pay/get-code', { paymentId: 'unknown-id' }),
      makeEnv()
    )
    const data = await res.json()
    expect(data).toEqual({ status: 'pending' })
  })

  test('без paymentId → 400', async () => {
    const res = await worker.default.fetch(
      post('/pay/get-code', {}),
      makeEnv()
    )
    expect(res.status).toBe(400)
  })
})

describe('Изоляция платёжных роутов от секрета приложения', () => {
  test('/pay/create работает БЕЗ x-nb-secret — pay.html секрет не знает', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () =>
        jsonResponse({
          id: 'pay-1',
          confirmation: { confirmation_url: 'https://yoomoney.test/c' },
        })
      )
    const env = makeEnv() // NB_SECRET задан
    env.__store['pool:month'] = 'NB-A'
    const res = await worker.default.fetch(
      post('/pay/create', { plan: 'month' }), // заголовка секрета НЕТ
      env
    )
    expect(res.status).toBe(200)
  })

  test('ИИ-роут по-прежнему закрыт: /chat без секрета → 401', async () => {
    const res = await worker.default.fetch(
      post('/chat', { messages: [{ role: 'user', content: 'привет' }] }),
      makeEnv()
    )
    expect(res.status).toBe(401)
  })

  test('support-роут закрыт секретом как раньше: без секрета → 401', async () => {
    const form = new FormData()
    form.append('message', 'тест обращения')
    const req = new Request('https://worker.test/v1/support', {
      method: 'POST',
      body: form,
    })
    const res = await worker.default.fetch(req, makeEnv())
    expect(res.status).toBe(401)
  })

  test('страница оплаты на GitHub Pages пропускается CORS-фильтром', () => {
    expect(worker.isOriginAllowed('https://popovakatua2013-jpg.github.io')).toBe(true)
    expect(worker.isOriginAllowed('https://evil.example')).toBe(false)
  })
})

describe('docs/pay.html: авто-режим включается одной строкой', () => {
  const fs = require('fs')
  const path = require('path')
  const pay = fs.readFileSync(
    path.join(__dirname, '..', 'docs', 'pay.html'),
    'utf8'
  )

  test('AUTO_PAY объявлен и по умолчанию выключен (mailto-режим жив)', () => {
    expect(pay).toContain('var AUTO_PAY =')
    expect(pay).toContain("var AUTO_PAY = '';")
    expect(pay).toContain('mailto:whitelinepay@yandex.ru')
  })

  test('debounce кнопки — двойное списание исключено', () => {
    expect(pay).toContain('if (busy) return;')
    expect(pay).toContain("/pay/create'")
  })

  test('возврат с оплаты ?paid=<id> и опрос кода', () => {
    expect(pay).toContain('/[?&]paid=([A-Za-z0-9_-]+)/')
    expect(pay).toContain("/pay/get-code'")
    expect(pay).toContain('poll(40)')
    expect(pay).toContain("'Скопировать код'")
  })

  test('fallback при сбое оплаты — письмо, страница не тупит', () => {
    expect(pay).toContain('Оплата временно недоступна')
    expect(pay).toContain('whitelinepay@yandex.ru')
  })
})
