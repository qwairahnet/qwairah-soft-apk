import os
import json
import sqlite3
import hashlib
import shutil
from datetime import datetime, timedelta
from pathlib import Path
from flask import Flask, request, jsonify, send_from_directory, send_file

app = Flask(__name__, static_folder="static", static_url_path="")

def _is_android_env() -> bool:
    return "ANDROID_ARGUMENT" in os.environ or "ANDROID_ROOT" in os.environ

def get_data_dir() -> Path:
    if os.environ.get("QWAIRAH_DATA_DIR"):
        return Path(os.environ["QWAIRAH_DATA_DIR"])
    if _is_android_env():
        return Path("/storage/emulated/0/QwairahSoft")
    return Path.home() / "qwairah_data"

BASE_DIR = get_data_dir()
BASE_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = BASE_DIR / "qwairah_soft.db"
BACKUP_DIR = BASE_DIR / "backups"
BACKUP_DIR.mkdir(parents=True, exist_ok=True)

ACTIVATION_PHONES = ["+967771096572", "+967781055501", "+967715107412", "+967735162242"]
TRIAL_LIMIT = 100
SECRET_SALT = "QWAIRAH_SOFT_2026_ADEN_YEMEN"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def compute_activation_code(phone_or_id: str) -> str:
    clean = "".join(ch for ch in phone_or_id if ch.isdigit())
    digest = hashlib.sha256(f"{SECRET_SALT}:{clean}".encode()).hexdigest().upper()
    return f"QWS-{digest[:4]}-{digest[4:8]}-{digest[8:12]}"

