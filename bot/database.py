from __future__ import annotations

import json
import sqlite3
from datetime import datetime
from pathlib import Path
from typing import Any

try:
    from .seed_data import DEFAULT_CATEGORIES, DEFAULT_MENU_ITEMS, default_settings
except ImportError:
    from seed_data import DEFAULT_CATEGORIES, DEFAULT_MENU_ITEMS, default_settings


ORDER_STATUSES = {"new", "accepted", "cooking", "completed", "cancelled"}
BOOKING_STATUSES = {"new", "confirmed", "cancelled"}
BANQUET_STATUSES = {"new", "contacted", "confirmed", "cancelled"}
SETTINGS_KEYS = {
    "restaurant_name",
    "phone",
    "address",
    "working_hours",
    "telegram_username",
    "theme_color",
}


def _now_iso() -> str:
    return datetime.now().isoformat(timespec="seconds")


def _connect(database_path: Path) -> sqlite3.Connection:
    connection = sqlite3.connect(database_path)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db(database_path: Path, *, default_config: dict[str, str]) -> None:
    with _connect(database_path) as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS submissions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                kind TEXT NOT NULL,
                customer_name TEXT NOT NULL,
                phone TEXT NOT NULL,
                payload TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS categories (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS menu_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                category TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                price REAL NOT NULL,
                image_url TEXT NOT NULL DEFAULT '',
                badge TEXT NOT NULL DEFAULT '',
                is_available INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                FOREIGN KEY (category) REFERENCES categories(id)
            );

            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                phone TEXT NOT NULL,
                comment TEXT NOT NULL DEFAULT '',
                total_price REAL NOT NULL,
                status TEXT NOT NULL DEFAULT 'new',
                created_at TEXT NOT NULL,
                legacy_submission_id INTEGER UNIQUE
            );

            CREATE TABLE IF NOT EXISTS order_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id INTEGER NOT NULL,
                menu_item_id INTEGER,
                title TEXT NOT NULL,
                price REAL NOT NULL,
                quantity INTEGER NOT NULL,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
                FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS bookings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                guests INTEGER NOT NULL,
                date TEXT NOT NULL,
                time TEXT NOT NULL,
                comment TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'new',
                created_at TEXT NOT NULL,
                legacy_submission_id INTEGER UNIQUE
            );

            CREATE TABLE IF NOT EXISTS banquet_requests (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                event_type TEXT NOT NULL,
                guests INTEGER NOT NULL,
                date TEXT NOT NULL,
                budget TEXT NOT NULL,
                comment TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'new',
                created_at TEXT NOT NULL,
                legacy_submission_id INTEGER UNIQUE
            );

            CREATE TABLE IF NOT EXISTS app_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            """
        )

        connection.executemany(
            "INSERT OR IGNORE INTO categories (id, title) VALUES (:id, :title)",
            DEFAULT_CATEGORIES,
        )

        menu_items_count = connection.execute("SELECT COUNT(*) FROM menu_items").fetchone()[0]
        if menu_items_count == 0:
            connection.executemany(
                """
                INSERT INTO menu_items (
                    category, title, description, price, image_url, badge, is_available, created_at
                )
                VALUES (
                    :category, :title, :description, :price, :image_url, :badge, :is_available, :created_at
                )
                """,
                [{**item, "created_at": _now_iso()} for item in DEFAULT_MENU_ITEMS],
            )

        connection.executemany(
            "INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)",
            list(default_config.items()),
        )
        connection.commit()

    migrate_legacy_submissions(database_path)


def migrate_legacy_submissions(database_path: Path) -> None:
    with _connect(database_path) as connection:
        submissions = connection.execute(
            """
            SELECT id, kind, customer_name, phone, payload, created_at
            FROM submissions
            ORDER BY id
            """
        ).fetchall()

        for row in submissions:
            payload = json.loads(row["payload"])
            if row["kind"] == "order":
                exists = connection.execute(
                    "SELECT 1 FROM orders WHERE legacy_submission_id = ?",
                    (row["id"],),
                ).fetchone()
                if exists:
                    continue

                cursor = connection.execute(
                    """
                    INSERT INTO orders (
                        customer_name, phone, comment, total_price, status, created_at, legacy_submission_id
                    )
                    VALUES (?, ?, ?, ?, 'new', ?, ?)
                    """,
                    (
                        row["customer_name"],
                        row["phone"],
                        payload.get("comment", ""),
                        float(payload.get("total_amount", 0)),
                        row["created_at"],
                        row["id"],
                    ),
                )
                order_id = int(cursor.lastrowid)
                items = payload.get("items", [])
                connection.executemany(
                    """
                    INSERT INTO order_items (order_id, menu_item_id, title, price, quantity)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    [
                        (
                            order_id,
                            item.get("id"),
                            item.get("name", "Позиция"),
                            float(item.get("price", 0)),
                            int(item.get("quantity", 1)),
                        )
                        for item in items
                    ],
                )
                continue

            if row["kind"] == "booking":
                exists = connection.execute(
                    "SELECT 1 FROM bookings WHERE legacy_submission_id = ?",
                    (row["id"],),
                ).fetchone()
                if exists:
                    continue
                connection.execute(
                    """
                    INSERT INTO bookings (
                        name, phone, guests, date, time, comment, status, created_at, legacy_submission_id
                    )
                    VALUES (?, ?, ?, ?, ?, ?, 'new', ?, ?)
                    """,
                    (
                        row["customer_name"],
                        row["phone"],
                        int(payload.get("guests", 1)),
                        payload.get("booking_date", ""),
                        payload.get("booking_time", ""),
                        payload.get("comment", ""),
                        row["created_at"],
                        row["id"],
                    ),
                )
                continue

            if row["kind"] == "banquet":
                exists = connection.execute(
                    "SELECT 1 FROM banquet_requests WHERE legacy_submission_id = ?",
                    (row["id"],),
                ).fetchone()
                if exists:
                    continue
                connection.execute(
                    """
                    INSERT INTO banquet_requests (
                        name, phone, event_type, guests, date, budget, comment, status, created_at, legacy_submission_id
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)
                    """,
                    (
                        row["customer_name"],
                        row["phone"],
                        payload.get("event_type", ""),
                        int(payload.get("guests", 5)),
                        payload.get("event_date", ""),
                        payload.get("budget", ""),
                        payload.get("comment", ""),
                        row["created_at"],
                        row["id"],
                    ),
                )

        connection.commit()


