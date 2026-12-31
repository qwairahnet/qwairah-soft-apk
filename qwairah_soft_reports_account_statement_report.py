# تقرير كشف حساب (ملف مستقل)
from qwairah_soft_core_database import get_connection, init_db

def generate_account_statement(account_id: int) -> dict:
    init_db()
    conn = get_connection()
    acc = conn.execute("SELECT * FROM accounts WHERE id = ?", (account_id,)).fetchone()
    if not acc:
        conn.close()
        return {"report_id": "account_statement", "error": "الحساب غير موجود"}
    txs = [dict(r) for r in conn.execute(
        "SELECT * FROM transactions WHERE account_id = ? OR contra_account_id = ? ORDER BY id ASC",
        (account_id, account_id)
    ).fetchall()]
    conn.close()
    return {
        "report_id": "account_statement",
        "title": f"كشف حساب: {acc['name']}",
        "account": dict(acc),
        "transactions": txs,
    }