def init_db():
    conn = get_db()
    cur = conn.cursor()
    cur.executescript("""
    CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
    );
    CREATE TABLE IF NOT EXISTS currencies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        symbol TEXT,
        rate REAL NOT NULL DEFAULT 1.0,
        is_official INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS warehouses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        location TEXT,
        is_default INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kind TEXT NOT NULL, -- 'account_cat', 'item_group', 'unit'
        name TEXT NOT NULL,
        UNIQUE(kind, name)
    );
    CREATE TABLE IF NOT EXISTS accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_number TEXT UNIQUE NOT NULL,
        name TEXT UNIQUE NOT NULL,
        main_type TEXT NOT NULL,
        sub_type TEXT NOT NULL,
        branch_type TEXT NOT NULL,
        currency_code TEXT NOT NULL DEFAULT 'YER',
        phone TEXT,
        address TEXT,
        relatives TEXT,
        credit_limit REAL DEFAULT 0,
        notify_whatsapp INTEGER DEFAULT 1,
        notify_sms INTEGER DEFAULT 0,
        notify_telegram INTEGER DEFAULT 0,
        alert_schedule TEXT,
        created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        group_name TEXT DEFAULT 'عام',
        unit_name TEXT DEFAULT 'قطعة',
        buy_price REAL DEFAULT 0,
        sell_price REAL DEFAULT 0,
        stock_qty REAL DEFAULT 0,
        warehouse_id INTEGER DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS vouchers_invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        doc_no INTEGER NOT NULL,
        doc_type TEXT NOT NULL, -- sale, purchase, sale_return, purchase_return, quote, po, receipt, payment, journal, fx, stock_in, stock_out, stock_transfer, stock_adjust
        pay_mode TEXT DEFAULT 'آجل',
        is_return INTEGER DEFAULT 0,
        warehouse_id INTEGER DEFAULT 1,
        account_id INTEGER,
        counter_account_id INTEGER,
        currency_code TEXT DEFAULT 'YER',
        exchange_rate REAL DEFAULT 1.0,
        to_currency_code TEXT,
        to_exchange_rate REAL DEFAULT 1.0,
        subtotal REAL DEFAULT 0,
        discount REAL DEFAULT 0,
        extra_fees REAL DEFAULT 0,
        total REAL DEFAULT 0,
        paid_amount REAL DEFAULT 0,
        doc_date TEXT NOT NULL,
        statement TEXT,
        notes TEXT,
        attachment_path TEXT,
        created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS voucher_lines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        doc_id INTEGER NOT NULL,
        item_id INTEGER,
        item_name TEXT,
        qty REAL DEFAULT 1,
        price REAL DEFAULT 0,
        total REAL DEFAULT 0,
        FOREIGN KEY(doc_id) REFERENCES vouchers_invoices(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS ledger_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        doc_id INTEGER NOT NULL,
        account_id INTEGER NOT NULL,
        currency_code TEXT NOT NULL,
        exchange_rate REAL NOT NULL DEFAULT 1.0,
        debit REAL NOT NULL DEFAULT 0,
        credit REAL NOT NULL DEFAULT 0,
        debit_base REAL NOT NULL DEFAULT 0,
        credit_base REAL NOT NULL DEFAULT 0,
        entry_date TEXT NOT NULL,
        statement TEXT,
        FOREIGN KEY(doc_id) REFERENCES vouchers_invoices(id) ON DELETE CASCADE
    );
    """)

    today_str = datetime.now().strftime("%Y-%m-%d")
    expiry_str = (datetime.now() + timedelta(days=365)).strftime("%Y-%m-%d")

    default_settings = {
        # 1. البيانات الشخصية
        "company_name": "قـويــره سوفت",
        "company_name_en": "QWAIRAH SOFT",
        "company_address": "عدن - خور مكسر",
        "company_address_en": "Aden - Khor Maksar",
        "company_phone": "735162242",
        "company_email": "qwairah@gmail.com",
        "company_logo": "QWAIRAH_SOFT.png",
        "company_signature": "",
        "auth_template": "نرجو المصادقة على صحة الرصيد الموضح أعلاه.",
        # 2. خيارات الطباعة
        "print_show_header": "1",
        "print_einvoice": "1",
        "print_top_rows": "3",
        "print_ascending": "1",
        "print_show_date": "1",
        "print_all_currencies": "1",
        "label_debit": "مدين / عليه",
        "label_credit": "دائن / له",
        "statement_footer_note": "",
        "invoice_footer_note": "",
        "show_balance_on_voucher": "1",
        "tafqeet_numbers": "1",
        "hide_doc_col": "0",
        "show_totals_bottom": "1",
        "one_invoice_per_page": "0",
        "print_signature_on_invoice": "1",
        "print_font_size": "14",
        "print_font_color": "#063b21",
        # 3. خيارات الأمان والتفعيل
        "password_enabled": "0",
        "app_password": "735162242",
        "is_activated": "0",
        "activation_code": "",
        "start_date": today_str,
        "expiry_date": expiry_str,
        "annual_fee": "50 SAR",
        # 7. خيارات حفظ البيانات
        "auto_daily_backup": "1",
        "local_backup_folder": str(BACKUP_DIR),
        "backup_attach_images": "1",
        "auto_backup_time": "23:00",
        "google_account_email": "qwairah@gmail.com",
        "google_drive_folder": "QwairahSoft_Backups",
        "notify_on_amount_add": "1",
        # 8. خيارات الإشعارات
        "msg_prefix": "عميلنا العزيز، نشكركم لتعاملكم مع قـويــره سوفت",
        "msg_suffix": "للاستفسار يرجى التواصل معنا.",
        "msg_alayk": "عليك",
        "msg_lak": "لك",
        "msg_show_prefix_suffix": "1",
        "msg_attach_media": "1",
        "msg_include_details": "1",
        "msg_include_date": "1",
        "msg_media_format": "pdf",
        "msg_auto_whatsapp": "1",
        "msg_auto_sms": "0",
        "msg_auto_telegram": "0",
        # 9. خيارات أخرى
        "allow_edit_entry_date": "1",
        "default_cash_account_id": "",
        "view_previous_years": "1",
        "use_whatsapp_business": "1",
        "app_font_size": "15",
        "app_font_color": "#FFD700",
        "invoice_create_font_size": "15",
        "voucher_create_font_size": "15",
        "auto_item_price": "1",
        "auto_qty_one": "1",
        "update_sell_price_on_purchase": "0",
        "show_time_in_account": "1",
    }
    for k, v in default_settings.items():
        cur.execute("INSERT OR IGNORE INTO settings(key, value) VALUES(?, ?)", (k, str(v)))

    # Default Currencies
    cur.execute("INSERT OR IGNORE INTO currencies(code, name, symbol, rate, is_official) VALUES('YER', 'ريال يمني', 'ر.ي', 1.0, 1)")
    cur.execute("INSERT OR IGNORE INTO currencies(code, name, symbol, rate, is_official) VALUES('SAR', 'ريال سعودي', 'ر.س', 430.0, 0)")
    cur.execute("INSERT OR IGNORE INTO currencies(code, name, symbol, rate, is_official) VALUES('USD', 'دولار أمريكي', '$', 1620.0, 0)")
    cur.execute("INSERT OR IGNORE INTO currencies(code, name, symbol, rate, is_official) VALUES('AED', 'درهم إماراتي', 'د.إ', 440.0, 0)")

    # Default Warehouse
    cur.execute("INSERT OR IGNORE INTO warehouses(id, name, location, is_default) VALUES(1, 'المخزن الرئيسي', 'عدن', 1)")

    # Default Categories & Units
    cur.execute("INSERT OR IGNORE INTO categories(kind, name) VALUES('account_cat', 'عام')")
    cur.execute("INSERT OR IGNORE INTO categories(kind, name) VALUES('item_group', 'عام')")
    for u in ["لتر", "قطعة", "كيلو", "كيس", "كرتون"]:
        cur.execute("INSERT OR IGNORE INTO categories(kind, name) VALUES('unit', ?)", (u,))

    conn.commit()
    conn.close()

