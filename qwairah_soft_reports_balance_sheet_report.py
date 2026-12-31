# تقرير الميزانية العمومية (ملف مستقل)
from qwairah_soft_core_database import get_connection, init_db

def generate_balance_sheet() -> dict:
    init_db()
    conn = get_connection()
    assets = [dict(r) for r in conn.execute("SELECT * FROM accounts WHERE main_category = 'الأصول' ORDER BY code ASC").fetchall()]
    liabilities_equity = [dict(r) for r in conn.execute("SELECT * FROM accounts WHERE main_category = 'الالتزامات وحقوق الملكية' ORDER BY code ASC").fetchall()]
    conn.close()
    return {
        "report_id": "balance_sheet",
        "title": "الميزانية العمومية",
        "assets": assets,
        "liabilities_and_equity": liabilities_equity,
        "total_assets": round(sum(a["balance"] for a in assets), 2),
        "total_liabilities_and_equity": round(sum(l["balance"] for l in liabilities_equity), 2),
    }