def _menu_item_from_row(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "category": row["category"],
        "title": row["title"],
        "description": row["description"],
        "price": row["price"],
        "image_url": row["image_url"],
        "badge": row["badge"],
        "is_available": bool(row["is_available"]),
        "created_at": row["created_at"],
    }


def list_categories(database_path: Path) -> list[dict[str, str]]:
    with _connect(database_path) as connection:
        rows = connection.execute("SELECT id, title FROM categories ORDER BY rowid").fetchall()
    return [{"id": row["id"], "title": row["title"]} for row in rows]


def list_public_menu_items(database_path: Path) -> list[dict[str, Any]]:
    with _connect(database_path) as connection:
        rows = connection.execute(
            """
            SELECT id, category, title, description, price, image_url, badge, is_available, created_at
            FROM menu_items
            WHERE is_available = 1
            ORDER BY created_at ASC, id ASC
            """
        ).fetchall()
    return [_menu_item_from_row(row) for row in rows]


def list_admin_menu_items(database_path: Path) -> list[dict[str, Any]]:
    with _connect(database_path) as connection:
        rows = connection.execute(
            """
            SELECT id, category, title, description, price, image_url, badge, is_available, created_at
            FROM menu_items
            ORDER BY created_at ASC, id ASC
            """
        ).fetchall()
    return [_menu_item_from_row(row) for row in rows]