init_db()

def get_settings_dict():
    conn = get_db()
    rows = conn.execute("SELECT key, value FROM settings").fetchall()
    conn.close()
    return {r["key"]: r["value"] for r in rows}

def check_trial_status():
    s = get_settings_dict()
    conn = get_db()
    count = conn.execute("SELECT COUNT(*) AS c FROM vouchers_invoices").fetchone()["c"]
    conn.close()
    is_act = s.get("is_activated") == "1"
    locked = (not is_act) and (count >= TRIAL_LIMIT)
    return {
        "is_activated": is_act,
        "used_operations": count,
        "trial_limit": TRIAL_LIMIT,
        "remaining": max(0, TRIAL_LIMIT - count),
        "locked": locked,
        "start_date": s.get("start_date"),
        "expiry_date": s.get("expiry_date"),
        "annual_fee": s.get("annual_fee", "50 SAR"),
        "activation_phones": ACTIVATION_PHONES,
    }

def generate_account_number(branch_type: str) -> str:
    prefixes = {
        "اصول ثابتة": "110",
        "الصناديق": "121",
        "البنوك": "122",
        "العملاء": "123",
        "اخرى": "124",
        "المخزون": "125",
        "رأس المال": "211",
        "الارباح والخسائر": "212",
        "المسحوبات": "213",
        "المساهمين": "214",
        "الموردون": "221",
        "دائنة اخرى": "222",
        "التزامات ثابتة": "231",
        "تكاليف إنتاج": "311",
        "مردودات مبيعات": "312",
        "الخصم المسموح به": "313",
        "تسوية المخزون": "314",
        "الاصناف التالفة": "315",
        "تكلفة المبيعات": "316",
        "مصاريف النشاط": "321",
        "مصاريف عمومية وادارية": "322",
        "مصاريف اخرى": "323",
        "المبيعات": "411",
        "مردودات مشتريات": "412",
        "الخصم المكتسب": "413",
        "فوارق بيع وشراء العملات": "421",
    }
    pref = prefixes.get(branch_type, "199")
    conn = get_db()
    row = conn.execute("SELECT COUNT(*) AS c FROM accounts WHERE account_number LIKE ?", (f"{pref}%",)).fetchone()
    conn.close()
    seq = (row["c"] or 0) + 1
    return f"{pref}{seq:06d}"  # 9-digit pure numeric account number

