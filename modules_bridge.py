# جسر ربط الملفات الـ 28 (الشاشات والتقارير وقاعدة البيانات) بعملية البناء
import importlib

MODULE_NAMES = [
    "qwairah_soft_core_database",
    "qwairah_soft_screens_splash_screen",
    "qwairah_soft_screens_main_dashboard",
    "qwairah_soft_screens_sales_screen",
    "qwairah_soft_screens_purchases_screen",
    "qwairah_soft_screens_currency_exchange_screen",
    "qwairah_soft_screens_payment_receipt_screen",
    "qwairah_soft_screens_journal_entry_screen",
    "qwairah_soft_screens_accounts_screen",
    "qwairah_soft_screens_inventory_ops_screen",
    "qwairah_soft_screens_ledger_ops_screen",
    "qwairah_soft_screens_items_screen",
    "qwairah_soft_screens_currencies_screen",
    "qwairah_soft_screens_backup_restore_screen",
    "qwairah_soft_screens_settings_screen",
    "qwairah_soft_screens_user_guide_screen",
    "qwairah_soft_screens_share_screen",
    "qwairah_soft_screens_alerts_screen",
    "qwairah_soft_screens_print_export_screen",
    "qwairah_soft_screens_reports_hub_screen",
    "qwairah_soft_reports_sales_report",
    "qwairah_soft_reports_purchases_report",
    "qwairah_soft_reports_account_statement_report",
    "qwairah_soft_reports_trial_balance_report",
    "qwairah_soft_reports_income_statement_report",
    "qwairah_soft_reports_balance_sheet_report",
    "qwairah_soft_reports_inventory_report",
    "qwairah_soft_reports_cash_boxes_report",
]

def load_all_modules() -> dict:
    loaded = {}
    for name in MODULE_NAMES:
        loaded[name] = importlib.import_module(name)
    return loaded
