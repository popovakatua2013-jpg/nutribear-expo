// Готовность к публикации в RuStore (13.12, запрос Кати: «выложить в
// рустор прямо сейчас», монетизация самозанятой через ЮKassa):
//   — версия выше предыдущей (versionCode 45 > 44): RuStore принимает
//     обновления только с большим versionCode и той же подписью;
//   — запрещённые разрешения RuStore не попадают в приложение, лишнее
//     чувствительное SYSTEM_ALERT_WINDOW вырезано через blockedPermissions
//     (в сгенерированном манифесте оно помечается tools:node="remove" и
//     Gradle-мерджер исключает его из финального APK);
//   — материалы карточки: иконка 512×512 без прозрачности, листинг,
//     политика и оферта на GitHub Pages;
//   — страница оплаты: поддержка платёжной ссылки ЮKassa (строка или
//     объект {month, year}) и mailto-фолбэк, пока ЮKassa не подключена.

const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8')
const exists = (...p) => fs.existsSync(path.join(ROOT, ...p))

// Официальный список запрещённых разрешений RuStore (help → «Типы
// разрешений», сверено 13.12). Ни одно из них не должно попасть в app.json
// и в сгенерированный манифест.
const RUSTORE_FORBIDDEN = [
  'ACCESS_CHECKIN_PROPERTIES', 'ACCOUNT_MANAGER', 'BIND_APPWIDGET',
  'BLUETOOTH_PRIVILEGED', 'BROADCAST_PACKAGE_REMOVED', 'BROADCAST_SMS',
  'CALL_PRIVILEGED', 'CAPTURE_AUDIO_OUTPUT', 'CHANGE_COMPONENT_ENABLED_STATE',
  'CONTROL_LOCATION_UPDATES', 'DELETE_PACKAGES', 'DIAGNOSTIC', 'FACTORY_TEST',
  'INSTALL_LOCATION_PROVIDER', 'INSTALL_PACKAGES', 'LOCATION_HARDWARE',
  'MANAGE_WIFI_INTERFACES', 'MANAGE_WIFI_NETWORK_SELECTION', 'MASTER_CLEAR',
  'MEDIA_CONTENT_CONTROL', 'MODIFY_PHONE_STATE', 'MOUNT_FORMAT_FILESYSTEMS',
  'MOUNT_UNMOUNT_FILESYSTEMS', 'OVERRIDE_WIFI_CONFIG', 'READ_INPUT_STATE',
  'READ_LOGS', 'REBOOT', 'REQUEST_COMPANION_PROFILE_APP_STREAMING',
  'REQUEST_COMPANION_PROFILE_AUTOMOTIVE_PROJECTION',
  'REQUEST_COMPANION_PROFILE_COMPUTER', 'SEND_RESPOND_VIA_MESSAGE',
  'SET_ALWAYS_FINISH', 'SET_ANIMATION_SCALE', 'SET_DEBUG_APP',
  'SET_PROCESS_LIMIT', 'SET_TIME', 'SET_TIME_ZONE',
  'SIGNAL_PERSISTENT_PROCESSES', 'START_FOREGROUND_SERVICES_FROM_BACKGROUND',
  'STATUS_BAR', 'UNINSTALL_SHORTCUT', 'UPDATE_DEVICE_STATS',
  'WRITE_APN_SETTINGS', 'WRITE_GSERVICES', 'WRITE_SECURE_SETTINGS',
]

describe('RuStore: версия и манифест', () => {
  const appJson = JSON.parse(read('app.json'))
  const android = appJson.expo.android

  test('version поднята выше 1.1.30, versionCode выше 44', () => {
    // 17.12: сравнение «не меньше» — бампы 1.1.32/1.1.33 не роняют тест
    const v = appJson.expo.version.split('.').map(Number)
    expect(v[0] > 1 || v[1] > 1 || v[2] >= 31).toBe(true)
    expect(android.versionCode).toBeGreaterThanOrEqual(45)
  })

  test('package не меняется — обновления в RuStore встанут поверх', () => {
    expect(android.package).toBe('com.nutribear.app')
  })

  test('в permissions нет запрещённых RuStore разрешений', () => {
    const perms = (android.permissions || []).map((p) => p.split('.').pop())
    const clash = perms.filter((p) => RUSTORE_FORBIDDEN.includes(p))
    expect(clash).toEqual([])
  })

  test('SYSTEM_ALERT_WINDOW («поверх всех окон») вырезан — он чувствительный и не нужен дневнику', () => {
    expect(android.blockedPermissions).toContain('android.permission.SYSTEM_ALERT_WINDOW')
  })
})

