# الشاشة الرئيسية - 3 أزرار يمين و3 يسار والأزرار السفلية والعلوية
from qwairah_soft_core_database import get_connection, init_db

def get_dashboard_layout() -> dict:
    init_db()
    conn = get_connection()
    meta = dict(conn.execute("SELECT * FROM system_meta WHERE id = 1").fetchone())
    unread_alerts = conn.execute("SELECT COUNT(*) AS cnt FROM alerts WHERE is_read = 0").fetchone()["cnt"]
    conn.close()

    return {
        "screen_id": "main_dashboard",
        "brand": {"name": meta["app_name"], "subtitle": meta["subtitle"]},
        "theme": {"primary": "#064e3b", "secondary": "#065f46", "accent": "#fbbf24", "glow": True},
        "top_bar": [
            {"id": "settings", "label": "الإعدادات", "screen": "settings_screen"},
            {"id": "guide", "label": "دليل الاستخدام", "screen": "user_guide_screen"},
            {"id": "share", "label": "المشاركة", "screen": "share_screen"},
            {"id": "alerts", "label": "التنبيهات", "screen": "alerts_screen", "badge": unread_alerts},
            {"id": "print_export", "label": "طباعة PDF / صورة", "screen": "print_export_screen"},
        ],
        "center_right": [
            {"id": "sales", "label": "1- المبيعات", "screen": "sales_screen"},
            {"id": "purchases", "label": "2- المشتريات", "screen": "purchases_screen"},
            {"id": "exchange", "label": "3- مصارفة العملات", "screen": "currency_exchange_screen"},
        ],
        "center_left": [
            {"id": "payments_receipts", "label": "4- صرف / قبض", "screen": "payment_receipt_screen"},
            {"id": "journal", "label": "5- قيد", "screen": "journal_entry_screen"},
            {"id": "accounts", "label": "6- الحسابات", "screen": "accounts_screen"},
        ],
        "bottom_bar": [
            {"id": "inventory_ops", "label": "عمليات مخزنية", "screen": "inventory_ops_screen"},
            {"id": "ledger_ops", "label": "قيود وحسابات", "screen": "ledger_ops_screen"},
            {"id": "items", "label": "الأصناف", "screen": "items_screen"},
            {"id": "currencies", "label": "العملات", "screen": "currencies_screen"},
            {"id": "reports", "label": "التقارير", "screen": "reports_hub_screen"},
            {"id": "backup_db", "label": "حفظ نسخة .db", "screen": "backup_restore_screen", "action": "backup"},
            {"id": "drive_sync", "label": "جوجل درايف", "screen": "backup_restore_screen", "action": "drive"},
            {"id": "restore_db", "label": "استرجاع .db", "screen": "backup_restore_screen", "action": "restore"},
        ],
        "navigation_rule": "open_independent_window_and_return_previous_on_close",
    }
