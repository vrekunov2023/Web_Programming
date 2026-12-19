# Акустична варта — готовий REST API (лабораторна №12)

Node.js + Express 5 + Mongoose 9 + MongoDB Atlas. Усі CRUD та аналітичні маршрути реалізовано. Angular буде підключатися в лабораторній №13.

## 1. Розгортання на наявному Render Web Service

1. Розпакуйте архів. Завантажте вміст `lab_12` до однойменної підпапки вашого GitHub-репозиторію (або до кореня окремого репозиторію). Переконайтеся, що приховані файли `.gitignore`, `.node-version`, `.env.example` також потрапили до Git.
2. У Render Dashboard відкрийте наявний Web Service → Settings. Підключіть відповідний GitHub-репозиторій і гілку.
3. Налаштуйте: Runtime Node, Root Directory `lab_12` (порожньо, якщо package.json у корені), Build Command `npm install --omit=dev`, Start Command `npm start`, Health Check Path `/health`. Для нового сервісу можна вибрати Free.
4. У Environment додайте:

| Key | Value |
| --- | --- |
| MONGODB_URI | Ваш справжній рядок підключення до Atlas |
| MONGODB_DB | acoustic_guard (або фактична назва вашої бази) |
| NODE_VERSION | 24.22.1 |
| SEED_ON_START | true (додати 30 синтетичних датчиків, тільки якщо колекція порожня) |
| CORS_ORIGIN | http://localhost:4200 (за потреби додайте URL Angular через кому) |

PORT задає Render автоматично. Не додавайте URI до GitHub. Якщо не хочете наповнювати порожню колекцію, встановіть `SEED_ON_START=false` або не додавайте цю змінну. Наявна непорожня колекція не змінюється seed-скриптом. Назву колекції зафіксовано як `sensors`.

5. Atlas → Network Access: дозволіть вихідні IP-діапазони Render (Dashboard → Connect → Outbound). Для короткої навчальної демонстрації можливий 0.0.0.0/0, але це відкриває мережевий доступ з усіх IP; надайте користувачу БД лише readWrite для потрібної навчальної бази та використовуйте сильний пароль. Спецсимволи пароля в URI потрібно URL-кодувати. Для локального запуску дозвольте також свій IP.
6. Render → Manual Deploy → Deploy latest commit. У логах очікуйте `MongoDB connected: acoustic_guard`, повідомлення про seed (якщо увімкнено) та `HTTP port ...`.
7. Відкрийте `https://<ваш-сервіс>.onrender.com/health`, очікується `{"status":"ok","database":"connected"}`. Далі перевірте `/api/sensors` і `/api/sensors/statistics/summary`.

`render.yaml` можна використати для створення НОВОГО Web Service через Blueprint, якщо він розташований у корені репозиторію. Для вже існуючого сервісу не створюйте дублікат Blueprint: налаштуйте вручну за кроками вище. У репозиторії з підпапками використовуйте ручний спосіб.

## 2. Локальний запуск

```bash
npm install
cp .env.example .env
# Відредагуйте .env: MONGODB_URI і MONGODB_DB
npm start
```

Node.js 24 рекомендовано; підтримується також Node.js 22. `npm run seed` — окремий безпечний запуск наповнення тільки порожньої колекції. `npm test` — локальні тести парсингу запитів і формування агрегацій, без підключення до Atlas. `npm install` створює package-lock.json; додайте його до Git і надалі використовуйте `npm ci --omit=dev` як Build Command. Lockfile не включено, оскільки npm registry був недоступний у середовищі підготовки архіву.

## 3. API

| Method | Path | Призначення |
| --- | --- | --- |
| GET | /health | Стан сервера і підключення до БД |
| GET | /api/sensors | Список, фільтри, сортування, пагінація |
| GET | /api/sensors/:id | Один датчик за ObjectId |
| POST | /api/sensors | Створення |
| PUT/PATCH | /api/sensors/:id | Часткове оновлення (PUT збережено для сумісності з лаб. 11) |
| DELETE | /api/sensors/:id | Видалення (204) |
| GET | /api/sensors/statistics | Псевдонім summary |
| GET | /api/sensors/statistics/summary | Загальна статистика |
| GET | /api/sensors/statistics/by-location | Статистика за містами |
| GET | /api/sensors/statistics/by-status | Статистика за статусами |
| GET | /api/sensors/statistics/low-battery | Заряд < 20% |
| GET | /api/sensors/statistics/top-noise?limit=5 | Найвищий рівень шуму |
| GET | /api/sensors/search | Пошук через $facet з пагінацією |

Параметри списку та пошуку: `status`, `location`, `minBattery`, `maxBattery`, `minNoise`, `maxNoise`, `search`, `isOnline`, `sort`, `order`, `page`, `limit`. Пошук тексту — за name/location без виконання довільного regex. Список без page/limit повертає масив до 100 документів; з пагінацією — `{data,pagination}`. `/search` завжди повертає `{data,pagination}`. CRUD повертає `_id` та `id` як рядковий псевдонім. Дати створюються Mongoose автоматично.

Відкрийте `requests.http` у VS Code REST Client. Замініть `@host` на свій Render URL. Виконуйте POST → GET → PUT → DELETE для тимчасового датчика. Для перевірки постійності збереження перезапустіть сервер між POST і GET. `examples/aggregation.mongodb.js` запускається в MongoDB Playground, а не в Node.js.

## 4. Важливо

API лабораторний, публічний і без авторизації: будь-хто, хто знає URL, може читати, змінювати і видаляти записи. Використовуйте тільки окрему навчальну БД із вигаданими даними; не зберігайте реальні координати, дані датчиків чи персональні дані. CORS не є авторизацією. Не публікуйте `.env` або реальні паролі. Якщо в Atlas є непорожня колекція зі старою схемою, перевірте сумісність полів до запуску; автоматичної міграції немає. Render Free може засинати після 15 хвилин без вхідного трафіку.

Документація: https://render.com/docs/deploy-node-express-app · https://render.com/docs/node-version · https://render.com/docs/outbound-ip-addresses · https://mongoosejs.com/docs/ · https://www.mongodb.com/docs/atlas/
