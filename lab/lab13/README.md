# Лабораторна №13 — Акустична варта

Angular-клієнт побудовано на локальному проєкті `lab9` користувача: збережено зелений стиль, логотип, форму та картки датчиків. Демонстраційний масив замінено на HttpClient і Express/MongoDB API. Архів вкладення не вдалося матеріалізувати; використано локальну папку `Web_Programming/lab/lab9`. Backend скопійовано з локальної `lab/lab13/backend` без секретів.

## Як замінити попередній приклад

1. Зупиніть запущений Angular через Ctrl+C.
2. Збережіть стару папку `lab13/frontend` як резервну копію за межами `lab13`.
3. Розпакуйте нову `lab13/frontend` на її місце. Backend можна залишити вже налаштований: він має ті самі маршрути. Архів містить його копію для повного комплекту.
4. Збережіть свій локальний `backend/.env`: архів не містить реальних облікових даних. Не додавайте `.env` до Git.

## Запуск у CMD

Термінал 1 у папці `lab13`:

```cmd
cd backend
npm ci
npm test
npm start
```

Якщо backend ще не налаштований, перед `npm start` створіть `.env` командою `copy .env.example .env` та вкажіть власний MONGODB_URI. Інші значення: MONGODB_DB=acoustic_guard, SEED_ON_START=false, CORS_ORIGIN=http://localhost:4200. Не запускайте seed для наявної колекції без потреби.

Термінал 2 у папці `lab13`:

```cmd
cd frontend
npm ci
npm start
```

Відкрийте http://localhost:4200/sensors. При розробці клієнт звертається до http://localhost:3000/api/sensors. Не потрібно одночасно запускати два backend на порту 3000.

Frontend зберігає версії Angular 22 і TypeScript 6 із lab9; використовуйте сумісний Node згідно з frontend/package.json (на цій машині встановлено 26.13.0). Для backend заявлено Node 22–24; найкраще використовувати сумісний актуальний Node 24 для обох частин. Angular CLI локальний, глобальне встановлення не потрібне.

## Можливості

- Створення POST, редагування PATCH, зміна статусу PATCH та видалення DELETE з підтвердженням.
- ObjectId з API замість локальних числових ID; дані зберігаються в MongoDB.
- Пошук за назвою/містом, фільтр за містом/статусом, сортування, по 10 записів на сторінку.
- Статистика всієї колекції через /statistics/summary, незалежна від фільтрів.
- Валідація назви, міста, заряду 0–100%, шуму 0–140 дБ; обробка помилок, завантаження та порожніх результатів.
- Операції збереження блокуються на час поточного запису, після успішної зміни список і статистика оновлюються із сервера.

## Production

```cmd
cd frontend
npm run build
```

Production URL уже встановлений: https://acoustic-watch-server-vadym.onrender.com/api/sensors у `src/environments/environment.ts`. Локальний URL — у `environment.development.ts`. MongoDB URI у frontend не зберігається.

Render Static Site: Root Directory `lab/lab13/frontend`, Build Command `npm ci --include=dev && npm run build`, Publish Directory `dist/acoustic-watch/browser`. Rewrite `/*` → `/index.html`. Додайте фактичний origin цього сайту до CORS_ORIGIN backend поряд з http://localhost:4200 та перезапустіть backend. Розгорнутий frontend у цьому комплекті ще не перевірений.

## Стан перевірки

- Angular compiler (`ngc -p tsconfig.app.json`): успіх, перевірено TS і HTML-шаблони.
- Backend `node --test`: 7/7 успішно, без реальної MongoDB.
- `ng build`: заблоковано файловими обмеженнями середовища агента, production bundle не підтверджений.
- Реальні CRUD із браузера, MongoDB, CORS, скріншоти і розгортання нового клієнта ще треба перевірити. Дані користувача під час підготовки не змінювались.

У `report/report.md` — Markdown-звіт з чесно позначеними незавершеними перевірками та переліком потрібних скріншотів.
