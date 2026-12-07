# شاشة النسخ الاحتياطي والاسترجاع (.db) وجوجل درايف
import shutil
import os
from datetime import datetime
from qwairah_soft_core_database import DB_PATH, init_db

def backup_database(target_dir: str = "backups") -> dict:
    init_db()
    os.makedirs(target_dir, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    dest = os.path.join(target_dir, f"qwairah_soft_{stamp}.db")
    shutil.copy2(DB_PATH, dest)
    return {"ok": True, "backup_file": dest, "return_to": "previous_screen"}

def restore_database(source_db_path: str) -> dict:
    if not os.path.exists(source_db_path):
        return {"ok": False, "error": "ملف النسخة الاحتياطية غير موجود", "return_to": "previous_screen"}
    shutil.copy2(source_db_path, DB_PATH)
    init_db()
    return {"ok": True, "restored_from": source_db_path, "return_to": "previous_screen"}

def sync_google_drive_stub() -> dict:
    return {
        "ok": True,
        "status": "ready_for_drive_auth",
        "message": "تم تجهيز حزمة النسخة الاحتياطية لمزامنة Google Drive",
        "return_to": "previous_screen",
    }
