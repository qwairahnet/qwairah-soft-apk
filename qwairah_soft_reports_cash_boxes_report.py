# تقرير الصناديق والعملات (ملف مستقل)
from qwairah_soft_core_database import get_connection, init_db

def generate_cash_boxes_report() -> dict:
    init_db()
    conn = get_connection()
    boxes = [dict(r) for r in conn.execute("SELECT * FROM accounts WHERE account_type = 'صندوق' ORDER BY code ASC").fetchall()]
    currencies = [dict(r) for r in conn.execute("SELECT * FROM currencies ORDER BY is_base DESC, id ASC").fetchall()]
    conn.close()
    return {
        "report_id": "cash_boxes_report",
        "title": "تقرير الصناديق والعملات",
        "cash_boxes": boxes,
        "currencies": currencies,
        "total_cash": round(sum(b["balance"] for b in boxes), 2),
    }
