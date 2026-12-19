# Звіт з лабораторної роботи №12
 
**Тема:** Операції CRUD та пошук даних з використанням агрегацій в MongoDB  

## Мета роботи

Навчитися підключати MongoDB Atlas до Express через Mongoose, виконувати CRUD, фільтрацію, сортування, пагінацію та агрегації. Перевірити REST API в Postman, індекси й план запиту в Atlas та розгорнути сервер на Render.

## Використані засоби

Node.js, Express, Mongoose, dotenv, MongoDB Atlas, VS Code, Postman, Git, GitHub та Render.

Проєкт розміщено в папці `lab/lab12` репозиторію [Web_Programming](https://github.com/vrekunov2023/Web_Programming/tree/main/lab/lab12).

## 1. Створення та наповнення бази даних

Створено безкоштовний кластер Cluster0 у MongoDB Atlas, базу `acoustic_guard` та колекцію `sensors`.

Із наданого JSON-файла імпортовано 30 навчальних документів. Кожен датчик містить назву, населений пункт, район, статус, заряд батареї, рівень шуму та ознаку доступності зв’язку. MongoDB призначила документам ObjectId.

![alt text](image.png)

*Рисунок 1 — Колекція sensors після імпорту 30 документів.*

## 2. Підключення сервера

У локальному `.env` задано `PORT`, `MONGODB_URI`, `MONGODB_DB`, `SEED_ON_START` та `CORS_ORIGIN`.

Справжній URI з паролем не наведено у звіті. Для вже імпортованих даних використано `SEED_ON_START=false`.

```env
PORT=3000
MONGODB_URI=mongodb+srv://USER:PASSWORD@HOST/acoustic_guard?retryWrites=true&w=majority
MONGODB_DB=acoustic_guard
SEED_ON_START=false
CORS_ORIGIN=http://localhost:4200
```

Залежності встановлено через `npm install`, запуск виконано командою `npm start`.

HTTP-сервер запускається після успішного підключення до MongoDB. У терміналі отримано:

```text
MongoDB connected: acoustic_guard
HTTP port 3000
```

![alt text](image-1.png)

*Рисунок 2 — Успішне підключення до MongoDB та запуск HTTP-сервера.*

До `.gitignore` додано правила:

```gitignore
node_modules/
.env
.env.*
!.env.example
```

`.env.example` містить лише умовні значення. Локальний `.env` із паролем не призначений для публікації.

## 3. Перевірка читання та статистики

GET `http://localhost:3000/api/sensors` повернув `200 OK` і масив документів із MongoDB. У відповіді містяться `_id` та віртуальне поле `id`.

![alt text](image-2.png)

*Рисунок 3 — Отримання документів через REST API у Postman.*

GET `/api/sensors/statistics/summary` повернув `200 OK`:

```json
{
  "total": 30,
  "active": 15,
  "inactive": 10,
  "lowBattery": 5,
  "avgBattery": 56.5,
  "avgNoise": 62,
  "maxNoise": 94
}
```

Показники збігаються з еталоном методичних вказівок. П’ять датчиків мають статус `maintenance`, тому сума `active` та `inactive` менша за `total`.

Статистика обчислюється агрегацією MongoDB через `$group`, `$sum`, `$cond`, `$avg`, `$max` та `$project`.

![alt text](image-3.png)

*Рисунок 4 — Загальна статистика 30 датчиків.*

## 4. Самостійні завдання: групування та розширений пошук

Маршрут GET `/api/sensors/statistics/by-status` повернув `200 OK` та три групи:

- `active` — 15;
- `inactive` — 10;
- `maintenance` — 5.

Групування за статусом використовує `$group`, перейменування ключа — `$project`, упорядкування — `$sort`.

![alt text](image-4.png)

*Рисунок 5 — Результат групування датчиків за статусом.*

Виконано GET:

```text
http://localhost:3000/api/sensors/search?location=Львів&minNoise=40&page=1&limit=5
```

Отримано `200 OK`, сторінку результатів та метадані:

```json
{
  "page": 1,
  "limit": 5,
  "total": 5,
  "totalPages": 1
}
```

У розширеному пошуку `$match` відбирає документи, а `$facet` дозволяє отримати дані сторінки та загальну кількість у двох гілках одного pipeline.

![alt text](image-5.png)

*Рисунок 6 — Пошук датчиків Львова з рівнем шуму від 40 дБ та пагінацією.*

## 5. Інші агрегації

### Статистика за містами

GET `/api/sensors/statistics/by-location` повернув `200 OK` і статистику за містами: кількість, середній заряд, середній, мінімальний та максимальний рівні шуму.

![alt text](image-6.png)

*Рисунок 7 — Групування та обчислення показників за location.*

### Найбільший рівень шуму

GET `/api/sensors/statistics/top-noise?limit=5` повернув `200 OK`.

Перший датчик — Sensor-030, Тернопіль, 94 дБ. Далі видно Sensor-024 із 93 дБ та Sensor-018 із 92 дБ.

Сортування за спаданням виконується до обмеження кількості результатів.

![alt text](image-7.png)

*Рисунок 8 — П’ять датчиків із найбільшим рівнем шуму.*

### Критичний заряд батареї

GET `/api/sensors/statistics/low-battery` повернув `200 OK` і дані датчиків із зарядом менше 20%.

У відповіді додано `isCritical: true`. Першими видно датчики із зарядом 12%, 13% та 14%.

![alt text](image-8.png)

*Рисунок 9 — Відбір датчиків із низьким зарядом батареї.*

## 6. CRUD та перевірка збереження

### Створення

У Postman виконано POST `/api/sensors` з тілом:

```json
{
  "name": "Sensor-Rekunov-Test",
  "location": "Львів",
  "district": "Галицький",
  "status": "active",
  "batteryLevel": 80,
  "noiseLevel": 55,
  "isOnline": true
}
```

Сервер повернув `201 Created`, ідентифікатор `6b270340aa43b5630f5901aa` та часові поля `createdAt` і `updatedAt`.

![alt text](image-9.png)

*Рисунок 10 — Створення нового документа через Postman.*

### Читання та перевірка постійного зберігання

Для перевірки постійного зберігання передбачено зупинку Node.js через Ctrl+C і повторний `npm start`.

Подальший запит:

```text
GET http://localhost:3000/api/sensors/6b270340aa43b5630f5901aa
```

повернув `200 OK`, той самий ID та дані Sensor-Rekunov-Test.

Скриншот підтверджує читання документа; сам момент перезапуску на ньому не відображений. Документи зберігаються окремо від процесу Node.js у MongoDB Atlas.

![alt text](image-10.png)

*Рисунок 11 — Отримання створеного документа за ObjectId.*

### Оновлення

PUT за тим самим ID повернув `200 OK`.

Поля змінено на:

```json
{
  "name": "Sensor-Rekunov-Updated",
  "location": "Львів",
  "district": "Галицький",
  "status": "maintenance",
  "batteryLevel": 70,
  "noiseLevel": 60,
  "isOnline": false
}
```

`_id` і `createdAt` збережено, а `updatedAt` оновився.

![alt text](image-11.png)

*Рисунок 12 — Оновлення датчика зі збереженням ObjectId.*

### Видалення

DELETE за тестовим ID повернув `204 No Content` без тіла відповіді.

![alt text](image-12.png)

*Рисунок 13 — Успішне видалення тестового датчика.*

Подальший GET за цим ID повернув `404 Not Found`:

```json
{
  "error": "Not found"
}
```

![alt text](image-13.png)

*Рисунок 14 — Відповідь 404 після видалення документа.*

## 7. Валідація та пагінація

### Перевірка ObjectId

GET `/api/sensors/abc` повернув `400 Bad Request`:

```json
{
  "error": "Invalid ObjectId"
}
```

Це відрізняється від 404: формат ID неправильний, а не просто відсутній документ.

![alt text](image-14.png)

*Рисунок 15 — Перевірка формату ObjectId.*

### Перевірка заряду батареї

POST із `batteryLevel: 150` повернув `400 Bad Request`.

Повідомлення Mongoose вказує на перевищення максимального значення 100. Це підтверджує роботу валідації схеми.

![alt text](image-15.png)

*Рисунок 16 — Відхилення некоректного заряду батареї.*

### Сортування та пагінація

Виконано GET:

```text
http://localhost:3000/api/sensors?sort=batteryLevel&order=asc&page=2&limit=10
```

Отримано `200 OK` і метадані:

```json
{
  "page": 2,
  "limit": 10,
  "total": 30,
  "totalPages": 3
}
```

Для сторінки застосовуються `skip` і `limit`. Загальна кількість рахується окремо від обмеження сторінки.

![alt text](image-16.png)

*Рисунок 17 — Друга сторінка результатів запиту із сортуванням за зарядом.*

## 8. Індекси та план виконання

В Atlas підтверджено чотири індекси зі статусом READY:

- `_id_`;
- `location_1`;
- `status_1`;
- `batteryLevel_1`.

![alt text](image-17.png)

*Рисунок 18 — Наявні індекси колекції sensors.*

Для фільтра:

```json
{
  "location": "Львів"
}
```

відкрито Explain Plan.

План містить IXSCAN за індексом `location_1`, після якого FETCH отримує документи.

Результати:

| Показник | Значення |
| --- | --- |
| Повернуто документів | 6 |
| Переглянуто документів | 6 |
| Переглянуто ключів індексу | 6 |
| Використаний індекс | location_1 |

Отже, цей запит використав індекс. Час 0 мс для малої вибірки не є доказом загальної продуктивності системи.

![alt text](image-18.png)

*Рисунок 19 — IXSCAN і FETCH для пошуку документів Львова.*

## 9. GitHub і Render

Перед публікацією виконано:

```bash
git pull --rebase origin main
git push origin main
```

Сервер розгорнуто з коміту `e3e2e5d`.

| Параметр | Значення |
| --- | --- |
| Репозиторій | vrekunov2023/Web_Programming |
| Root Directory | lab/lab12 |
| Build Command | npm ci |
| Start Command | npm start |
| База | acoustic_guard |
| SEED_ON_START | false |

`MONGODB_URI` передано через Environment Variables Render.

Для доступу до Atlas додано вихідні IP-діапазони Render до IP Access List. Після налаштування доступу deployment отримав статус Live.

У логах є:

```text
MongoDB connected: acoustic_guard
HTTP port 3000
Your service is live
```

![alt text](image-19.png)

*Рисунок 20 — Успішний запуск сервера з MongoDB на Render.*

У Postman виконано GET до публічного endpoint:

```text
https://acoustic-watch-server-vadym.onrender.com/api/sensors/statistics/summary
```

Відповідь — `200 OK`:

```json
{
  "total": 30,
  "active": 15,
  "inactive": 10,
  "lowBattery": 5,
  "avgBattery": 56.5,
  "avgNoise": 62,
  "maxNoise": 94
}
```

Показники збігаються з локальною перевіркою. Це підтверджує читання й агрегацію даних Atlas через опублікований сервер.

![alt text](image-20.png)

*Рисунок 21 — Перевірка статистики публічного API в Postman.*

## 10. Підсумок перевірок

| Перевірка | Фактичний результат |
| --- | --- |
| Імпорт | 30 документів |
| GET списку | 200 OK |
| Загальна статистика | 200; еталонні показники |
| Групування за статусом | 15 active, 10 inactive, 5 maintenance |
| Розширений пошук | 200; total=5, totalPages=1 |
| Статистика за містами | 200 OK |
| Найбільший шум | 200; Sensor-030, 94 дБ |
| Критичний заряд | 200; isCritical=true |
| POST | 201 Created |
| GET створеного датчика | 200; той самий ObjectId |
| PUT | 200; оновлені поля й updatedAt |
| DELETE | 204; тіло порожнє |
| GET видаленого датчика | 404 Not Found |
| Некоректний ObjectId | 400 Bad Request |
| Заряд 150% | 400; помилка валідації |
| Друга сторінка | page=2, limit=10, total=30, totalPages=3 |
| Індекси | 4 READY |
| Explain | IXSCAN location_1; 6 ключів і документів |
| Render | Live; MongoDB connected |
| Публічна статистика | 200; ті самі еталонні значення |

## 11. Відповіді на контрольні запитання

### 1. Чому записи залишаються після перезапуску Node.js?

Вони зберігаються в MongoDB Atlas незалежно від пам’яті й життєвого циклу HTTP-сервера.

### 2. Що буде, якщо HTTP-сервер стартує до mongoose.connect()?

Запити можуть надійти до готовності бази й очікувати підключення або завершитися помилкою. Тому запуск `listen()` виконується після `await connectDatabase()`.

### 3. Чим відрізняються Schema, Model та Document?

Schema описує поля й перевірки. Model надає операції з колекцією. Document є конкретним екземпляром запису.

### 4. Чому старий числовий id не підходить до findById()?

Колекція використовує ObjectId, а не ідентифікатори масиву. Для запитів потрібен фактичний 24-символьний hex-ID документа.

### 5. Як розрізнити коректний ObjectId і відсутній документ?

Спочатку перевірити формат ID, потім виконати `findById()`. Коректний ID із результатом `null` означає 404, некоректний формат — 400.

### 6. Чим $match відрізняється від $group?

`$match` відбирає документи за умовами. `$group` об’єднує їх за ключем і обчислює показники груп.

### 7. Як $cond рахує active та inactive?

Для кожного документа повертає 1, якщо статус відповідає умові, і 0 інакше. `$sum` підсумовує ці значення.

### 8. Як $project змінює відповідь?

Вибирає або виключає поля, перейменовує їх і формує обчислені значення, наприклад `location` із ключа `_id`.

### 9. Чому важливий порядок $sort і $limit?

Сортування перед обмеженням знаходить найбільші значення серед усієї вибірки. Обмеження перед сортуванням відкине частину можливих результатів.

### 10. Як $facet повертає сторінку і кількість?

У гілці `data` виконує `$skip` і `$limit`, а в гілці метаданих — `$count` над тією самою відфільтрованою вибіркою.

### 11. Як розрізнити COLLSCAN та IXSCAN?

У плані `explain()` COLLSCAN позначає перегляд колекції, IXSCAN — перегляд індексу. Додатково порівнюють `totalDocsExamined`, `totalKeysExamined` і `nReturned`.

### 12. Чому не можна публікувати MONGODB_URI і як передати його на Render?

URI містить облікові дані бази. Локально його зберігають у проігнорованому `.env`, на Render — у Environment Variables.

## Висновок

Express-сервер підключено до MongoDB Atlas. У Postman перевірено CRUD, валідацію, пошук, пагінацію та агрегації.

Індекси створено; Explain підтвердив використання `location_1`.

Сервер опубліковано на Render, а публічний endpoint статистики повернув `200 OK` та очікувані показники 30 навчальних датчиків.

## Джерело

Методичні вказівки до лабораторної роботи №12 «Операції CRUD та пошук даних з використанням агрегацій в MongoDB», наданий файл «12 лабораторна.docx» та навчальний архів «12_lab.zip».

Фактичні результати наведено за скриншотами виконання роботи у Postman, MongoDB Atlas і Render.