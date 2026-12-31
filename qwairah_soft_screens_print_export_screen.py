# شاشة الطباعة PDF / صورة
from datetime import datetime

def prepare_print_export(report_title: str, export_format: str = "pdf") -> dict:
    fmt = export_format.lower().strip()
    if fmt not in ("pdf", "png", "jpg"):
        fmt = "pdf"
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    return {
        "screen_id": "print_export_screen",
        "report_title": report_title,
        "format": fmt,
        "suggested_filename": f"{report_title}_{stamp}.{fmt}",
        "return_to": "previous_screen",
    }
