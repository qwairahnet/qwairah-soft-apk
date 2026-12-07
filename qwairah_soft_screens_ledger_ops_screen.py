# شاشة قيود وحسابات: عرض العمليات والإقفال السنوي وتصفير الأرصدة المؤقتة
from datetime import datetime
from qwairah_soft_core_database import get_connection, init_db

def close_fiscal_year() -> dict:
    init_db()
    conn = get_connection()
    revenues = conn.execute("SELECT COALESCE(SUM(balance), 0) AS total FROM accounts WHERE main_category = 'الإيرادات'").fetchone()["total"]
    expenses = conn.execute("SELECT COALESCE(SUM(balance), 0) AS total FROM accounts WHERE main_category = 'المصروفات'").fetchone()["total"]
    net_income = round(revenues - expenses, 2)

    conn.execute("UPDATE accounts SET balance = balance + ? WHERE code = '202'", (net_income,))
    conn.execute("UPDATE accounts SET balance = 0.0 WHERE main_category IN ('الإيرادات', 'المصروفات')")
    conn.execute(
        "UPDATE system_meta SET fiscal_year_closed = 1, updated_at = ? WHERE id = 1",
        (datetime.now().isoformat(timespec="seconds"),)
    )
    conn.commit()
    conn.close()
    return {"ok": True, "revenues": revenues, "expenses": expenses, "net_income": net_income, "return_to": "previous_screen"}
