# شاشة العمليات المخزنية: تسوية وجرد وتحويل الأصناف
from datetime import datetime
from qwairah_soft_core_database import get_connection, init_db, check_trial_and_increment

def adjust_inventory(ref_no: str, item_id: int, new_qty: float, notes: str = "تسوية مخزنية") -> dict:
    init_db()
    conn = get_connection()
    allowed, status_msg = check_trial_and_increment(conn)
    if not allowed:
        conn.close()
        return {"ok": False, "error": status_msg, "return_to": "previous_screen"}

    item = conn.execute("SELECT stock_qty, cost_price FROM items WHERE id = ?", (item_id,)).fetchone()
    if not item:
        conn.close()
        return {"ok": False, "error": "الصنف غير موجود", "return_to": "previous_screen"}

    diff = round(new_qty - item["stock_qty"], 2)
    value_diff = round(diff * item["cost_price"], 2)
    now = datetime.now().isoformat(timespec="seconds")

    conn.execute("""
        INSERT INTO transactions (
            tx_type, ref_no, tx_date, item_id, quantity, unit_price, total_amount, notes, created_at
        ) VALUES ('مخزنية', ?, ?, ?, ?, ?, ?, ?, ?)
    """, (ref_no, now[:10], item_id, diff, item["cost_price"], value_diff, notes, now))

    conn.execute("UPDATE items SET stock_qty = ? WHERE id = ?", (new_qty, item_id))
    conn.execute("UPDATE accounts SET balance = balance + ? WHERE code = '102'", (value_diff,))
    conn.commit()
    conn.close()
    return {"ok": True, "ref_no": ref_no, "new_qty": new_qty, "value_diff": value_diff, "return_to": "previous_screen"}
