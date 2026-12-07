# شاشة 3- مصارفة العملات: تحويل العملات وتحديث الأرصدة
from datetime import datetime
from qwairah_soft_core_database import get_connection, init_db, check_trial_and_increment

def exchange_currency(
    ref_no: str,
    from_account_id: int,
    to_account_id: int,
    amount: float,
    currency_code: str,
    exchange_rate: float,
    notes: str = "",
) -> dict:
    init_db()
    conn = get_connection()
    allowed, status_msg = check_trial_and_increment(conn)
    if not allowed:
        conn.close()
        return {"ok": False, "error": status_msg, "return_to": "previous_screen"}

    converted = round(amount * exchange_rate, 2)
    now = datetime.now().isoformat(timespec="seconds")

    conn.execute("""
        INSERT INTO transactions (
            tx_type, ref_no, tx_date, account_id, contra_account_id,
            total_amount, paid_amount, remaining_amount, currency_code, exchange_rate, converted_amount, notes, created_at
        ) VALUES ('مصارفة عملات', ?, ?, ?, ?, ?, ?, 0.0, ?, ?, ?, ?, ?)
    """, (ref_no, now[:10], from_account_id, to_account_id, amount, amount, currency_code, exchange_rate, converted, notes, now))

    conn.execute("UPDATE accounts SET balance = balance - ? WHERE id = ?", (amount, from_account_id))
    conn.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", (converted, to_account_id))

    conn.commit()
    conn.close()
    return {"ok": True, "ref_no": ref_no, "amount": amount, "converted_amount": converted, "return_to": "previous_screen"}
