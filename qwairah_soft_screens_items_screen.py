# شاشة الأصناف: إضافة وتحديث الأصناف ومنع التكرار
import sqlite3
from datetime import datetime
from qwairah_soft_core_database import get_connection, init_db

def add_item(sku: str, name: str, unit: str, cost_price: float, sale_price: float, stock_qty: float = 0.0, min_stock: float = 5.0) -> dict:
    init_db()
    conn = get_connection()
    try:
        conn.execute("""
            INSERT INTO items (sku, name, unit, cost_price, sale_price, stock_qty, min_stock, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (sku.strip(), name.strip(), unit.strip(), cost_price, sale_price, stock_qty, min_stock, datetime.now().isoformat(timespec="seconds")))
        conn.commit()
        return {"ok": True, "name": name.strip(), "return_to": "previous_screen"}
    except sqlite3.IntegrityError:
        return {"ok": False, "error": "اسم الصنف أو رمزه مكرر", "return_to": "previous_screen"}
    finally:
        conn.close()

def list_items() -> list[dict]:
    init_db()
    conn = get_connection()
    rows = [dict(r) for r in conn.execute("SELECT * FROM items ORDER BY id DESC").fetchall()]
    conn.close()
    return rows
