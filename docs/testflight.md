# Тестирование NutriBear на iPhone (TestFlight) — настройка с нуля

iPhone не умеет ставить APK. Чтобы друзья тестировали приложение на айфоне,
нужен TestFlight — официальная система тестирования Apple: вы собираете
IPA один раз, друзья ставят приложение **TestFlight** из App Store и
открывают вашу ссылку-приглашение. Обновления прилетают по кнопке «Update»,
лимит — до 10 000 тестеров.

Эта инструкция — про настройку один раз. Дальше каждая сборка IPA — одним
пушем триггера (или попросите агента).

---

## Шаг 1. Токен Expo (5 минут)

Аккаунт Expo **уже есть** — `popova_k` (им через собирались старые APK/AAB),
проект уже связан (projectId `ad86fadf…` вписан в `app.json`). Нужно одно:

1. Зайдите на [expo.dev](https://expo.dev) под аккаунтом `popova_k`.
2. **Account settings → Access Tokens → Create token** → имя `github-ci` →
   скопируйте токен (показывается один раз!).

Понадобится для секрета **EXPO_TOKEN** (шаг 5).

## Шаг 2. Apple Developer Program (99 USD/год)

1. Зайдите на [developer.apple.com/programs](https://developer.apple.com/programs) → **Enroll**.
2. Нужен Apple ID с включённой двухфакторной защитой.
3. Тип аккаунта: **Individual** (личный — подходит).
4. Оплата — 99 USD/год.

> ⚠️ **Важно про оплату из России:** Apple не принимает российские карты.
> Нужна зарубежная карта (Казахстан, Киргизия и т.п.) или сервис-посредник
> для оплаты. Это единственный платный шаг — по-другому законно раздавать
> приложение на iPhone нельзя, у Apple нет бесплатного варианта для
> тестирования на реальных устройствах.

После одобрения заявки (1–2 дня):

5. [appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **Membership details** → запишите **Team ID** (10 символов, вида `AB12CD34EF`).

Понадобится для секрета **APPLE_TEAM_ID**.

## Шаг 3. Ключ App Store Connect API (5 минут)

1. [App Store Connect](https://appstoreconnect.apple.com) → **Users and Access** → вкладка **Integrations** → **App Store Connect API**.
2. Нажмите **Generate API Key** → имя `nutribear-ci`, роль **App Manager**.
3. После создания появятся: **Key ID** (скопируйте) и страница **Issuer ID** (вверху страницы, скопируйте).
4. Нажмите **Download API Key** — скачается файл `AuthKey_XXXXXXXXXX.p8` (скачать можно только один раз, храните надёжно).

Понадобятся для секретов **ASC_KEY_ID**, **ASC_ISSUER_ID**, **ASC_KEY_P8**.

## Шаг 4. Запись приложения в App Store Connect (3 минуты)

1. [App Store Connect](https://appstoreconnect.apple.com) → **Apps** → **+** → **New App**.
2. Platform: **iOS**; Name: **NutriBear**; Primary Language: **Русский**;
   Bundle ID: **com.nutribear.app**; SKU: `nutribear`; Full Access.
3. Нажмите **Create**. (Само приложение в магазин пока не уходит — это
   только «карточка», без неё TestFlight не примет сборку.)

## Шаг 5. Секреты GitHub (5 минут)

Репозиторий → **Settings** → **Secrets and variables** → **Actions** →
**New repository secret** — добавьте 5 секретов (как раньше добавляли
NB_PROXY_SECRET):

| Имя секрета | Что вставить |
|---|---|
| `EXPO_TOKEN` | Токен из шага 1 |
| `ASC_KEY_ID` | Key ID из шага 3 |
| `ASC_ISSUER_ID` | Issuer ID из шага 3 |
| `ASC_KEY_P8` | Содержимое `.p8` из шага 3, закодированное в base64 |
| `APPLE_TEAM_ID` | Team ID из шага 2 |

Чтобы получить base64 из `.p8` — в терминале на компьютере:

```bash
base64 -w0 AuthKey_XXXXXXXXXX.p8
```

(скопируйте всю длинную строку целиком). Если нет терминала — попросите
агента: он подготовит строку из файла, который вы пришлёте.

## Шаг 6. Секреты ИИ в EAS (рекомендуется, 2 минуты)

Связка проекта с Expo уже сделана (`eas init` выполнен ранее, projectId
в `app.json`) — отдельного шага не нужно.

Чтобы ИИ-функции (фото/голос/чат) работали и в iPhone-сборке, у проекта
в EAS должны быть секреты (как NB_PROXY_SECRET у APK-сборки). На
компьютере в папке проекта:

```bash
npx eas-cli login
npx eas-cli secret:list
```

Если списка нет — создайте (значения те же, что в GitHub-секретах/`.env`):

```bash
npx eas-cli secret:create --name EXPO_PUBLIC_AI_PROXY_URL --value "https://nutribear-ai.popovakatua2013.workers.dev/v1"
npx eas-cli secret:create --name EXPO_PUBLIC_AI_PROXY_SECRET --value "<тот же секрет, что в NB_PROXY_SECRET>"
```

Без этого шага приложение соберётся и поставится, но ИИ-функции будут
отвечать «Сервис ИИ не принял эту сборку» — остальное работает как надо.

---

## Как собирать

После шагов 1–6 всё автоматизировано (workflow **Build IPA (TestFlight)**):

- **Кнопкой:** Actions → Build IPA (TestFlight) → Run workflow.
- **Пушем триггера:** дописать строку в `.github/build-ipa-trigger` и запушить.
- **Проще всего:** попросить агента — «собери IPA».

Сборка идёт в облаке Expo (15–25 минут, у бесплатного плана бывает очередь),
готовый IPA автоматически уходит в TestFlight. Статус — в Step Summary
прогона и на [expo.dev → Builds](https://expo.dev/accounts).

## Как раздавать друзьям

1. В App Store Connect → **TestFlight** → вкладка **iOS** → дождитесь
   обработки сборки (~10–15 минут после загрузки).
2. **Группа тестеров:** TestFlight → Groups → **+** → Internal → назовите
   «Друзья» → добавьте e-mail'ы друзей — **или** включите **Public Link**
   (одна ссылка для всех, без добавления по e-mail — так удобнее).
3. Друг: ставит **TestFlight** из App Store → открывает вашу ссылку →
   «Accept» → «Install» → NutriBear появляется на айфоне.
4. Новая версия: друг открывает TestFlight → кнопка **Update**.

**Нюансы Apple:**

- Первая сборка и каждая версия, где меняется контент, проходят короткую
  **Beta App Review** для внешних тестеров (обычно до 1–2 дней; внутренним
  тестерам из вашей команды — без проверки).
- Сборка TestFlight живёт **90 дней** — раз в квартал нужна новая сборка
  (триггер это делает автоматически).
- Тестеры — до 10 000 человек, обновления не требуют новых приглашений.

## Если что-то не собралось

Откройте прогон в Actions → шаг с ошибкой. Типовые случаи:

- **«Invalid ASC json key»** — проверьте Key ID / Issuer ID / что `.p8`
  из шага 3 декодирован из base64 без обрезки строки.
- **«App with bundle ID not found»** — не создана запись приложения
  (шаг 4) или bundle ID опечатан.
- **«No profiles/certificates»** — секрет APPLE_TEAM_TYPE: у личного
  аккаунта должно быть INDIVIDUAL (так по умолчанию), у корпоративного —
  COMPANY_OR_ORGANIZATION.
- Очередь EAS затянулась — у бесплатного плана сборки ждут в очереди;
  прогон держится до 60 минут, обычно этого хватает.
