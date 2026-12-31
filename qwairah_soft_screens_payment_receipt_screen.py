# شاشة 4- صرف / قبض: سندات الصرف والقبض وتحديث الصناديق والحسابات والمصروفات/الإيرادات
from datetime import datetime
from qwairah_soft_core_database import get_connection, init_db, check_trial_and_increment

def record_payment_or_receipt(
    voucher_type: str,  # 'صرف' أو 'قبض'
    ref_no: str,
    cash_account_id: int,
    target_account_id: int,
    amount: float,
    notes: str = "",
) -> dict:
    if voucher_type not in ("صرف", "قبض"):
        return {"ok": False, "error": "نوع السند يجب أن يكون صرف أو قبض", "return_to": "previous_screen"}

    init_db()
    conn = get_connection()
    allowed, status_msg = check_trial_and_increment(conn)
    if not allowed:
        conn.close()
        return {"ok": False, "error": status_msg, "return_to": "previous_screen"}

    now = datetime.now().isoformat(timespec="seconds")
    conn.execute("""
        INSERT INTO transactions (
            tx_type, ref_no, tx_date, account_id, contra_account_id,
            total_amount, paid_amount, remaining_amount, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0.0, ?, ?)
    """, (voucher_type, ref_no, now[:10], target_account_id, cash_account_id, amount, amount, notes, now))

    target_cat = conn.execute("SELECT main_category FROM accounts WHERE id = ?", (target_account_id,)).fetchone()["main_category"]

    if voucher_type == "صرف":
        conn.execute("UPDATE accounts SET balance = balance - ? WHERE id = ?", (amount, cash_account_id))
        if target_cat == "المصروفات":
            conn.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", (amount, target_account_id))
        else:
            conn.execute("UPDATE accounts SET balance = balance - ? WHERE id = ?", (amount, target_account_id))
    else:
        conn.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", (amount, cash_account_id))
        if target_cat == "الإيرادات":
            conn.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", (amount, target_account_id))
        else:
            conn.execute("UPDATE accounts SET balance = balance - ? WHERE id = ?", (amount, target_account_id))

    conn.commit()
    conn.close()
    return {"ok": True, "voucher_type": voucher_type, "ref_no": ref_no, "amount": amount, "return_to": "previous_screen"}
