# شاشة البداية - شعار قـويــره سوفت والتحقق من كلمة السر والتفعيل
from datetime import datetime
from qwairah_soft_core_database import get_connection, init_db, ACTIVATION_PHONES

def render_splash_screen() -> dict:
    init_db()
    conn = get_connection()
    meta = dict(conn.execute("SELECT * FROM system_meta WHERE id = 1").fetchone())
    conn.close()
    remaining_trial = max(0, meta["trial_limit"] - meta["operations_count"])
    return {
        "screen_id": "splash_screen",
        "title_ar": meta["app_name"],
        "subtitle_ar": meta["subtitle"],
        "theme": "glossy-green-gold",
        "requires_pin": True,
        "trial_status": {
            "is_activated": bool(meta["is_activated"]),
            "operations_count": meta["operations_count"],
            "trial_limit": meta["trial_limit"],
            "remaining_trial": remaining_trial,
            "activation_phones": ACTIVATION_PHONES,
        },
        "next_screen": "main_dashboard",
    }

def verify_pin_and_enter(pin_input: str) -> dict:
    init_db()
    conn = get_connection()
    meta = conn.execute("SELECT pin_code FROM system_meta WHERE id = 1").fetchone()
    conn.close()
    if pin_input.strip() == meta["pin_code"]:
        return {"ok": True, "message": "تم التحقق بنجاح", "target_screen": "main_dashboard"}
    return {"ok": False, "message": "كلمة السر غير صحيحة", "target_screen": "splash_screen"}
