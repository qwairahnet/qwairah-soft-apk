# شاشة 1- المبيعات: تحديث المخزون والصندوق والعميل وحساب المدفوع والمتبقي
from datetime import datetime
from qwairah_soft_core_database import get_connection, init_db, check_trial_and_increment, add_alert

def record_sale(
    ref_no: str,
    customer_account_id: int,
    cash_account_id: int,
    item_id: int,
    quantity: float,
    unit_price: float,
    paid_amount: float,
    notes: str = "",
) -> dict:
    init_db()
    conn = get_connection()
    allowed, status_msg = check_trial_and_increment(conn)
    if not allowed:
        conn.close()
        return {"ok": False, "error": status_msg, "return_to": "previous_screen"}

    total_amount = round(quantity * unit_price, 2)
    remaining_amount = round(max(0.0, total_amount - paid_amount), 2)
    now = datetime.now().isoformat(timespec="seconds")

    item = conn.execute("SELECT name, stock_qty, min_stock FROM items WHERE id = ?", (item_id,)).fetchone()
    if not item or item["stock_qty"] < quantity:
        conn.rollback()
        conn.close()
        return {"ok": False, "error": "الكمية غير متوفرة في المخزون", "return_to": "previous_screen"}

    conn.execute("""
        INSERT INTO transactions (
            tx_type, ref_no, tx_date, account_id, contra_account_id, item_id,
            quantity, unit_price, total_amount, paid_amount, remaining_amount, notes, created_at
        ) VALUES ('مبيعات', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (ref_no, now[:10], customer_account_id, cash_account_id, item_id, quantity, unit_price, total_amount, paid_amount, remaining_amount, notes, now))

    conn.execute("UPDATE items SET stock_qty = stock_qty - ? WHERE id = ?", (quantity, item_id))
    conn.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", (paid_amount, cash_account_id))
    conn.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", (remaining_amount, customer_account_id))
    conn.execute("UPDATE accounts SET balance = balance + ? WHERE code = '401'", (total_amount,))

    updated_item = conn.execute("SELECT stock_qty, min_stock FROM items WHERE id = ?", (item_id,)).fetchone()
    if updated_item["stock_qty"] <= updated_item["min_stock"]:
        add_alert(conn, "تنبيه مخزون منخفض", f"الصنف ({item['name']}) وصل إلى {updated_item['stock_qty']}", "warning")

    conn.commit()
    conn.close()
    return {
        "ok": True,
        "ref_no": ref_no,
        "total_amount": total_amount,
        "paid_amount": paid_amount,
        "remaining_amount": remaining_amount,
        "return_to": "previous_screen",
    }
