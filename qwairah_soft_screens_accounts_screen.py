# شاشة 6- الحسابات: دليل الحسابات وتصنيفاتها ومنع تكرار الأسماء
import sqlite3
from datetime import datetime
from qwairah_soft_core_database import get_connection, init_db

MAIN_CATEGORIES = ["الأصول", "الالتزامات وحقوق الملكية", "المصروفات", "الإيرادات"]

def add_account(
    code: str,
    name: str,
    main_category: str,
    sub_category: str,
    parent_id: int | None = None,
    account_type: str = "فرعي",
    opening_balance: float = 0.0,
) -> dict:
    if main_category not in MAIN_CATEGORIES:
        return {"ok": False, "error": "تصنيف رئيسي غير صالح", "return_to": "previous_screen"}

    init_db()
    conn = get_connection()
    try:
        conn.execute("""
            INSERT INTO accounts (code, name, main_category, sub_category, parent_id, account_type, opening_balance, balance, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (code.strip(), name.strip(), main_category, sub_category.strip(), parent_id, account_type, opening_balance, opening_balance, datetime.now().isoformat(timespec="seconds")))
        conn.commit()
        return {"ok": True, "name": name.strip(), "return_to": "previous_screen"}
    except sqlite3.IntegrityError:
        return {"ok": False, "error": "اسم الحساب أو رمزه مكرر مسبقاً", "return_to": "previous_screen"}
    finally:
        conn.close()

def list_accounts() -> list[dict]:
    init_db()
    conn = get_connection()
    rows = [dict(r) for r in conn.execute("SELECT * FROM accounts ORDER BY code ASC").fetchall()]
    conn.close()
    return rows
