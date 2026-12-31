# شاشة التنبيهات
from qwairah_soft_core_database import get_connection, init_db

def list_alerts(mark_all_read: bool = False) -> dict:
    init_db()
    conn = get_connection()
    if mark_all_read:
        conn.execute("UPDATE alerts SET is_read = 1")
        conn.commit()
    rows = [dict(r) for r in conn.execute("SELECT * FROM alerts ORDER BY id DESC").fetchall()]
    conn.close()
    return {"screen_id": "alerts_screen", "alerts": rows, "return_to": "previous_screen"}
