from __future__ import annotations

import asyncio
import logging
from contextlib import suppress
from typing import Any, Literal

from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart
from aiogram.types import Message
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uvicorn

try:
    from .config import get_settings
    from .database import (
        BANQUET_STATUSES,
        BOOKING_STATUSES,
        ORDER_STATUSES,
        build_default_config,
        create_banquet_request,
        create_booking,
        create_menu_item,
        create_order,
        delete_menu_item,
        get_dashboard_stats,
        get_settings as get_app_settings,
        init_db,
        list_admin_menu_items,
        list_banquets,
        list_bookings,
        list_categories,
        list_orders,
        list_public_menu_items,
        toggle_menu_item,
        update_banquet_status,
        update_booking_status,
        update_menu_item,
        update_order_status,
        update_settings,
    )
    from .keyboards import main_keyboard
except ImportError:
    from config import get_settings
    from database import (
        BANQUET_STATUSES,
        BOOKING_STATUSES,
        ORDER_STATUSES,
        build_default_config,
        create_banquet_request,
        create_booking,
        create_menu_item,
        create_order,
        delete_menu_item,
        get_dashboard_stats,
        get_settings as get_app_settings,
        init_db,
        list_admin_menu_items,
        list_banquets,
        list_bookings,
        list_categories,
        list_orders,
        list_public_menu_items,
        toggle_menu_item,
        update_banquet_status,
        update_booking_status,
        update_menu_item,
        update_order_status,
        update_settings,
    )
    from keyboards import main_keyboard


logging.basicConfig(level=logging.INFO)
settings = get_settings()

bot = Bot(token=settings.bot_token)
dp = Dispatcher()


LOCAL_WEBAPP_WARNING = (
    "Mini App URL сейчас указан как localhost. Telegram открывает Web App только "
    "по HTTPS. Для теста используйте ngrok и укажите HTTPS-ссылку в WEBAPP_URL."
)


class OrderItem(BaseModel):
    id: int | None = None
    name: str = Field(min_length=1, max_length=120)
    price: float = Field(ge=0)
    quantity: int = Field(ge=1)


class OrderPayload(BaseModel):
    customer_name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=5, max_length=40)
    comment: str = Field(default="", max_length=500)
    total_amount: float = Field(ge=0)
    items: list[OrderItem] = Field(min_length=1)


class BookingPayload(BaseModel):
    customer_name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=5, max_length=40)
    booking_date: str = Field(min_length=4, max_length=20)
    booking_time: str = Field(min_length=3, max_length=10)
    guests: int = Field(ge=1, le=30)
    comment: str = Field(default="", max_length=500)


class BanquetPayload(BaseModel):
    customer_name: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=5, max_length=40)
    event_date: str = Field(min_length=4, max_length=20)
    guests: int = Field(ge=5, le=500)
    event_type: str = Field(min_length=2, max_length=80)
    budget: str = Field(min_length=1, max_length=80)
    comment: str = Field(default="", max_length=500)


class MenuItemPayload(BaseModel):
    category: str = Field(min_length=2, max_length=50)
    title: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=500)
    price: float = Field(ge=0)
    image_url: str = Field(default="", max_length=500)
    badge: str = Field(default="", max_length=60)
    is_available: bool = True


class StatusPayload(BaseModel):
    status: str = Field(min_length=2, max_length=24)


class SettingsPayload(BaseModel):
    restaurant_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=5, max_length=60)
    address: str = Field(min_length=5, max_length=200)
    working_hours: str = Field(min_length=3, max_length=120)
    telegram_username: str = Field(min_length=2, max_length=80)
    theme_color: str = Field(min_length=4, max_length=20)


def ensure_admin(x_admin_password: str | None = Header(default=None)) -> None:
    if settings.admin_password and x_admin_password != settings.admin_password:
        raise HTTPException(status_code=401, detail="Invalid admin password")


def format_money(amount: float) -> str:
    return f"{amount:,.0f}".replace(",", " ")


