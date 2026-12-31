# شاشة مركز التقارير - تربط كل تقرير بملفه المستقل
def get_reports_menu() -> dict:
    return {
        "screen_id": "reports_hub_screen",
        "title": "التقارير المحاسبية والمخزنية",
        "reports": [
            {"id": "sales_report", "label": "تقرير المبيعات", "module": "reports/sales_report.py"},
            {"id": "purchases_report", "label": "تقرير المشتريات", "module": "reports/purchases_report.py"},
            {"id": "account_statement", "label": "كشف حساب", "module": "reports/account_statement_report.py"},
            {"id": "trial_balance", "label": "ميزان المراجعة", "module": "reports/trial_balance_report.py"},
            {"id": "income_statement", "label": "قائمة الدخل والأرباح والخسائر", "module": "reports/income_statement_report.py"},
            {"id": "balance_sheet", "label": "الميزانية العمومية", "module": "reports/balance_sheet_report.py"},
            {"id": "inventory_report", "label": "تقرير المخزون والأصناف", "module": "reports/inventory_report.py"},
            {"id": "cash_boxes_report", "label": "تقرير الصناديق والعملات", "module": "reports/cash_boxes_report.py"},
        ],
        "return_to": "previous_screen",
    }
