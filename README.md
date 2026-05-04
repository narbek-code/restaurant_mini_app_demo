# restaurant_mini_app_demo

Демо-продукт для ресторанов: Telegram Mini App + админ-панель ресторана.

В проекте:

- `bot/` — Telegram-бот, FastAPI backend, SQLite.
- `webapp/` — React + Vite + Tailwind интерфейс Mini App и admin panel.

Что уже есть:

- меню ресторана и корзина
- формы заказа, брони и банкета
- отдельная админ-панель `/admin`
- CRUD для меню
- статусы заказов, броней и банкетов
- демо-настройки ресторана
- SQLite-хранилище
- Telegram-уведомления по новым заявкам и по смене статусов

## Архитектура

Backend создаёт и использует таблицы:

- `categories`
- `menu_items`
- `orders`
- `order_items`
- `bookings`
- `banquet_requests`
- `app_settings`

Старая таблица `submissions` сохранена и используется как legacy-log. На старте backend аккуратно мигрирует старые записи в новые таблицы.

## Переменные окружения

### `bot/.env`

Скопируйте пример:

```powershell
cd restaurant_mini_app_demo\bot
Copy-Item .env.example .env
```

Заполните:

```env
BOT_TOKEN=put_your_bot_token_here
ADMIN_ID=put_your_telegram_id_here
ADMIN_PASSWORD=demo_admin_123
WEBAPP_URL=https://your-ngrok-or-production-url
API_HOST=0.0.0.0
API_PORT=8000
RESTAURANT_NAME=Luma Bistro
CONTACT_PHONE=+998 90 123 45 67
CONTACT_USERNAME=@luma_bistro_demo
RESTAURANT_ADDRESS=Demo Street 21, Tashkent
WORKING_HOURS=Ежедневно, 10:00 — 23:00
THEME_COLOR=#d67c1f
```

Назначение:

- `BOT_TOKEN` — токен из `@BotFather`
- `ADMIN_ID` — Telegram ID администратора
- `ADMIN_PASSWORD` — пароль для admin API
- `WEBAPP_URL` — HTTPS URL Mini App для Telegram

### `webapp/.env`

Скопируйте пример:

```powershell
cd restaurant_mini_app_demo\webapp
Copy-Item .env.example .env
```

Заполните:

```env
VITE_API_URL=
VITE_ADMIN_API_URL=http://127.0.0.1:8000/admin
VITE_ADMIN_PASSWORD=demo_admin_123
```

Для локального Telegram Mini App теста `VITE_API_URL` лучше оставлять пустым. Тогда frontend будет отправлять запросы на относительные пути `/api/...`, а Vite proxy направит их в `http://localhost:8000`.

Для демо обычно удобно держать одинаковый пароль в `ADMIN_PASSWORD` и `VITE_ADMIN_PASSWORD`.

## Запуск backend

```powershell
cd restaurant_mini_app_demo\bot
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

Что поднимается:

- Telegram bot
- FastAPI на `http://127.0.0.1:8000`
- SQLite база `bot/demo.sqlite3`

Проверка:

```text
http://127.0.0.1:8000/api/health
```

## Запуск webapp

```powershell
cd restaurant_mini_app_demo\webapp
npm install
npm run dev
```

Публичный Mini App в браузере:

```text
http://localhost:5173
```

Админ-панель:

```text
http://localhost:5173/admin
```

## Как открыть Mini App в Telegram

Для локального Telegram Mini App теста нужен только один tunnel и 3 терминала.

1. Backend:

```powershell
cd restaurant_mini_app_demo\bot
python main.py
```

2. Webapp:

```powershell
cd restaurant_mini_app_demo\webapp
npm run dev
```

3. `ngrok` только для frontend:

```powershell
ngrok http 5173
```

4. Вставьте HTTPS URL в `bot/.env` как:

```env
WEBAPP_URL=https://your-ngrok-url.ngrok-free.dev
```

5. В `webapp/.env` оставьте:

```env
VITE_API_URL=
```

6. Перезапустите `python main.py`, если меняли `WEBAPP_URL`.
7. Откройте бота в Telegram и нажмите `/start`.

Важно:

- Telegram Web App работает только по `HTTPS`.
- `localtunnel` не нужен.
- второй `ngrok` для backend не нужен.
- `Vite` сам проксирует `/api` запросы на `http://localhost:8000`.

## Как открыть админку

1. Откройте `http://localhost:5173/admin`.
2. Введите `VITE_ADMIN_PASSWORD`.
3. Если backend защищён через `ADMIN_PASSWORD`, он должен совпадать с паролем, который вводится в UI.

Вкладки:

- `Dashboard`
- `Menu`
- `Orders`
- `Bookings`
- `Banquets`
- `Settings`

## Как добавлять блюда и менять цены

1. Откройте `/admin`.
2. Перейдите во вкладку `Menu`.
3. Справа заполните форму нового блюда или нажмите `Изменить` у существующего.
4. Измените название, описание, цену, категорию, `image_url`, `badge` и доступность блюда.
5. Сохраните изменения.

После сохранения блюдо попадает в SQLite и отображается в публичном Mini App.

## Как смотреть заявки

Во вкладках:

- `Orders` — имя, телефон, состав заказа, сумма, комментарий, статус, дата
- `Bookings` — имя, телефон, дата, время, гости, комментарий, статус
- `Banquets` — имя, телефон, дата, гости, тип события, бюджет, комментарий, статус

Поддерживаемые статусы:

- заказ: `new`, `accepted`, `cooking`, `completed`, `cancelled`
- бронь: `new`, `confirmed`, `cancelled`
- банкет: `new`, `contacted`, `confirmed`, `cancelled`

При смене статуса backend старается отправить уведомление админу в Telegram, если указан `ADMIN_ID`.

## Настройки ресторана

Во вкладке `Settings` можно менять:

- `restaurant name`
- `phone`
- `address`
- `working hours`
- `telegram username`
- `theme color`

Эти значения сохраняются в SQLite (`app_settings`) и используются Mini App.

## Полезные API

Публичные:

- `GET /api/menu`
- `GET /api/settings`
- `POST /api/order`
- `POST /api/booking`
- `POST /api/banquet`

Админские:

- `GET /admin/dashboard`
- `GET /admin/menu-items`
- `POST /admin/menu-items`
- `PUT /admin/menu-items/{id}`
- `DELETE /admin/menu-items/{id}`
- `PATCH /admin/menu-items/{id}/toggle`
- `GET /admin/orders`
- `PATCH /admin/orders/{id}/status`
- `GET /admin/bookings`
- `PATCH /admin/bookings/{id}/status`
- `GET /admin/banquets`
- `PATCH /admin/banquets/{id}/status`
- `GET /admin/settings`
- `PATCH /admin/settings`

## Проверка

Backend:

```powershell
python -m compileall bot
```

Frontend:

```powershell
cd webapp
npm run build
```

## Демо-ограничения

- проект не подключает платные API
- реальная онлайн-оплата не внедрена
- оплата оставлена как следующий этап
- авторизация в админке упрощённая, demo password only