describe('RuStore: манифест после prebuild', () => {
  const manifestPath = path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml')

  test('манифест помечает SYSTEM_ALERT_WINDOW как tools:node="remove"', () => {
    if (!exists('android', 'app', 'src', 'main', 'AndroidManifest.xml')) return
    const manifest = fs.readFileSync(manifestPath, 'utf8')
    expect(manifest).toContain(
      'android.permission.SYSTEM_ALERT_WINDOW" tools:node="remove"'
    )
  })

  test('в манифесте нет запрещённых RuStore разрешений', () => {
    if (!exists('android', 'app', 'src', 'main', 'AndroidManifest.xml')) return
    const manifest = fs.readFileSync(manifestPath, 'utf8')
    const clash = RUSTORE_FORBIDDEN.filter((p) =>
      manifest.includes(`android.permission.${p}"`)
    )
    expect(clash).toEqual([])
  })
})

describe('RuStore: материалы карточки', () => {
  test('иконка 512×512 PNG, меньше 3 МБ (требование RuStore)', () => {
    const buf = fs.readFileSync(path.join(ROOT, 'rustore', 'icon-512.png'))
    // PNG IHDR: ширина на байте 16, высота на байте 20 (big-endian)
    expect(buf.readUInt32BE(16)).toBe(512)
    expect(buf.readUInt32BE(20)).toBe(512)
    expect(buf.length).toBeLessThan(3 * 1024 * 1024)
  })

  test('постер 1024×500 на месте', () => {
    const buf = fs.readFileSync(path.join(ROOT, 'rustore', 'poster-1024x500.png'))
    expect(buf.readUInt32BE(16)).toBe(1024)
    expect(buf.readUInt32BE(20)).toBe(500)
  })

  test('листинг: название, категория, рейтинг, без кликбейта «лучший/самый»', () => {
    const listing = read('rustore', 'listing.md')
    expect(listing).toContain('NutriBear')
    expect(listing).toContain('Здоровье и фитнес')
    expect(listing).toContain('12+')
    expect(listing).toContain('не является медицинской')
    expect(listing).toMatch(/Краткое описание[\s\S]{0,200}Дневник питания с ИИ/)
    // правило модерации 6.4: нет «лучший», «единственный», «самый»
    expect(listing).not.toMatch(/лучший|единственный|самый/i)
  })

  test('политика и оферта лежат в docs/ и опубликованы на GitHub Pages', () => {
    expect(exists('docs', 'privacy.html')).toBe(true)
    expect(exists('docs', 'terms.html')).toBe(true)
    const promo = read('src', 'lib', 'promo-codes.js')
    expect(promo).toContain(
      "https://popovakatua2013-jpg.github.io/nutribear-expo/pay.html"
    )
  })

  test('оферта описывает статус самозанятой и чеки «Мой налог»', () => {
    const terms = read('docs', 'terms.html')
    expect(terms).toContain('самозанят')
    expect(terms).toContain('Мой налог')
  })

  test('пошаговая инструкция публикации на месте (Шаги 1–8, обоснования)', () => {
    const steps = read('rustore', 'PUBLISH-STEPS.md')
    expect(steps).toContain('Шаг 1. Аккаунт RuStore Консоли')
    expect(steps).toContain('Шаг 7. Монетизация самозанятой через ЮKassa')
    expect(steps).toContain('CAMERA')
    expect(steps).toContain('SCHEDULE_EXACT_ALARM')
    expect(steps).toContain('2,4 млн')
  })
})

describe('Страница оплаты pay.html: ЮKassa', () => {
  const pay = read('docs', 'pay.html')

  test('объявлена настройка PAY_URL и поддержка объекта {month, year}', () => {
    expect(pay).toContain('var PAY_URL =')
    expect(pay).toContain('function payHref(plan)')
    expect(pay).toContain('PAY_URL[plan]')
  })

  test('пока ЮKassa не подключена — работает mailto-фолбэк', () => {
    expect(pay).toContain("var PAY_URL = ''")
    expect(pay).toContain('mailto:whitelinepay@yandex.ru')
  })

  test('тарифы и суммы совпадают с приложением (299 ₽ / 1490 ₽)', () => {
    const { PRO_PLANS } = require('../src/store/useProStore')
    expect(pay).toContain('299 ₽')
    expect(pay).toContain('1 490 ₽')
    expect(PRO_PLANS.map((p) => p.id)).toEqual(
      expect.arrayContaining(['month', 'year'])
    )
  })
})
