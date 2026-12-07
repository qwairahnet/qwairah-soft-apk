import sqlite3
import os
from datetime import datetime

DB_PATH = os.environ.get("QWAIRAH_DB_PATH", "qwairah_soft.db")
MASTER_PIN = "735162242"
TRIAL_LIMIT = 100
ACTIVATION_PHONES = [
    "+967771096572",
    "+967781055501",
    "+967715107412",
    "+967735162242",
]

def get_connection(db_path: str = DB_PATH) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db(db_path: str = DB_PATH) -> None:
    conn = get_connection(db_path)
    cur = conn.cursor()

    cur.execute("""
    CREATE TABLE IF NOT EXISTS system_meta (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        app_name TEXT NOT NULL DEFAULT 'قـويــره سوفت',
        subtitle TEXT NOT NULL DEFAULT 'نظام المحاسبة المتكامل',
        pin_code TEXT NOT NULL DEFAULT '735162242',
        trial_limit INTEGER NOT NULL DEFAULT 100,
        operations_count INTEGER NOT NULL DEFAULT 0,
        is_activated INTEGER NOT NULL DEFAULT 0,
        activated_phone TEXT DEFAULT '',
        activation_code TEXT DEFAULT '',
        fiscal_year_closed INTEGER NOT NULL DEFAULT 0,
        last_backup_at TEXT DEFAULT '',
        updated_at TEXT NOT NULL
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL UNIQUE,
        main_category TEXT NOT NULL CHECK (main_category IN (
            'الأصول', 'الالتزامات وحقوق الملكية', 'المصروفات', 'الإيرادات'
        )),
        sub_category TEXT NOT NULL,
        parent_id INTEGER REFERENCES accounts(id) ON DELETE RESTRICT,
        account_type TEXT NOT NULL DEFAULT 'فرعي' CHECK (account_type IN ('رئيسي', 'فرعي', 'صندوق', 'مخزون', 'عميل', 'مورد')),
        opening_balance REAL NOT NULL DEFAULT 0.0,
        balance REAL NOT NULL DEFAULT 0.0,
        created_at TEXT NOT NULL
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sku TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL UNIQUE,
        unit TEXT NOT NULL DEFAULT 'حبة',
        cost_price REAL NOT NULL DEFAULT 0.0,
        sale_price REAL NOT NULL DEFAULT 0.0,
        stock_qty REAL NOT NULL DEFAULT 0.0,
        min_stock REAL NOT NULL DEFAULT 5.0,
        created_at TEXT NOT NULL
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS currencies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL UNIQUE,
        symbol TEXT NOT NULL,
        rate_to_base REAL NOT NULL DEFAULT 1.0,
        is_base INTEGER NOT NULL DEFAULT 0
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tx_type TEXT NOT NULL CHECK (tx_type IN (
            'مبيعات', 'مشتريات', 'مصارفة عملات', 'صرف', 'قبض', 'قيد', 'مخزنية'
        )),
        ref_no TEXT NOT NULL,
        tx_date TEXT NOT NULL,
        account_id INTEGER REFERENCES accounts(id) ON DELETE RESTRICT,
        contra_account_id INTEGER REFERENCES accounts(id) ON DELETE RESTRICT,
        item_id INTEGER REFERENCES items(id) ON DELETE RESTRICT,
        quantity REAL NOT NULL DEFAULT 0.0,
        unit_price REAL NOT NULL DEFAULT 0.0,
        total_amount REAL NOT NULL DEFAULT 0.0,
        paid_amount REAL NOT NULL DEFAULT 0.0,
        remaining_amount REAL NOT NULL DEFAULT 0.0,
        currency_code TEXT NOT NULL DEFAULT 'YER',
        exchange_rate REAL NOT NULL DEFAULT 1.0,
        converted_amount REAL NOT NULL DEFAULT 0.0,
        notes TEXT DEFAULT '',
        created_at TEXT NOT NULL
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        level TEXT NOT NULL DEFAULT 'info',
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
    );
    """)

    now = datetime.now().isoformat(timespec="seconds")
    cur.execute("SELECT id FROM system_meta WHERE id = 1")
    if not cur.fetchone():
        cur.execute("""
        INSERT INTO system_meta (id, app_name, subtitle, pin_code, trial_limit, operations_count, is_activated, updated_at)
        VALUES (1, 'قـويــره سوفت', 'نظام المحاسبة المتكامل', ?, ?, 0, 0, ?)
        """, (MASTER_PIN, TRIAL_LIMIT, now))

    default_currencies = [
        ("YER", "الريال اليمني", "ر.ي", 1.0, 1),
        ("SAR", "الريال السعودي", "ر.س", 425.0, 0),
        ("USD", "الدولار الأمريكي", "$", 1600.0, 0),
    ]
    for code, name, sym, rate, is_base in default_currencies:
        cur.execute("""
        INSERT OR IGNORE INTO currencies (code, name, symbol, rate_to_base, is_base)
        VALUES (?, ?, ?, ?, ?)
        """, (code, name, sym, rate, is_base))

    default_accounts = [
        ("101", "الصندوق الرئيسي", "الأصول", "النقدية والصناديق", None, "صندوق", 0.0, 0.0),
        ("102", "المخزون العام", "الأصول", "المخزون والسلع", None, "مخزون", 0.0, 0.0),
        ("103", "العملاء العامون", "الأصول", "الذمم المدينة", None, "عميل", 0.0, 0.0),
        ("201", "الموردون العامون", "الالتزامات وحقوق الملكية", "الذمم الدائنة", None, "مورد", 0.0, 0.0),
        ("202", "رأس المال", "الالتزامات وحقوق الملكية", "حقوق الملكية", None, "رئيسي", 0.0, 0.0),
        ("301", "مصروفات التشغيل العامة", "المصروفات", "مصروفات تشغيلية", None, "فرعي", 0.0, 0.0),
        ("401", "إيرادات المبيعات والخدمات", "الإيرادات", "إيرادات النشاط", None, "فرعي", 0.0, 0.0),
    ]
    for code, name, main_cat, sub_cat, parent_id, acc_type, open_bal, bal in default_accounts:
        cur.execute("""
        INSERT OR IGNORE INTO accounts (code, name, main_category, sub_category, parent_id, account_type, opening_balance, balance, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (code, name, main_cat, sub_cat, parent_id, acc_type, open_bal, bal, now))

    conn.commit()
    conn.close()

def check_trial_and_increment(conn: sqlite3.Connection) -> tuple[bool, str]:
    meta = conn.execute("SELECT * FROM system_meta WHERE id = 1").fetchone()
    if meta["is_activated"] == 1:
        return True, "مفعل"
    if meta["operations_count"] >= meta["trial_limit"]:
        return False, f"تم الوصول إلى الحد التجريبي ({meta['trial_limit']} عملية). يرجى تفعيل النظام عبر الأرقام المعتمدة."
    conn.execute(
        "UPDATE system_meta SET operations_count = operations_count + 1, updated_at = ? WHERE id = 1",
        (datetime.now().isoformat(timespec="seconds"),)
    )
    return True, "ضمن الحد التجريبي"

def add_alert(conn: sqlite3.Connection, title: str, message: str, level: str = "info") -> None:
    conn.execute(
        "INSERT INTO alerts (title, message, level, is_read, created_at) VALUES (?, ?, ?, 0, ?)",
        (title, message, level, datetime.now().isoformat(timespec="seconds"))
    )