def format_order_message(order_id: int, payload: OrderPayload) -> str:
    items = "\n".join(
        f"• {item.name} x{item.quantity} — {format_money(item.price * item.quantity)}"
        for item in payload.items
    )
    return (
        f"🛒 Новый заказ #{order_id}\n"
        f"Ресторан: {settings.restaurant_name}\n"
        f"Имя: {payload.customer_name}\n"
        f"Телефон: {payload.phone}\n"
        f"Комментарий: {payload.comment or '—'}\n"
        f"Состав:\n{items}\n"
        f"Итого: {format_money(payload.total_amount)}"
    )


def format_booking_message(booking_id: int, payload: BookingPayload) -> str:
    return (
        f"📅 Бронь столика #{booking_id}\n"
        f"Ресторан: {settings.restaurant_name}\n"
        f"Имя: {payload.customer_name}\n"
        f"Телефон: {payload.phone}\n"
        f"Дата: {payload.booking_date}\n"
        f"Время: {payload.booking_time}\n"
        f"Гостей: {payload.guests}\n"
        f"Комментарий: {payload.comment or '—'}"
    )


def format_banquet_message(banquet_id: int, payload: BanquetPayload) -> str:
    return (
        f"🎉 Заявка на банкет #{banquet_id}\n"
        f"Ресторан: {settings.restaurant_name}\n"
        f"Имя: {payload.customer_name}\n"
        f"Телефон: {payload.phone}\n"
        f"Дата: {payload.event_date}\n"
        f"Гостей: {payload.guests}\n"
        f"Тип мероприятия: {payload.event_type}\n"
        f"Бюджет: {payload.budget}\n"
        f"Комментарий: {payload.comment or '—'}"
    )


def format_status_change_message(kind: str, item_id: int, customer_name: str, status: str) -> str:
    return (
        f"🔔 Обновлён статус {kind} #{item_id}\n"
        f"Ресторан: {settings.restaurant_name}\n"
        f"Клиент: {customer_name}\n"
        f"Новый статус: {status}"
    )


async def notify_admin(text: str) -> None:
    if not settings.admin_id:
        logging.info("ADMIN_ID is not set. Skipping admin notification.")
        return

    try:
        await bot.send_message(chat_id=settings.admin_id, text=text)
    except Exception:
        logging.exception("Failed to notify admin")


def has_telegram_safe_webapp_url(url: str) -> bool:
    normalized = url.strip().lower()
    if not normalized:
        return False
    if normalized.startswith("http://localhost") or normalized.startswith("http://127.0.0.1"):
        return False
    return normalized.startswith("https://")


def current_keyboard():
    if has_telegram_safe_webapp_url(settings.webapp_url):
        return main_keyboard(settings.webapp_url)
    return main_keyboard()


