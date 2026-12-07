# تقرير المخزون والأصناف (ملف مستقل)
from qwairah_soft_core_database import get_connection, init_db

def generate_inventory_report() -> dict:
    init_db()
    conn = get_connection()
    items = [dict(r) for r in conn.execute("SELECT * FROM items ORDER BY id DESC").fetchall()]
    conn.close()
    total_cost_value = round(sum(i["stock_qty"] * i["cost_price"] for i in items), 2)
    total_sale_value = round(sum(i["stock_qty"] * i["sale_price"] for i in items), 2)
    return {
        "report_id": "inventory_report",
        "title": "تقرير المخزون والأصناف",
        "items": items,
        "total_cost_value": total_cost_value,
        "total_sale_value": total_sale_value,
    }
