# تقرير قائمة الدخل والأرباح والخسائر (ملف مستقل)
from qwairah_soft_core_database import get_connection, init_db

def generate_income_statement() -> dict:
    init_db()
    conn = get_connection()
    revenues = [dict(r) for r in conn.execute("SELECT * FROM accounts WHERE main_category = 'الإيرادات'").fetchall()]
    expenses = [dict(r) for r in conn.execute("SELECT * FROM accounts WHERE main_category = 'المصروفات'").fetchall()]
    conn.close()
    total_rev = round(sum(r["balance"] for r in revenues), 2)
    total_exp = round(sum(e["balance"] for e in expenses), 2)
    return {
        "report_id": "income_statement",
        "title": "قائمة الدخل والأرباح والخسائر",
        "revenues": revenues,
        "expenses": expenses,
        "total_revenues": total_rev,
        "total_expenses": total_exp,
        "net_profit_or_loss": round(total_rev - total_exp, 2),
    }