@app.route("/")
def serve_index():
    return send_from_directory("static", "index.html")

@app.route("/api/settings", methods=["GET", "POST"])
def api_settings():
    if request.method == "GET":
        data = get_settings_dict()
        data["_license"] = check_trial_status()
        return jsonify(data)
    payload = request.json or {}
    conn = get_db()
    for k, v in payload.items():
        if not k.startswith("_"):
            conn.execute("INSERT OR REPLACE INTO settings(key, value) VALUES(?, ?)", (k, str(v)))
    conn.commit()
    conn.close()
    return jsonify({"status": "ok", "settings": get_settings_dict()})

@app.route("/api/activate", methods=["POST"])
def api_activate():
    data = request.json or {}
    code = (data.get("code") or "").strip().upper()
    phone = (data.get("phone") or "").strip()
    valid_codes = {compute_activation_code(p) for p in ACTIVATION_PHONES}
    if phone:
        valid_codes.add(compute_activation_code(phone))
    if code in valid_codes:
        conn = get_db()
        conn.execute("INSERT OR REPLACE INTO settings(key, value) VALUES('is_activated', '1')")
        conn.execute("INSERT OR REPLACE INTO settings(key, value) VALUES('activation_code', ?)", (code,))
        conn.commit()
        conn.close()
        return jsonify({"status": "ok", "message": "تم تفعيل قـويــره سوفت بنجاح"})
    return jsonify({"status": "error", "message": "كود التفعيل غير صحيح"}), 400

@app.route("/api/categories", methods=["GET", "POST"])
def api_categories():
    conn = get_db()
    if request.method == "GET":
        kind = request.args.get("kind")
        if kind:
            rows = conn.execute("SELECT * FROM categories WHERE kind = ? ORDER BY id", (kind,)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM categories ORDER BY id").fetchall()
        conn.close()
        return jsonify([dict(r) for r in rows])
    data = request.json or {}
    kind = data.get("kind", "unit")
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"status": "error", "message": "الاسم مطلوب"}), 400
    try:
        conn.execute("INSERT INTO categories(kind, name) VALUES(?, ?)", (kind, name))
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"status": "error", "message": "هذا الاسم موجود مسبقاً"}), 400
    conn.close()
    return jsonify({"status": "ok"})

@app.route("/api/currencies", methods=["GET", "POST"])
def api_currencies():
    conn = get_db()
    if request.method == "GET":
        rows = conn.execute("SELECT * FROM currencies ORDER BY is_official DESC, id ASC").fetchall()
        conn.close()
        return jsonify([dict(r) for r in rows])
    data = request.json or {}
    cid = data.get("id")
    code = (data.get("code") or "").strip().upper()
    name = (data.get("name") or "").strip()
    symbol = (data.get("symbol") or code).strip()
    rate = float(data.get("rate") or 1.0)
    if cid:
        conn.execute("UPDATE currencies SET name=?, symbol=?, rate=? WHERE id=?", (name, symbol, rate, cid))
    else:
        if not code or not name:
            return jsonify({"status": "error", "message": "رمز العملة واسمها مطلوبان"}), 400
        try:
            conn.execute("INSERT INTO currencies(code, name, symbol, rate, is_official) VALUES(?, ?, ?, ?, 0)", (code, name, symbol, rate))
        except sqlite3.IntegrityError:
            conn.close()
            return jsonify({"status": "error", "message": "العملة موجودة مسبقاً"}), 400
    conn.commit()
    conn.close()
    return jsonify({"status": "ok"})

@app.route("/api/warehouses", methods=["GET", "POST"])
def api_warehouses():
    conn = get_db()
    if request.method == "GET":
        rows = conn.execute("SELECT * FROM warehouses ORDER BY id").fetchall()
        conn.close()
        return jsonify([dict(r) for r in rows])
    data = request.json or {}
    name = (data.get("name") or "").strip()
    loc = (data.get("location") or "").strip()
    if not name:
        return jsonify({"status": "error", "message": "اسم المخزن مطلوب"}), 400
    try:
        conn.execute("INSERT INTO warehouses(name, location, is_default) VALUES(?, ?, 0)", (name, loc))
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"status": "error", "message": "المخزن موجود مسبقاً"}), 400
    conn.close()
    return jsonify({"status": "ok"})

