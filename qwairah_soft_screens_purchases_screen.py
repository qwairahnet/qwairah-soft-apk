# شاشة 2- المشتريات: زيادة المخزون وتحديث حساب المورد والصندوق والمدفوع والمتبقي
from datetime import datetime
from qwairah_soft_core_database import get_connection, init_db, check_trial_and_increment

def record_purchase(
    ref_no: str,
    supplier_account_id: int,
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

    conn.execute("""
        INSERT INTO transactions (
            tx_type, ref_no, tx_date, account_id, contra_account_id, item_id,
            quantity, unit_price, total_amount, paid_amount, remaining_amount, notes, created_at
        ) VALUES ('مشتريات', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (ref_no, now[:10], supplier_account_id, cash_account_id, item_id, quantity, unit_price, total_amount, paid_amount, remaining_amount, notes, now))

    conn.execute("UPDATE items SET stock_qty = stock_qty + ?, cost_price = ? WHERE id = ?", (quantity, unit_price, item_id))
    conn.execute("UPDATE accounts SET balance = balance + ? WHERE code = '102'", (total_amount,))
    conn.execute("UPDATE accounts SET balance = balance - ? WHERE id = ?", (paid_amount, cash_account_id))
    conn.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", (remaining_amount, supplier_account_id))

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