def create_menu_item(database_path: Path, payload: dict[str, Any]) -> dict[str, Any]:
    with _connect(database_path) as connection:
        cursor = connection.execute(
            """
            INSERT INTO menu_items (
                category, title, description, price, image_url, badge, is_available, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload["category"],
                payload["title"],
                payload.get("description", ""),
                payload["price"],
                payload.get("image_url", ""),
                payload.get("badge", ""),
                int(payload.get("is_available", True)),
                _now_iso(),
            ),
        )
        item_id = int(cursor.lastrowid)
        connection.commit()
    return get_menu_item(database_path, item_id)


def get_menu_item(database_path: Path, item_id: int) -> dict[str, Any]:
    with _connect(database_path) as connection:
        row = connection.execute(
            """
            SELECT id, category, title, description, price, image_url, badge, is_available, created_at
            FROM menu_items
            WHERE id = ?
            """,
            (item_id,),
        ).fetchone()
    if row is None:
        raise KeyError(item_id)
    return _menu_item_from_row(row)


def update_menu_item(database_path: Path, item_id: int, payload: dict[str, Any]) -> dict[str, Any]:
    with _connect(database_path) as connection:
        cursor = connection.execute(
            """
            UPDATE menu_items
            SET category = ?, title = ?, description = ?, price = ?, image_url = ?, badge = ?, is_available = ?
            WHERE id = ?
            """,
            (
                payload["category"],
                payload["title"],
                payload.get("description", ""),
                payload["price"],
                payload.get("image_url", ""),
                payload.get("badge", ""),
                int(payload.get("is_available", True)),
                item_id,
            ),
        )
        if cursor.rowcount == 0:
            raise KeyError(item_id)
        connection.commit()
    return get_menu_item(database_path, item_id)


def delete_menu_item(database_path: Path, item_id: int) -> None:
    with _connect(database_path) as connection:
        cursor = connection.execute("DELETE FROM menu_items WHERE id = ?", (item_id,))
        if cursor.rowcount == 0:
            raise KeyError(item_id)
        connection.commit()


def toggle_menu_item(database_path: Path, item_id: int) -> dict[str, Any]:
    item = get_menu_item(database_path, item_id)
    return update_menu_item(database_path, item_id, {**item, "is_available": not item["is_available"]})


def create_order(database_path: Path, payload: dict[str, Any]) -> int:
    with _connect(database_path) as connection:
        cursor = connection.execute(
            """
            INSERT INTO orders (customer_name, phone, comment, total_price, status, created_at)
            VALUES (?, ?, ?, ?, 'new', ?)
            """,
            (
                payload["customer_name"],
                payload["phone"],
                payload.get("comment", ""),
                payload["total_amount"],
                _now_iso(),
            ),
        )
        order_id = int(cursor.lastrowid)
        connection.executemany(
            """
            INSERT INTO order_items (order_id, menu_item_id, title, price, quantity)
            VALUES (?, ?, ?, ?, ?)
            """,
            [
                (
                    order_id,
                    item.get("id"),
                    item["name"],
                    item["price"],
                    item["quantity"],
                )
                for item in payload["items"]
            ],
        )
        connection.execute(
            """
            INSERT INTO submissions (kind, customer_name, phone, payload, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                "order",
                payload["customer_name"],
                payload["phone"],
                json.dumps(payload, ensure_ascii=False),
                _now_iso(),
            ),
        )
        connection.commit()
    return order_id


def create_booking(database_path: Path, payload: dict[str, Any]) -> int:
    with _connect(database_path) as connection:
        cursor = connection.execute(
            """
            INSERT INTO bookings (name, phone, guests, date, time, comment, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 'new', ?)
            """,
            (
                payload["customer_name"],
                payload["phone"],
                payload["guests"],
                payload["booking_date"],
                payload["booking_time"],
                payload.get("comment", ""),
                _now_iso(),
            ),
        )
        booking_id = int(cursor.lastrowid)
        connection.execute(
            """
            INSERT INTO submissions (kind, customer_name, phone, payload, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                "booking",
                payload["customer_name"],
                payload["phone"],
                json.dumps(payload, ensure_ascii=False),
                _now_iso(),
            ),
        )
        connection.commit()
    return booking_id


def create_banquet_request(database_path: Path, payload: dict[str, Any]) -> int:
    with _connect(database_path) as connection:
        cursor = connection.execute(
            """
            INSERT INTO banquet_requests (name, phone, event_type, guests, date, budget, comment, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?)
            """,
            (
                payload["customer_name"],
                payload["phone"],
                payload["event_type"],
                payload["guests"],
                payload["event_date"],
                payload["budget"],
                payload.get("comment", ""),
                _now_iso(),
            ),
        )
        request_id = int(cursor.lastrowid)
        connection.execute(
            """
            INSERT INTO submissions (kind, customer_name, phone, payload, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                "banquet",
                payload["customer_name"],
                payload["phone"],
                json.dumps(payload, ensure_ascii=False),
                _now_iso(),
            ),
        )
        connection.commit()
    return request_id


def list_orders(database_path: Path) -> list[dict[str, Any]]:
    with _connect(database_path) as connection:
        orders = connection.execute(
            """
            SELECT id, customer_name, phone, comment, total_price, status, created_at
            FROM orders
            ORDER BY datetime(created_at) DESC, id DESC
            """
        ).fetchall()
        items = connection.execute(
            """
            SELECT id, order_id, menu_item_id, title, price, quantity
            FROM order_items
            ORDER BY id ASC
            """
        ).fetchall()

    items_by_order: dict[int, list[dict[str, Any]]] = {}
    for item in items:
        items_by_order.setdefault(item["order_id"], []).append(
            {
                "id": item["id"],
                "menu_item_id": item["menu_item_id"],
                "title": item["title"],
                "price": item["price"],
                "quantity": item["quantity"],
            }
        )

    return [
        {
            "id": row["id"],
            "customer_name": row["customer_name"],
            "phone": row["phone"],
            "comment": row["comment"],
            "total_price": row["total_price"],
            "status": row["status"],
            "created_at": row["created_at"],
            "items": items_by_order.get(row["id"], []),
        }
        for row in orders
    ]