app = FastAPI(title="Restaurant Mini App Demo API", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup() -> None:
    init_db(
        settings.database_path,
        default_config=build_default_config(
            restaurant_name=settings.restaurant_name,
            phone=settings.contact_phone,
            address=settings.restaurant_address,
            working_hours=settings.working_hours,
            telegram_username=settings.contact_username,
            theme_color=settings.theme_color,
        ),
    )


@app.get("/api/health")
async def healthcheck() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/menu")
async def get_public_menu() -> dict[str, Any]:
    return {
        "categories": list_categories(settings.database_path),
        "items": list_public_menu_items(settings.database_path),
    }


@app.get("/api/settings")
async def get_public_settings() -> dict[str, str]:
    return get_app_settings(settings.database_path)


@app.post("/api/order")
@app.post("/order", include_in_schema=False)
async def create_order_endpoint(payload: OrderPayload) -> dict[str, Any]:
    calculated_total = sum(item.price * item.quantity for item in payload.items)
    if abs(calculated_total - payload.total_amount) > 0.01:
        raise HTTPException(status_code=400, detail="Total amount does not match items sum")

    record_id = create_order(settings.database_path, payload.model_dump())
    await notify_admin(format_order_message(record_id, payload))
    return {"ok": True, "message": "✅ Заявка отправлена", "id": record_id}


@app.post("/api/booking")
@app.post("/booking", include_in_schema=False)
async def create_booking_endpoint(payload: BookingPayload) -> dict[str, Any]:
    record_id = create_booking(settings.database_path, payload.model_dump())
    await notify_admin(format_booking_message(record_id, payload))
    return {"ok": True, "message": "✅ Заявка отправлена", "id": record_id}


@app.post("/api/banquet")
@app.post("/banquet", include_in_schema=False)
async def create_banquet_endpoint(payload: BanquetPayload) -> dict[str, Any]:
    record_id = create_banquet_request(settings.database_path, payload.model_dump())
    await notify_admin(format_banquet_message(record_id, payload))
    return {"ok": True, "message": "✅ Заявка отправлена", "id": record_id}


@app.get("/admin/dashboard", dependencies=[Depends(ensure_admin)])
async def get_admin_dashboard() -> dict[str, Any]:
    return get_dashboard_stats(settings.database_path)


@app.get("/admin/menu-items", dependencies=[Depends(ensure_admin)])
async def get_admin_menu_items() -> dict[str, Any]:
    return {
        "categories": list_categories(settings.database_path),
        "items": list_admin_menu_items(settings.database_path),
    }


@app.post("/admin/menu-items", dependencies=[Depends(ensure_admin)])
async def create_admin_menu_item(payload: MenuItemPayload) -> dict[str, Any]:
    return create_menu_item(settings.database_path, payload.model_dump())


@app.put("/admin/menu-items/{item_id}", dependencies=[Depends(ensure_admin)])
async def update_admin_menu_item(item_id: int, payload: MenuItemPayload) -> dict[str, Any]:
    try:
        return update_menu_item(settings.database_path, item_id, payload.model_dump())
    except KeyError as error:
        raise HTTPException(status_code=404, detail="Menu item not found") from error


@app.delete("/admin/menu-items/{item_id}", dependencies=[Depends(ensure_admin)])
async def delete_admin_menu_item(item_id: int) -> dict[str, bool]:
    try:
        delete_menu_item(settings.database_path, item_id)
    except KeyError as error:
        raise HTTPException(status_code=404, detail="Menu item not found") from error
    return {"ok": True}


@app.patch("/admin/menu-items/{item_id}/toggle", dependencies=[Depends(ensure_admin)])
async def toggle_admin_menu_item(item_id: int) -> dict[str, Any]:
    try:
        return toggle_menu_item(settings.database_path, item_id)
    except KeyError as error:
        raise HTTPException(status_code=404, detail="Menu item not found") from error


@app.get("/admin/orders", dependencies=[Depends(ensure_admin)])
async def get_admin_orders() -> list[dict[str, Any]]:
    return list_orders(settings.database_path)


@app.patch("/admin/orders/{order_id}/status", dependencies=[Depends(ensure_admin)])
async def patch_admin_order_status(order_id: int, payload: StatusPayload) -> dict[str, Any]:
    if payload.status not in ORDER_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid order status")
    try:
        order = update_order_status(settings.database_path, order_id, payload.status)
    except KeyError as error:
        raise HTTPException(status_code=404, detail="Order not found") from error
    await notify_admin(format_status_change_message("заказа", order_id, order["customer_name"], payload.status))
    return order


@app.get("/admin/bookings", dependencies=[Depends(ensure_admin)])
async def get_admin_bookings() -> list[dict[str, Any]]:
    return list_bookings(settings.database_path)


@app.patch("/admin/bookings/{booking_id}/status", dependencies=[Depends(ensure_admin)])
async def patch_admin_booking_status(booking_id: int, payload: StatusPayload) -> dict[str, Any]:
    if payload.status not in BOOKING_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid booking status")
    try:
        booking = update_booking_status(settings.database_path, booking_id, payload.status)
    except KeyError as error:
        raise HTTPException(status_code=404, detail="Booking not found") from error
    await notify_admin(format_status_change_message("брони", booking_id, booking["name"], payload.status))
    return booking


@app.get("/admin/banquets", dependencies=[Depends(ensure_admin)])
async def get_admin_banquets() -> list[dict[str, Any]]:
    return list_banquets(settings.database_path)


@app.patch("/admin/banquets/{request_id}/status", dependencies=[Depends(ensure_admin)])
async def patch_admin_banquet_status(request_id: int, payload: StatusPayload) -> dict[str, Any]:
    if payload.status not in BANQUET_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid banquet status")
    try:
        banquet = update_banquet_status(settings.database_path, request_id, payload.status)
    except KeyError as error:
        raise HTTPException(status_code=404, detail="Banquet request not found") from error
    await notify_admin(format_status_change_message("банкета", request_id, banquet["name"], payload.status))
    return banquet


@app.get("/admin/settings", dependencies=[Depends(ensure_admin)])
async def get_admin_settings() -> dict[str, str]:
    return get_app_settings(settings.database_path)


@app.patch("/admin/settings", dependencies=[Depends(ensure_admin)])
async def patch_admin_settings(payload: SettingsPayload) -> dict[str, str]:
    return update_settings(settings.database_path, payload.model_dump())


@dp.message(CommandStart())
async def command_start(message: Message) -> None:
    greeting = (
        f"Добро пожаловать в {settings.restaurant_name}.\n\n"
        "Это демо Telegram Mini App для ресторана:\n"
        "• интерактивное меню\n"
        "• корзина и заявка на заказ\n"
        "• бронь столика\n"
        "• заявка на банкет\n"
        "• акции и контакты\n\n"
        "Нажмите кнопку ниже, чтобы открыть Mini App."
    )
    if not has_telegram_safe_webapp_url(settings.webapp_url):
        greeting = f"{greeting}\n\n{LOCAL_WEBAPP_WARNING}"
    await message.answer(greeting, reply_markup=current_keyboard())


@dp.message(F.text == "🍽 Открыть меню ресторана")
async def menu_hint(message: Message) -> None:
    if has_telegram_safe_webapp_url(settings.webapp_url):
        await message.answer(
            "Используйте Web App кнопку из клавиатуры Telegram, чтобы открыть меню.",
            reply_markup=current_keyboard(),
        )
        return

    await message.answer(LOCAL_WEBAPP_WARNING, reply_markup=current_keyboard())


@dp.message(F.text == "📅 Забронировать столик")
async def booking_hint(message: Message) -> None:
    await message.answer(
        "Откройте Mini App и перейдите в раздел бронирования. "
        "Там можно выбрать дату, время и количество гостей.",
        reply_markup=current_keyboard(),
    )


@dp.message(F.text == "🎉 Банкет")
async def banquet_hint(message: Message) -> None:
    await message.answer(
        "Откройте Mini App и заполните форму банкета. "
        "Заявка сразу уйдёт администратору в Telegram.",
        reply_markup=current_keyboard(),
    )


@dp.message(F.text == "☎️ Связаться")
async def contact_hint(message: Message) -> None:
    current_settings = get_app_settings(settings.database_path)
    await message.answer(
        f"Связаться с рестораном:\n"
        f"Телефон: {current_settings.get('phone', settings.contact_phone)}\n"
        f"Telegram: {current_settings.get('telegram_username', settings.contact_username)}",
        reply_markup=current_keyboard(),
    )


async def run_api() -> None:
    config = uvicorn.Config(
        app=app,
        host=settings.api_host,
        port=settings.api_port,
        log_level="info",
    )
    server = uvicorn.Server(config)
    await server.serve()


async def main() -> None:
    api_task = asyncio.create_task(run_api())
    try:
        await dp.start_polling(bot)
    finally:
        api_task.cancel()
        with suppress(asyncio.CancelledError):
            await api_task
        await bot.session.close()


if __name__ == "__main__":
    asyncio.run(main())
