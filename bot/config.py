from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def _to_int(value: str | None) -> int | None:
    if not value:
        return None
    try:
        return int(value)
    except ValueError:
        return None


@dataclass(slots=True)
class Settings:
    bot_token: str
    admin_id: int | None
    admin_password: str
    webapp_url: str
    api_host: str
    api_port: int
    database_path: Path
    restaurant_name: str
    contact_phone: str
    contact_username: str
    restaurant_address: str
    working_hours: str
    theme_color: str


def get_settings() -> Settings:
    bot_token = os.getenv("BOT_TOKEN", "").strip()
    if not bot_token:
        raise RuntimeError("BOT_TOKEN is required. Add it to bot/.env")

    return Settings(
        bot_token=bot_token,
        admin_id=_to_int(os.getenv("ADMIN_ID")),
        admin_password=os.getenv("ADMIN_PASSWORD", "").strip(),
        webapp_url=os.getenv("WEBAPP_URL", "http://localhost:5173").strip(),
        api_host=os.getenv("API_HOST", os.getenv("BACKEND_HOST", "127.0.0.1")).strip(),
        api_port=int(os.getenv("API_PORT", os.getenv("BACKEND_PORT", "8000"))),
        database_path=BASE_DIR / "demo.sqlite3",
        restaurant_name=os.getenv("RESTAURANT_NAME", "Luma Bistro").strip(),
        contact_phone=os.getenv("CONTACT_PHONE", "+998 90 123 45 67").strip(),
        contact_username=os.getenv("CONTACT_USERNAME", "@luma_bistro_demo").strip(),
        restaurant_address=os.getenv("RESTAURANT_ADDRESS", "Demo Street 21, Tashkent").strip(),
        working_hours=os.getenv("WORKING_HOURS", "Ежедневно, 10:00 — 23:00").strip(),
        theme_color=os.getenv("THEME_COLOR", "#d67c1f").strip(),
    )