@app.route("/api/accounts", methods=["GET", "POST"])
def api_accounts():
    conn = get_db()
    if request.method == "GET":
        branch = request.args.get("branch_type")
        q = (request.args.get("q") or "").strip()
        sql = """
            SELECT a.*,
                   COALESCE(SUM(l.debit - l.credit), 0) AS balance,
                   COALESCE(SUM(l.debit_base - l.credit_base), 0) AS balance_base
            FROM accounts a
            LEFT JOIN ledger_entries l ON l.account_id = a.id
            WHERE 1=1
        """
        params = []
        if branch:
            sql += " AND a.branch_type = ?"
            params.append(branch)
        if q:
            sql += " AND (a.name LIKE ? OR a.account_number LIKE ? OR a.phone LIKE ?)"
            params.extend([f"%{q}%", f"%{q}%", f"%{q}%"])
        sql += " GROUP BY a.id ORDER BY a.id DESC"
        rows = conn.execute(sql, params).fetchall()
        conn.close()
        return jsonify([dict(r) for r in rows])

    data = request.json or {}
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"status": "error", "message": "اسم الحساب مطلوب"}), 400
    main_type = data.get("main_type", "الاصول")
    sub_type = data.get("sub_type", "اصول متداولة")
    branch_type = data.get("branch_type", "العملاء")
    acc_num = (data.get("account_number") or "").strip() or generate_account_number(branch_type)
    try:
        cur = conn.execute("""
            INSERT INTO accounts(account_number, name, main_type, sub_type, branch_type, currency_code,
                                 phone, address, relatives, credit_limit, notify_whatsapp, notify_sms, notify_telegram, created_at)
            VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            acc_num, name, main_type, sub_type, branch_type,
            data.get("currency_code", "YER"),
            data.get("phone", ""),
            data.get("address", ""),
            data.get("relatives", ""),
            float(data.get("credit_limit") or 0),
            1 if data.get("notify_whatsapp", True) else 0,
            1 if data.get("notify_sms", False) else 0,
            1 if data.get("notify_telegram", False) else 0,
            datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        ))
        conn.commit()
        new_id = cur.lastrowid
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"status": "error", "message": "يوجد حساب بنفس الاسم أو الرقم مسبقاً — يمنع التكرار"}), 400
    conn.close()
    return jsonify({"status": "ok", "id": new_id, "account_number": acc_num})

@app.route("/api/items", methods=["GET", "POST"])
def api_items():
    conn = get_db()
    if request.method == "GET":
        rows = conn.execute("SELECT * FROM items ORDER BY id DESC").fetchall()
        conn.close()
        return jsonify([dict(r) for r in rows])
    data = request.json or {}
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"status": "error", "message": "اسم الصنف مطلوب"}), 400
    try:
        cur = conn.execute("""
            INSERT INTO items(name, group_name, unit_name, buy_price, sell_price, stock_qty, warehouse_id)
            VALUES(?, ?, ?, ?, ?, ?, ?)
        """, (
            name,
            data.get("group_name", "عام"),
            data.get("unit_name", "قطعة"),
            float(data.get("buy_price") or 0),
            float(data.get("sell_price") or 0),
            float(data.get("stock_qty") or 0),
            int(data.get("warehouse_id") or 1)
        ))
        conn.commit()
        new_id = cur.lastrowid
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"status": "error", "message": "يوجد صنف بنفس الاسم مسبقاً — يمنع التكرار"}), 400
    conn.close()
    return jsonify({"status": "ok", "id": new_id})

@app.route("/api/next-doc-no", methods=["GET"])
def api_next_doc_no():
    doc_type = request.args.get("doc_type", "sale")
    conn = get_db()
    row = conn.execute("SELECT COALESCE(MAX(doc_no), 0) + 1 AS nxt FROM vouchers_invoices WHERE doc_type = ?", (doc_type,)).fetchone()
    conn.close()
    return jsonify({"next_no": row["nxt"]})

@app.route("/api/documents", methods=["GET", "POST"])
def api_documents():
    conn = get_db()
    if request.method == "GET":
        doc_type = request.args.get("doc_type")
        acc_id = request.args.get("account_id")
        sql = """
            SELECT d.*, a.name AS account_name, a.phone AS account_phone, c.name AS counter_name
            FROM vouchers_invoices d
            LEFT JOIN accounts a ON a.id = d.account_id
            LEFT JOIN accounts c ON c.id = d.counter_account_id
            WHERE 1=1
        """
        params = []
        if doc_type:
            sql += " AND d.doc_type = ?"
            params.append(doc_type)
        if acc_id:
            sql += " AND (d.account_id = ? OR d.counter_account_id = ?)"
            params.extend([acc_id, acc_id])
        sql += " ORDER BY d.id DESC"
        rows = conn.execute(sql, params).fetchall()
        conn.close()
        return jsonify([dict(r) for r in rows])

    lic = check_trial_status()
    if lic["locked"]:
        conn.close()
        return jsonify({"status": "locked", "message": "وصلت للحد التجريبي (100 عملية). يرجى تفعيل النظام عبر أرقام الدعم.", "license": lic}), 403

    data = request.json or {}
    doc_type = data.get("doc_type", "sale")
    doc_no = int(data.get("doc_no") or 1)
    pay_mode = data.get("pay_mode", "آجل")
    is_return = 1 if data.get("is_return") else 0
    warehouse_id = int(data.get("warehouse_id") or 1)
    account_id = data.get("account_id")
    counter_account_id = data.get("counter_account_id")
    currency_code = data.get("currency_code", "YER")
    exchange_rate = float(data.get("exchange_rate") or 1.0)
    to_currency_code = data.get("to_currency_code") or currency_code
    to_exchange_rate = float(data.get("to_exchange_rate") or exchange_rate)
    discount = float(data.get("discount") or 0)
    extra_fees = float(data.get("extra_fees") or 0)
    paid_amount = float(data.get("paid_amount") or 0)
    doc_date = data.get("doc_date") or datetime.now().strftime("%Y-%m-%d %H:%M")
    statement = data.get("statement", "")
    notes = data.get("notes", "")
    lines = data.get("lines") or []

    subtotal = sum(float(l.get("qty", 1)) * float(l.get("price", 0)) for l in lines) if lines else float(data.get("total") or 0)
    total = max(0.0, subtotal - discount + extra_fees)

    cur = conn.execute("""
        INSERT INTO vouchers_invoices(doc_no, doc_type, pay_mode, is_return, warehouse_id, account_id, counter_account_id,
                                      currency_code, exchange_rate, to_currency_code, to_exchange_rate,
                                      subtotal, discount, extra_fees, total, paid_amount, doc_date, statement, notes, created_at)
        VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        doc_no, doc_type, pay_mode, is_return, warehouse_id, account_id, counter_account_id,
        currency_code, exchange_rate, to_currency_code, to_exchange_rate,
        subtotal, discount, extra_fees, total, paid_amount, doc_date, statement, notes,
        datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    ))
    doc_id = cur.lastrowid

    for l in lines:
        item_name = l.get("item_name", "")
        qty = float(l.get("qty") or 1)
        price = float(l.get("price") or 0)
        ltotal = qty * price
        item_id = l.get("item_id")
        conn.execute("INSERT INTO voucher_lines(doc_id, item_id, item_name, qty, price, total) VALUES(?, ?, ?, ?, ?, ?)",
                     (doc_id, item_id, item_name, qty, price, ltotal))
        if item_id and doc_type != "quote" and doc_type != "po":
            delta = 0
            if doc_type in ("sale", "stock_out"):
                delta = qty if is_return else -qty
            elif doc_type in ("purchase", "stock_in"):
                delta = -qty if is_return else qty
            elif doc_type == "stock_adjust":
                delta = qty
            conn.execute("UPDATE items SET stock_qty = stock_qty + ? WHERE id = ?", (delta, item_id))

    # Double-entry / Account Posting (skip quotes and purchase orders)
    if doc_type not in ("quote", "po") and total > 0:
        base_total = total * exchange_rate
        if doc_type in ("sale", "purchase", "receipt", "payment", "journal", "opening"):
            if account_id:
                is_debit = doc_type in ("sale", "payment", "journal", "opening")
                if is_return:
                    is_debit = not is_debit
                conn.execute("""
                    INSERT INTO ledger_entries(doc_id, account_id, currency_code, exchange_rate, debit, credit, debit_base, credit_base, entry_date, statement)
                    VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    doc_id, account_id, currency_code, exchange_rate,
                    total if is_debit else 0, 0 if is_debit else total,
                    base_total if is_debit else 0, 0 if is_debit else base_total,
                    doc_date, statement or doc_type
                ))
            if counter_account_id:
                c_debit = doc_type in ("purchase", "receipt")
                if is_return:
                    c_debit = not c_debit
                conn.execute("""
                    INSERT INTO ledger_entries(doc_id, account_id, currency_code, exchange_rate, debit, credit, debit_base, credit_base, entry_date, statement)
                    VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    doc_id, counter_account_id, currency_code, exchange_rate,
                    total if c_debit else 0, 0 if c_debit else total,
                    base_total if c_debit else 0, 0 if c_debit else base_total,
                    doc_date, statement or doc_type
                ))
            # If invoice has paid_amount > 0 on credit/cash, settle paid_amount against counter/default cash
            if doc_type in ("sale", "purchase") and paid_amount > 0 and account_id:
                p_base = paid_amount * exchange_rate
                p_debit = (doc_type == "purchase")
                conn.execute("""
                    INSERT INTO ledger_entries(doc_id, account_id, currency_code, exchange_rate, debit, credit, debit_base, credit_base, entry_date, statement)
                    VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    doc_id, account_id, currency_code, exchange_rate,
                    paid_amount if p_debit else 0, 0 if p_debit else paid_amount,
                    p_base if p_debit else 0, 0 if p_debit else p_base,
                    doc_date, f"دفعة مسددة على سند #{doc_no}"
                ))
        elif doc_type == "fx" and account_id:
            # Currency exchange posting on selected account
            converted = total * (exchange_rate / (to_exchange_rate or 1.0))
            conn.execute("""
                INSERT INTO ledger_entries(doc_id, account_id, currency_code, exchange_rate, debit, credit, debit_base, credit_base, entry_date, statement)
                VALUES(?, ?, ?, ?, 0, ?, 0, ?, ?, ?)
            """, (doc_id, account_id, currency_code, exchange_rate, total, base_total, doc_date, f"مصارفة بيع {currency_code}"))
            conn.execute("""
                INSERT INTO ledger_entries(doc_id, account_id, currency_code, exchange_rate, debit, credit, debit_base, credit_base, entry_date, statement)
                VALUES(?, ?, ?, ?, ?, 0, ?, 0, ?, ?)
            """, (doc_id, account_id, to_currency_code, to_exchange_rate, converted, converted * to_exchange_rate, doc_date, f"مصارفة شراء {to_currency_code}"))

    conn.commit()
    conn.close()
    return jsonify({"status": "ok", "doc_id": doc_id, "total": total, "remaining_due": max(0.0, total - paid_amount)})

@app.route("/api/reports/<report_name>", methods=["GET"])
def api_reports(report_name):
    conn = get_db()
    if report_name == "trial_balance":
        rows = conn.execute("""
            SELECT a.account_number, a.name, a.branch_type, a.currency_code,
                   COALESCE(SUM(l.debit), 0) AS total_debit,
                   COALESCE(SUM(l.credit), 0) AS total_credit,
                   COALESCE(SUM(l.debit - l.credit), 0) AS net_balance
            FROM accounts a
            LEFT JOIN ledger_entries l ON l.account_id = a.id
            GROUP BY a.id
        """).fetchall()
    elif report_name == "stock":
        rows = conn.execute("SELECT * FROM items ORDER BY name").fetchall()
    elif report_name == "category_totals":
        rows = conn.execute("""
            SELECT a.main_type, a.branch_type, l.currency_code,
                   COALESCE(SUM(l.debit - l.credit), 0) AS total_amount
            FROM accounts a
            LEFT JOIN ledger_entries l ON l.account_id = a.id
            GROUP BY a.main_type, a.branch_type, l.currency_code
        """).fetchall()
    else:
        rows = conn.execute("""
            SELECT l.*, a.name AS account_name, a.branch_type
            FROM ledger_entries l
            LEFT JOIN accounts a ON a.id = l.account_id
            ORDER BY l.id DESC LIMIT 200
        """).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])

@app.route("/api/backup/export", methods=["GET"])
def api_backup_export():
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    dest = BACKUP_DIR / f"QWAIRAH_Backup_{stamp}.db"
    shutil.copy2(DB_PATH, dest)
    return send_file(dest, as_attachment=True, download_name=dest.name)

@app.route("/api/backup/restore", methods=["POST"])
def api_backup_restore():
    if "file" not in request.files:
        return jsonify({"status": "error", "message": "يرجى اختيار ملف قاعدة بيانات .db"}), 400
    f = request.files["file"]
    if not f.filename.endswith(".db"):
        return jsonify({"status": "error", "message": "صيغة الملف يجب أن تكون .db"}), 400
    tmp_path = BACKUP_DIR / "restore_temp.db"
    f.save(tmp_path)
    # Validate SQLite header
    with open(tmp_path, "rb") as fp:
        header = fp.read(16)
    if not header.startswith(b"SQLite format 3"):
        tmp_path.unlink(missing_ok=True)
        return jsonify({"status": "error", "message": "ملف قاعدة البيانات تالف أو غير صالح"}), 400
    shutil.copy2(tmp_path, DB_PATH)
    tmp_path.unlink(missing_ok=True)
    return jsonify({"status": "ok", "message": "تم استرجاع النسخة الاحتياطية بنجاح"})

import threading
import time
import webbrowser

def start_flask_server(host: str = "127.0.0.1", port: int = 5050):
    def _run():
        app.run(host=host, port=port, debug=False, use_reloader=False)
    t = threading.Thread(target=_run, daemon=True)
    t.start()
    return t

def open_android_webview(url: str = "http://127.0.0.1:5050"):
    try:
        from jnius import autoclass
        from android.runnable import run_on_ui_thread

        PythonActivity = autoclass("org.kivy.android.PythonActivity")
        WebView = autoclass("android.webkit.WebView")
        WebViewClient = autoclass("android.webkit.WebViewClient")
        Color = autoclass("android.graphics.Color")

        @run_on_ui_thread
        def _show_webview():
            activity = PythonActivity.mActivity
            wv = WebView(activity)
            settings = wv.getSettings()
            settings.setJavaScriptEnabled(True)
            settings.setDomStorageEnabled(True)
            settings.setAllowFileAccess(True)
            wv.setBackgroundColor(Color.parseColor("#032213"))
            wv.setWebViewClient(WebViewClient())
            activity.setContentView(wv)
            wv.loadUrl(url)

        _show_webview()
        while True:
            time.sleep(1)
    except Exception as e:
        print(f"WebView fallback ({e}), opening browser...")
        webbrowser.open(url)
        while True:
            time.sleep(1)

if __name__ == "__main__":
    print(f"QwairahSoft initialized at: {DB_PATH}")
    for p_num in ACTIVATION_PHONES:
        print(f"  Phone {p_num} -> {compute_activation_code(p_num)}")
    start_flask_server("127.0.0.1", 5050)
    time.sleep(1.0)
    if _is_android_env():
        open_android_webview("http://127.0.0.1:5050")
    else:
        app.run(host="127.0.0.1", port=5050, debug=False)
