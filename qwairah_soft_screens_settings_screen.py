# شاشة الإعدادات: كلمة السر (735162242)، حد التجربة (100)، وأرقام التفعيل
from datetime import datetime
from qwairah_soft_core_database import get_connection, init_db, ACTIVATION_PHONES

def update_pin_or_activate(new_pin: str | None = None, phone: str | None = None, code: str | None = None) -> dict:
    init_db()
    conn = get_connection()
    now = datetime.now().isoformat(timespec="seconds")
    if new_pin:
        conn.execute("UPDATE system_meta SET pin_code = ?, updated_at = ? WHERE id = 1", (new_pin.strip(), now))
    if phone and code:
        if phone.strip() in ACTIVATION_PHONES and len(code.strip()) >= 6:
            conn.execute(
                "UPDATE system_meta SET is_activated = 1, activated_phone = ?, activation_code = ?, updated_at = ? WHERE id = 1",
                (phone.strip(), code.strip(), now)
            )
        else:
            conn.close()
            return {"ok": False, "error": "بيانات التفعيل غير مطابقة للأرقام المعتمدة", "return_to": "previous_screen"}
    conn.commit()
    conn.close()
    return {"ok": True, "activation_phones": ACTIVATION_PHONES, "return_to": "previous_screen"}
