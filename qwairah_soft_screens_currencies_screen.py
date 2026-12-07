# شاشة العملات: إدارة العملات وأسعار الصرف
import sqlite3
from qwairah_soft_core_database import get_connection, init_db

def upsert_currency(code: str, name: str, symbol: str, rate_to_base: float, is_base: int = 0) -> dict:
    init_db()
    conn = get_connection()
    try:
        if is_base == 1:
            conn.execute("UPDATE currencies SET is_base = 0")
            rate_to_base = 1.0
        conn.execute("""
            INSERT INTO currencies (code, name, symbol, rate_to_base, is_base)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(code) DO UPDATE SET
                name = excluded.name,
                symbol = excluded.symbol,
                rate_to_base = excluded.rate_to_base,
                is_base = excluded.is_base
        """, (code.upper().strip(), name.strip(), symbol.strip(), rate_to_base, is_base))
        conn.commit()
        return {"ok": True, "code": code.upper().strip(), "return_to": "previous_screen"}
    except sqlite3.Error as e:
        return {"ok": False, "error": str(e), "return_to": "previous_screen"}
    finally:
        conn.close()
