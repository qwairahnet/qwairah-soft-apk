# شاشة 5- قيد: قيود يومية محاسبية بين حساب مدين وحساب دائن
from datetime import datetime
from qwairah_soft_core_database import get_connection, init_db, check_trial_and_increment

def create_journal_entry(
    ref_no: str,
    debit_account_id: int,
    credit_account_id: int,
    amount: float,
    notes: str = "",
) -> dict:
    if amount <= 0:
        return {"ok": False, "error": "المبلغ يجب أن يكون أكبر من صفر", "return_to": "previous_screen"}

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
        ) VALUES ('قيد', ?, ?, ?, ?, ?, ?, 0.0, ?, ?)
    """, (ref_no, now[:10], debit_account_id, credit_account_id, amount, amount, notes, now))

    conn.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", (amount, debit_account_id))
    conn.execute("UPDATE accounts SET balance = balance - ? WHERE id = ?", (amount, credit_account_id))

    conn.commit()
    conn.close()
    return {"ok": True, "ref_no": ref_no, "amount": amount, "return_to": "previous_screen"}