def update_order_status(database_path: Path, order_id: int, status: str) -> dict[str, Any]:
    if status not in ORDER_STATUSES:
        raise ValueError(status)
    with _connect(database_path) as connection:
        cursor = connection.execute("UPDATE orders SET status = ? WHERE id = ?", (status, order_id))
        if cursor.rowcount == 0:
            raise KeyError(order_id)
        connection.commit()
    return next(order for order in list_orders(database_path) if order["id"] == order_id)


def list_bookings(database_path: Path) -> list[dict[str, Any]]:
    with _connect(database_path) as connection:
        rows = connection.execute(
            """
            SELECT id, name, phone, guests, date, time, comment, status, created_at
            FROM bookings
            ORDER BY datetime(created_at) DESC, id DESC
            """
        ).fetchall()
    return [dict(row) for row in rows]


def update_booking_status(database_path: Path, booking_id: int, status: str) -> dict[str, Any]:
    if status not in BOOKING_STATUSES:
        raise ValueError(status)
    with _connect(database_path) as connection:
        cursor = connection.execute("UPDATE bookings SET status = ? WHERE id = ?", (status, booking_id))
        if cursor.rowcount == 0:
            raise KeyError(booking_id)
        connection.commit()
    return next(booking for booking in list_bookings(database_path) if booking["id"] == booking_id)


def list_banquets(database_path: Path) -> list[dict[str, Any]]:
    with _connect(database_path) as connection:
        rows = connection.execute(
            """
            SELECT id, name, phone, event_type, guests, date, budget, comment, status, created_at
            FROM banquet_requests
            ORDER BY datetime(created_at) DESC, id DESC
            """
        ).fetchall()
    return [dict(row) for row in rows]


def update_banquet_status(database_path: Path, request_id: int, status: str) -> dict[str, Any]:
    if status not in BANQUET_STATUSES:
        raise ValueError(status)
    with _connect(database_path) as connection:
        cursor = connection.execute(
            "UPDATE banquet_requests SET status = ? WHERE id = ?",
            (status, request_id),
        )
        if cursor.rowcount == 0:
            raise KeyError(request_id)
        connection.commit()
    return next(item for item in list_banquets(database_path) if item["id"] == request_id)


def get_dashboard_stats(database_path: Path) -> dict[str, Any]:
    with _connect(database_path) as connection:
        orders_count = connection.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
        bookings_count = connection.execute("SELECT COUNT(*) FROM bookings").fetchone()[0]
        banquets_count = connection.execute("SELECT COUNT(*) FROM banquet_requests").fetchone()[0]
        total_sales = connection.execute("SELECT COALESCE(SUM(total_price), 0) FROM orders").fetchone()[0]
        new_orders = connection.execute("SELECT COUNT(*) FROM orders WHERE status = 'new'").fetchone()[0]
        new_bookings = connection.execute("SELECT COUNT(*) FROM bookings WHERE status = 'new'").fetchone()[0]
        new_banquets = connection.execute("SELECT COUNT(*) FROM banquet_requests WHERE status = 'new'").fetchone()[0]
    return {
        "orders_count": orders_count,
        "bookings_count": bookings_count,
        "banquets_count": banquets_count,
        "total_sales": total_sales,
        "new_requests": new_orders + new_bookings + new_banquets,
    }


def get_settings(database_path: Path) -> dict[str, str]:
    with _connect(database_path) as connection:
        rows = connection.execute("SELECT key, value FROM app_settings ORDER BY key").fetchall()
    values = {row["key"]: row["value"] for row in rows}
    return values


def update_settings(database_path: Path, payload: dict[str, str]) -> dict[str, str]:
    unknown_keys = set(payload) - SETTINGS_KEYS
    if unknown_keys:
        raise ValueError(", ".join(sorted(unknown_keys)))
    with _connect(database_path) as connection:
        connection.executemany(
            """
            INSERT INTO app_settings (key, value)
            VALUES (?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value
            """,
            list(payload.items()),
        )
        connection.commit()
    return get_settings(database_path)


def build_default_config(
    *,
    restaurant_name: str,
    phone: str,
    address: str,
    working_hours: str,
    telegram_username: str,
    theme_color: str,
) -> dict[str, str]:
    return default_settings(
        restaurant_name=restaurant_name,
        phone=phone,
        address=address,
        working_hours=working_hours,
        telegram_username=telegram_username,
        theme_color=theme_color,
    )
