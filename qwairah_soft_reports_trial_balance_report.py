# تقرير ميزان المراجعة (ملف مستقل)
from qwairah_soft_core_database import get_connection, init_db

def generate_trial_balance() -> dict:
    init_db()
    conn = get_connection()
    accounts = [dict(r) for r in conn.execute("SELECT * FROM accounts ORDER BY code ASC").fetchall()]
    conn.close()
    total_debit = round(sum(a["balance"] for a in accounts if a["balance"] > 0), 2)
    total_credit = round(sum(abs(a["balance"]) for a in accounts if a["balance"] < 0), 2)
    return {
        "report_id": "trial_balance",
        "title": "ميزان المراجعة",
        "accounts": accounts,
        "total_debit": total_debit,
        "total_credit": total_credit,
    }
