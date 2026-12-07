# تقرير المبيعات (ملف مستقل)
from qwairah_soft_core_database import get_connection, init_db

def generate_sales_report(date_from: str | None = None, date_to: str | None = None) -> dict:
    init_db()
    conn = get_connection()
    query = "SELECT * FROM transactions WHERE tx_type = 'مبيعات'"
    params = []
    if date_from:
        query += " AND tx_date >= ?"
        params.append(date_from)
    if date_to:
        query += " AND tx_date <= ?"
        params.append(date_to)
    query += " ORDER BY id DESC"
    rows = [dict(r) for r in conn.execute(query, params).fetchall()]
    conn.close()
    return {
        "report_id": "sales_report",
        "title": "تقرير المبيعات",
        "rows": rows,
        "total_sales": round(sum(r["total_amount"] for r in rows), 2),
        "total_paid": round(sum(r["paid_amount"] for r in rows), 2),
        "total_remaining": round(sum(r["remaining_amount"] for r in rows), 2),
    }
