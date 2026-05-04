from __future__ import annotations

from aiogram.types import KeyboardButton, ReplyKeyboardMarkup, WebAppInfo


def main_keyboard(webapp_url: str | None = None) -> ReplyKeyboardMarkup:
    keyboard = []
    if webapp_url:
        keyboard.append(
            [
                KeyboardButton(
                    text="🍽 Открыть меню ресторана",
                    web_app=WebAppInfo(url=webapp_url),
                )
            ]
        )
    else:
        keyboard.append([KeyboardButton(text="🍽 Открыть меню ресторана")])

    keyboard.extend(
        [
            [
                KeyboardButton(text="📅 Забронировать столик"),
                KeyboardButton(text="🎉 Банкет"),
            ],
            [KeyboardButton(text="☎️ Связаться")],
        ]
    )

    return ReplyKeyboardMarkup(
        keyboard=keyboard,
        resize_keyboard=True,
        input_field_placeholder="Выберите действие",
    )
