import os
import sys
import json
import sqlite3
import hashlib
import datetime
import shutil
from pathlib import Path

# محاولة استيراد مكتبات الواجهة/أندرويد عند التشغيل على الهاتف أو سطح المكتب
try:
    from kivy.app import App
    from kivy.uix.boxlayout import BoxLayout
    from kivy.core.window import Window
    from kivy.utils import platform
    KIVY_AVAILABLE = True
except Exception:
    KIVY_AVAILABLE = False

try:
    from jnius import autoclass, cast
    ANDROID_AVAILABLE = True
except Exception:
    ANDROID_AVAILABLE = False


APP_NAME = "قـويــره سوفت"
APP_EN_NAME = "QWAIRAH SOFT"
MASTER_PASSWORD = "735162242"
FREE_OPERATION_LIMIT = 100
ACTIVATION_PHONES = ["735162242", "734301802", "782834242"]
DEFAULT_DB_NAME = "qwairah_soft.db"

MANDATORY_ACCOUNTS = [
    ("1", "الأصول", "أصل", "0", 1),
    ("11", "الأصول المتداولة", "أصل", "1", 1),
    ("111", "النقدية والصناديق", "أصل", "11", 1),
    ("1111", "الصندوق الرئيسي", "أصل", "111", 1),
    ("1112", "صندوق البنك / الكريمي", "أصل", "111", 1),
    ("112", "العملاء والمدينون", "أصل", "11", 1),
    ("1121", "عملاء الشبكة والمبيعات", "أصل", "112", 1),
    ("113", "المخزون السلعي", "أصل", "11", 1),
    ("1131", "مخزون الكروت والأصناف", "أصل", "113", 1),
    ("12", "الأصول الثابتة", "أصل", "1", 1),
    ("121", "أجهزة الشبكات والمعدات", "أصل", "12", 1),
    ("122", "الطاقة الشمسية والبطاريات", "أصل", "12", 1),
    ("2", "الخصوم والالتزامات", "خصم", "0", 1),
    ("21", "الموردون والدائنون", "خصم", "2", 1),
    ("211", "موردو الأصناف والخدمات", "خصم", "21", 1),
    ("3", "حقوق الملكية", "حقوق ملكية", "0", 1),
    ("31", "رأس المال", "حقوق ملكية", "3", 1),
    ("4", "الإيرادات", "إيراد", "0", 1),
    ("41", "إيرادات المبيعات والكروت", "إيراد", "4", 1),
    ("5", "المصروفات", "مصروف", "0", 1),
    ("51", "مصروفات التشغيل والصيانة", "مصروف", "5", 1),
]


def get_storage_dir() -> Path:
    if ANDROID_AVAILABLE:
        try:
            PythonActivity = autoclass("org.kivy.android.PythonActivity")
            ctx = PythonActivity.mActivity
            base_dir = Path(ctx.getExternalFilesDir(None).getAbsolutePath())
            target = base_dir / "QwairahSoft"
            target.mkdir(parents=True, exist_ok=True)
            return target
        except Exception:
            pass
    target = Path.cwd() / "qwairah_data"
    target.mkdir(parents=True, exist_ok=True)
    return target


def generate_activation_code(phone: str) -> str:
    clean_phone = "".join(ch for ch in str(phone) if ch.isdigit())
    raw = f"QWAIRAH-SOFT::{clean_phone}::{MASTER_PASSWORD}".encode("utf-8")
    digest = hashlib.sha256(raw).hexdigest().upper()
    return f"QWS-{digest[:4]}-{digest[4:8]}-{digest[8:12]}"


class QwairahDatabase:
    def __init__(self, db_path: Path):
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self.init_schema()
        self.seed_defaults()

    def init_schema(self):
        cur = self.conn.cursor()
        cur.executescript("""
        CREATE TABLE IF NOT EXISTS system_meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS accounts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            acc_type TEXT NOT NULL,
            parent_code TEXT DEFAULT '0',
            is_system INTEGER DEFAULT 0,
            phone TEXT DEFAULT '',
            address TEXT DEFAULT '',
            opening_balance REAL DEFAULT 0.0,
            currency TEXT DEFAULT 'YER',
            active INTEGER DEFAULT 1,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            category TEXT DEFAULT 'عام',
            unit TEXT DEFAULT 'حبة',
            cost_price REAL DEFAULT 0.0,
            sale_price REAL DEFAULT 0.0,
            stock_qty REAL DEFAULT 0.0,
            currency TEXT DEFAULT 'YER',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS currencies (
            code TEXT PRIMARY KEY,
            name_ar TEXT NOT NULL,
            symbol TEXT NOT NULL,
            rate_to_base REAL NOT NULL DEFAULT 1.0,
            is_base INTEGER DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS invoices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            inv_type TEXT NOT NULL, -- sale, purchase, sale_return, purchase_return
            inv_no TEXT UNIQUE NOT NULL,
            party_account_code TEXT NOT NULL,
            payment_method TEXT DEFAULT 'cash', -- cash, credit, bank
            currency TEXT DEFAULT 'YER',
            exchange_rate REAL DEFAULT 1.0,
            subtotal REAL DEFAULT 0.0,
            discount REAL DEFAULT 0.0,
            total REAL DEFAULT 0.0,
            notes TEXT DEFAULT '',
            inv_date TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS invoice_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            invoice_id INTEGER NOT NULL,
            item_code TEXT NOT NULL,
            item_name TEXT NOT NULL,
            qty REAL NOT NULL,
            unit_price REAL NOT NULL,
            line_total REAL NOT NULL,
            FOREIGN KEY(invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS vouchers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            voucher_type TEXT NOT NULL, -- receipt, payment
            voucher_no TEXT UNIQUE NOT NULL,
            account_code TEXT NOT NULL,
            cash_account_code TEXT NOT NULL,
            amount REAL NOT NULL,
            currency TEXT DEFAULT 'YER',
            exchange_rate REAL DEFAULT 1.0,
            reference_no TEXT DEFAULT '',
            notes TEXT DEFAULT '',
            voucher_date TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS journal_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            entry_no TEXT UNIQUE NOT NULL,
            entry_type TEXT NOT NULL, -- journal, stock_in, stock_out, exchange
            description TEXT NOT NULL,
            entry_date TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS journal_lines (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            entry_id INTEGER NOT NULL,
            account_code TEXT NOT NULL,
            debit REAL DEFAULT 0.0,
            credit REAL DEFAULT 0.0,
            currency TEXT DEFAULT 'YER',
            amount_foreign REAL DEFAULT 0.0,
            memo TEXT DEFAULT '',
            FOREIGN KEY(entry_id) REFERENCES journal_entries(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS operations_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            op_category TEXT NOT NULL,
            op_ref TEXT NOT NULL,
            summary TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        """)
        self.conn.commit()

    def seed_defaults(self):
        now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        defaults = {
            "company_name": "شبكة قـويــره نت - قـويــره سوفت",
            "company_subtitle": "عدن - خور مكسر / العريش / غازي علوان",
            "company_phones": "735162242 | 734301802 | 782834242",
            "master_password": MASTER_PASSWORD,
            "activated": "0",
            "activation_phone": "",
            "activation_code": "",
            "gdrive_folder": "QwairahSoft_Backups",
            "gdrive_auto_backup": "0",
            "theme_accent": "green-gold",
        }
        cur = self.conn.cursor()
        for k, v in defaults.items():
            cur.execute("INSERT OR IGNORE INTO system_meta (key, value) VALUES (?, ?)", (k, v))

        default_currencies = [
            ("YER", "ريال يمني", "ر.ي", 1.0, 1),
            ("SAR", "ريال سعودي", "ر.س", 430.0, 0),
            ("USD", "دولار أمريكي", "$", 1620.0, 0),
        ]
        for code, name_ar, symbol, rate, is_base in default_currencies:
            cur.execute(
                "INSERT OR IGNORE INTO currencies (code, name_ar, symbol, rate_to_base, is_base) VALUES (?, ?, ?, ?, ?)",
                (code, name_ar, symbol, rate, is_base),
            )

        for code, name, acc_type, parent_code, is_system in MANDATORY_ACCOUNTS:
            cur.execute(
                """
                INSERT OR IGNORE INTO accounts
                (code, name, acc_type, parent_code, is_system, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (code, name, acc_type, parent_code, is_system, now),
            )

        sample_items = [
            ("ITM-100", "كرت نت 100 ريال", "كروت إنترنت", "كرت", 85.0, 100.0, 500.0, "YER"),
            ("ITM-500", "كرت نت 500 ريال", "كروت إنترنت", "كرت", 425.0, 500.0, 300.0, "YER"),
            ("ITM-1000", "كرت نت 1000 ريال", "كروت إنترنت", "كرت", 850.0, 1000.0, 200.0, "YER"),
            ("ITM-AP", "راوتر / نقطة وصول خارجية", "أجهزة ومعدات", "حبة", 45000.0, 52000.0, 10.0, "YER"),
        ]
        for code, name, cat, unit, cost_p, sale_p, qty, curr in sample_items:
            cur.execute(
                """
                INSERT OR IGNORE INTO items
                (code, name, category, unit, cost_price, sale_price, stock_qty, currency, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (code, name, cat, unit, cost_p, sale_p, qty, curr, now),
            )

        self.conn.commit()

    def get_meta(self, key: str, default: str = "") -> str:
        row = self.conn.execute("SELECT value FROM system_meta WHERE key = ?", (key,)).fetchone()
        return row["value"] if row else default

    def set_meta(self, key: str, value: str):
        self.conn.execute(
            "INSERT INTO system_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            (key, str(value)),
        )
        self.conn.commit()

    def operation_count(self) -> int:
        row = self.conn.execute("SELECT COUNT(*) AS cnt FROM operations_log").fetchone()
        return int(row["cnt"]) if row else 0

    def is_activated(self) -> bool:
        return self.get_meta("activated", "0") == "1"

    def check_operation_quota(self):
        used = self.operation_count()
        if not self.is_activated() and used >= FREE_OPERATION_LIMIT:
            raise PermissionError(
                f"تم استنفاد حد النسخة التجريبية ({FREE_OPERATION_LIMIT} عملية). يرجى تفعيل النظام عبر الأرقام المعتمدة: 735162242 / 734301802 / 782834242"
            )

    def log_operation(self, category: str, ref: str, summary: str):
        now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        self.conn.execute(
            "INSERT INTO operations_log (op_category, op_ref, summary, created_at) VALUES (?, ?, ?, ?)",
            (category, ref, summary, now),
        )
        self.conn.commit()

    def activate_system(self, phone: str, code: str) -> dict:
        clean_phone = "".join(ch for ch in str(phone) if ch.isdigit())
        if clean_phone not in ACTIVATION_PHONES:
            return {"ok": False, "message": "رقم الهاتف غير معتمد للتفعيل."}
        expected = generate_activation_code(clean_phone)
        if code.strip().upper() != expected and code.strip() != MASTER_PASSWORD:
            return {"ok": False, "message": f"رمز التفعيل غير صحيح. الرمز المولد لهذا الرقم هو: {expected}"}
        self.set_meta("activated", "1")
        self.set_meta("activation_phone", clean_phone)
        self.set_meta("activation_code", code.strip().upper())
        return {"ok": True, "message": "تم تفعيل نظام قـويــره سوفت بنجاح بكامل الصلاحيات!"}

    def add_journal_entry(self, entry_type: str, description: str, lines: list, entry_date: str = None) -> str:
        now = datetime.datetime.now()
        if not entry_date:
            entry_date = now.strftime("%Y-%m-%d")
        stamp = now.strftime("%Y%m%d%H%M%S%f")[-10:]
        entry_no = f"JV-{stamp}"
        cur = self.conn.cursor()
        cur.execute(
            "INSERT INTO journal_entries (entry_no, entry_type, description, entry_date, created_at) VALUES (?, ?, ?, ?, ?)",
            (entry_no, entry_type, description, entry_date, now.strftime("%Y-%m-%d %H:%M:%S")),
        )
        entry_id = cur.lastrowid
        for line in lines:
            cur.execute(
                """
                INSERT INTO journal_lines
                (entry_id, account_code, debit, credit, currency, amount_foreign, memo)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    entry_id,
                    line["account_code"],
                    float(line.get("debit", 0.0)),
                    float(line.get("credit", 0.0)),
                    line.get("currency", "YER"),
                    float(line.get("amount_foreign", 0.0)),
                    line.get("memo", description),
                ),
            )
        self.conn.commit()
        return entry_no

    def create_invoice(self, data: dict) -> dict:
        self.check_operation_quota()
        inv_type = data.get("inv_type", "sale")
        party_code = data.get("party_account_code", "1121")
        payment_method = data.get("payment_method", "cash")
        currency = data.get("currency", "YER")
        rate = float(data.get("exchange_rate", 1.0) or 1.0)
        discount = float(data.get("discount", 0.0) or 0.0)
        notes = data.get("notes", "")
        inv_date = data.get("inv_date") or datetime.datetime.now().strftime("%Y-%m-%d")
        items_list = data.get("items", [])

        subtotal = 0.0
        for it in items_list:
            qty = float(it.get("qty", 0.0))
            price = float(it.get("unit_price", 0.0))
            subtotal += qty * price

        total_foreign = max(0.0, subtotal - discount)
        total_base = total_foreign * (rate if currency != "YER" else 1.0)

        stamp = datetime.datetime.now().strftime("%Y%m%d%H%M%S")[-8:]
        prefix_map = {
            "sale": "INV-S",
            "purchase": "INV-P",
            "sale_return": "INV-SR",
            "purchase_return": "INV-PR",
        }
        inv_no = f"{prefix_map.get(inv_type, 'INV')}-{stamp}"
        now_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        cur = self.conn.cursor()
        cur.execute(
            """
            INSERT INTO invoices
            (inv_type, inv_no, party_account_code, payment_method, currency, exchange_rate, subtotal, discount, total, notes, inv_date, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (inv_type, inv_no, party_code, payment_method, currency, rate, subtotal, discount, total_foreign, notes, inv_date, now_str),
        )
        inv_id = cur.lastrowid

        for it in items_list:
            code = it.get("item_code", "ITM-100")
            name = it.get("item_name", "صنف")
            qty = float(it.get("qty", 1.0))
            price = float(it.get("unit_price", 0.0))
            line_total = qty * price
            cur.execute(
                "INSERT INTO invoice_items (invoice_id, item_code, item_name, qty, unit_price, line_total) VALUES (?, ?, ?, ?, ?, ?)",
                (inv_id, code, name, qty, price, line_total),
            )
            if inv_type in ("sale", "purchase_return"):
                cur.execute("UPDATE items SET stock_qty = stock_qty - ? WHERE code = ?", (qty, code))
            elif inv_type in ("purchase", "sale_return"):
                cur.execute("UPDATE items SET stock_qty = stock_qty + ? WHERE code = ?", (qty, code))

        # توليد القيد المحاسبي التلقائي
        cash_acc = "1112" if payment_method == "bank" else "1111"
        if inv_type == "sale":
            debit_acc = party_code if payment_method == "credit" else cash_acc
            lines = [
                {"account_code": debit_acc, "debit": total_base, "credit": 0.0, "currency": currency, "amount_foreign": total_foreign, "memo": f"فاتورة مبيعات {inv_no}"},
                {"account_code": "41", "debit": 0.0, "credit": total_base, "currency": currency, "amount_foreign": total_foreign, "memo": f"إيراد فاتورة {inv_no}"},
            ]
        elif inv_type == "purchase":
            credit_acc = party_code if payment_method == "credit" else cash_acc
            lines = [
                {"account_code": "1131", "debit": total_base, "credit": 0.0, "currency": currency, "amount_foreign": total_foreign, "memo": f"مشتريات فاتورة {inv_no}"},
                {"account_code": credit_acc, "debit": 0.0, "credit": total_base, "currency": currency, "amount_foreign": total_foreign, "memo": f"سداد/التزام فاتورة {inv_no}"},
            ]
        elif inv_type == "sale_return":
            credit_acc = party_code if payment_method == "credit" else cash_acc
            lines = [
                {"account_code": "41", "debit": total_base, "credit": 0.0, "currency": currency, "amount_foreign": total_foreign, "memo": f"مردود مبيعات {inv_no}"},
                {"account_code": credit_acc, "debit": 0.0, "credit": total_base, "currency": currency, "amount_foreign": total_foreign, "memo": f"تسوية مردود {inv_no}"},
            ]
        else:
            debit_acc = party_code if payment_method == "credit" else cash_acc
            lines = [
                {"account_code": debit_acc, "debit": total_base, "credit": 0.0, "currency": currency, "amount_foreign": total_foreign, "memo": f"تسوية مردود مشتريات {inv_no}"},
                {"account_code": "1131", "debit": 0.0, "credit": total_base, "currency": currency, "amount_foreign": total_foreign, "memo": f"مردود مشتريات {inv_no}"},
            ]

        jv_no = self.add_journal_entry(f"invoice_{inv_type}", f"{inv_no} - {notes}".strip(" -"), lines, inv_date)
        self.conn.commit()
        self.log_operation("invoice", inv_no, f"{inv_type} بقيمة {total_foreign} {currency}")
        return {"ok": True, "inv_no": inv_no, "journal_no": jv_no, "total": total_foreign, "total_base": total_base}

    def create_voucher(self, data: dict) -> dict:
        self.check_operation_quota()
        v_type = data.get("voucher_type", "receipt") # receipt (قبض), payment (صرف)
        acc_code = data.get("account_code", "1121")
        cash_acc = data.get("cash_account_code", "1111")
        amount = float(data.get("amount", 0.0))
        currency = data.get("currency", "YER")
        rate = float(data.get("exchange_rate", 1.0) or 1.0)
        ref_no = data.get("reference_no", "")
        notes = data.get("notes", "")
        v_date = data.get("voucher_date") or datetime.datetime.now().strftime("%Y-%m-%d")

        amount_base = amount * (rate if currency != "YER" else 1.0)
        stamp = datetime.datetime.now().strftime("%Y%m%d%H%M%S")[-8:]
        prefix = "RCV" if v_type == "receipt" else "PAY"
        v_no = f"{prefix}-{stamp}"
        now_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        self.conn.execute(
            """
            INSERT INTO vouchers
            (voucher_type, voucher_no, account_code, cash_account_code, amount, currency, exchange_rate, reference_no, notes, voucher_date, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (v_type, v_no, acc_code, cash_acc, amount, currency, rate, ref_no, notes, v_date, now_str),
        )

        if v_type == "receipt":
            lines = [
                {"account_code": cash_acc, "debit": amount_base, "credit": 0.0, "currency": currency, "amount_foreign": amount, "memo": f"سند قبض {v_no}"},
                {"account_code": acc_code, "debit": 0.0, "credit": amount_base, "currency": currency, "amount_foreign": amount, "memo": f"تحصيل سند {v_no}"},
            ]
        else:
            lines = [
                {"account_code": acc_code, "debit": amount_base, "credit": 0.0, "currency": currency, "amount_foreign": amount, "memo": f"سند صرف {v_no}"},
                {"account_code": cash_acc, "debit": 0.0, "credit": amount_base, "currency": currency, "amount_foreign": amount, "memo": f"صرف نقدي {v_no}"},
            ]

        jv_no = self.add_journal_entry(f"voucher_{v_type}", f"{v_no} - {notes}".strip(" -"), lines, v_date)
        self.conn.commit()
        self.log_operation("voucher", v_no, f"{v_type} بمبلغ {amount} {currency}")
        return {"ok": True, "voucher_no": v_no, "journal_no": jv_no, "amount_base": amount_base}

    def create_exchange(self, data: dict) -> dict:
        self.check_operation_quota()
        from_curr = data.get("from_currency", "SAR")
        to_curr = data.get("to_currency", "YER")
        amount = float(data.get("amount", 0.0))
        rate = float(data.get("rate", 430.0))
        cash_acc = data.get("cash_account_code", "1111")
        notes = data.get("notes", f"مصارفة {amount} {from_curr} إلى {to_curr}")
        ex_date = data.get("ex_date") or datetime.datetime.now().strftime("%Y-%m-%d")

        if from_curr == "YER" and to_curr != "YER":
            base_val = amount
            converted = amount / rate if rate else 0.0
        elif from_curr != "YER" and to_curr == "YER":
            base_val = amount * rate
            converted = base_val
        else:
            base_val = amount * rate
            converted = amount

        lines = [
            {"account_code": cash_acc, "debit": base_val, "credit": 0.0, "currency": to_curr, "amount_foreign": converted, "memo": f"شراء {to_curr} - {notes}"},
            {"account_code": cash_acc, "debit": 0.0, "credit": base_val, "currency": from_curr, "amount_foreign": amount, "memo": f"بيع {from_curr} - {notes}"},
        ]
        jv_no = self.add_journal_entry("exchange", notes, lines, ex_date)
        self.log_operation("exchange", jv_no, notes)
        return {"ok": True, "journal_no": jv_no, "converted": round(converted, 2), "base_value": round(base_val, 2)}

    def get_account_balances(self) -> list:
        accounts = self.conn.execute("SELECT * FROM accounts ORDER BY code ASC").fetchall()
        result = []
        for acc in accounts:
            code = acc["code"]
            row = self.conn.execute(
                """
                SELECT
                    COALESCE(SUM(debit), 0.0) AS total_debit,
                    COALESCE(SUM(credit), 0.0) AS total_credit
                FROM journal_lines
                WHERE account_code = ?
                """,
                (code,),
            ).fetchone()
            debit = float(row["total_debit"]) + (float(acc["opening_balance"]) if acc["acc_type"] in ("أصل", "مصروف") else 0.0)
            credit = float(row["total_credit"]) + (float(acc["opening_balance"]) if acc["acc_type"] in ("خصم", "حقوق ملكية", "إيراد") else 0.0)
            balance = (debit - credit) if acc["acc_type"] in ("أصل", "مصروف") else (credit - debit)
            result.append({
                "id": acc["id"],
                "code": code,
                "name": acc["name"],
                "acc_type": acc["acc_type"],
                "parent_code": acc["parent_code"],
                "is_system": acc["is_system"],
                "phone": acc["phone"],
                "address": acc["address"],
                "opening_balance": acc["opening_balance"],
                "debit": round(debit, 2),
                "credit": round(credit, 2),
                "balance": round(balance, 2),
            })
        return result

    def export_backup_db(self, destination_path: str = None) -> str:
        storage = get_storage_dir()
        stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        out_path = Path(destination_path) if destination_path else (storage / f"qwairah_soft_backup_{stamp}.db")
        out_path.parent.mkdir(parents=True, exist_ok=True)
        self.conn.commit()
        shutil.copy2(str(self.db_path), str(out_path))
        return str(out_path)

    def import_backup_db(self, source_path: str) -> dict:
        src = Path(source_path)
        if not src.exists():
            return {"ok": False, "message": "ملف النسخة الاحتياطية غير موجود."}
        test_conn = sqlite3.connect(str(src))
        tables = {r[0] for r in test_conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        test_conn.close()
        if not {"accounts", "journal_entries", "journal_lines"}.intersection(tables):
            return {"ok": False, "message": "الملف المختار ليس قاعدة بيانات محاسبية صالحة (.db)."}
        self.conn.close()
        shutil.copy2(str(src), str(self.db_path))
        self.conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self.init_schema()
        self.seed_defaults()
        return {"ok": True, "message": "تم استيراد قاعدة البيانات (.db) ودمج/تحديث الحسابات بنجاح."}


class QwairahBackendBridge:
    def __init__(self, db: QwairahDatabase):
        self.db = db

    def handle_command(self, payload_json: str) -> str:
        try:
            req = json.loads(payload_json)
            action = req.get("action", "")
            data = req.get("data", {})

            if action == "get_dashboard":
                balances = self.db.get_account_balances()
                items = [dict(r) for r in self.db.conn.execute("SELECT * FROM items ORDER BY id DESC").fetchall()]
                currencies = [dict(r) for r in self.db.conn.execute("SELECT * FROM currencies").fetchall()]
                invoices = [dict(r) for r in self.db.conn.execute("SELECT * FROM invoices ORDER BY id DESC LIMIT 100").fetchall()]
                vouchers = [dict(r) for r in self.db.conn.execute("SELECT * FROM vouchers ORDER BY id DESC LIMIT 100").fetchall()]
                entries = [dict(r) for r in self.db.conn.execute("SELECT * FROM journal_entries ORDER BY id DESC LIMIT 100").fetchall()]
                lines = [dict(r) for r in self.db.conn.execute("SELECT * FROM journal_lines ORDER BY id DESC LIMIT 300").fetchall()]
                used_ops = self.db.operation_count()
                return json.dumps({
                    "ok": True,
                    "meta": {
                        "company_name": self.db.get_meta("company_name"),
                        "company_subtitle": self.db.get_meta("company_subtitle"),
                        "company_phones": self.db.get_meta("company_phones"),
                        "activated": self.db.is_activated(),
                        "activation_phone": self.db.get_meta("activation_phone"),
                        "used_ops": used_ops,
                        "free_limit": FREE_OPERATION_LIMIT,
                        "remaining_ops": max(0, FREE_OPERATION_LIMIT - used_ops),
                        "gdrive_folder": self.db.get_meta("gdrive_folder"),
                        "gdrive_auto_backup": self.db.get_meta("gdrive_auto_backup"),
                        "db_path": str(self.db.db_path),
                    },
                    "accounts": balances,
                    "items": items,
                    "currencies": currencies,
                    "invoices": invoices,
                    "vouchers": vouchers,
                    "entries": entries,
                    "lines": lines,
                }, ensure_ascii=False)

            elif action == "add_account":
                self.db.check_operation_quota()
                now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                code = str(data.get("code", "")).strip()
                name = str(data.get("name", "")).strip()
                acc_type = str(data.get("acc_type", "أصل")).strip()
                parent_code = str(data.get("parent_code", "112")).strip()
                phone = str(data.get("phone", "")).strip()
                address = str(data.get("address", "")).strip()
                opening = float(data.get("opening_balance", 0.0) or 0.0)
                if not code or not name:
                    return json.dumps({"ok": False, "message": "يرجى إدخال رمز واسم الحساب."}, ensure_ascii=False)
                self.db.conn.execute(
                    """
                    INSERT INTO accounts (code, name, acc_type, parent_code, is_system, phone, address, opening_balance, created_at)
                    VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)
                    """,
                    (code, name, acc_type, parent_code, phone, address, opening, now),
                )
                self.db.conn.commit()
                self.db.log_operation("account", code, f"إضافة حساب {name}")
                return json.dumps({"ok": True, "message": "تمت إضافة الحساب بنجاح."}, ensure_ascii=False)

            elif action == "add_item":
                self.db.check_operation_quota()
                now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                self.db.conn.execute(
                    """
                    INSERT INTO items (code, name, category, unit, cost_price, sale_price, stock_qty, currency, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        data.get("code", f"ITM-{now[-6:]}"),
                        data.get("name", "صنف جديد"),
                        data.get("category", "عام"),
                        data.get("unit", "حبة"),
                        float(data.get("cost_price", 0.0) or 0.0),
                        float(data.get("sale_price", 0.0) or 0.0),
                        float(data.get("stock_qty", 0.0) or 0.0),
                        data.get("currency", "YER"),
                        now,
                    ),
                )
                self.db.conn.commit()
                self.db.log_operation("item", data.get("code", "ITM"), f"إضافة صنف {data.get('name')}")
                return json.dumps({"ok": True, "message": "تم حفظ الصنف في المخزون."}, ensure_ascii=False)

            elif action == "create_invoice":
                res = self.db.create_invoice(data)
                return json.dumps(res, ensure_ascii=False)

            elif action == "create_voucher":
                res = self.db.create_voucher(data)
                return json.dumps(res, ensure_ascii=False)

            elif action == "create_exchange":
                res = self.db.create_exchange(data)
                return json.dumps(res, ensure_ascii=False)

            elif action == "create_journal":
                self.db.check_operation_quota()
                lines = data.get("lines", [])
                total_d = sum(float(x.get("debit", 0.0)) for x in lines)
                total_c = sum(float(x.get("credit", 0.0)) for x in lines)
                if round(total_d, 2) != round(total_c, 2) or total_d <= 0:
                    return json.dumps({"ok": False, "message": "يجب أن يكون القيد متوازناً (المدين = الدائن) وأكبر من صفر."}, ensure_ascii=False)
                jv_no = self.db.add_journal_entry("journal", data.get("description", "قيد محاسبي"), lines, data.get("entry_date"))
                self.db.log_operation("journal", jv_no, data.get("description", "قيد محاسبي"))
                return json.dumps({"ok": True, "journal_no": jv_no, "message": f"تم ترحيل القيد {jv_no} بنجاح."}, ensure_ascii=False)

            elif action == "update_currency":
                self.db.conn.execute(
                    "UPDATE currencies SET rate_to_base = ? WHERE code = ?",
                    (float(data.get("rate_to_base", 1.0)), data.get("code", "YER")),
                )
                self.db.conn.commit()
                return json.dumps({"ok": True, "message": "تم تحديث سعر الصرف."}, ensure_ascii=False)

            elif action == "save_settings":
                for k, v in data.items():
                    self.db.set_meta(k, v)
                return json.dumps({"ok": True, "message": "تم حفظ الإعدادات بنجاح."}, ensure_ascii=False)

            elif action == "activate":
                res = self.db.activate_system(data.get("phone", ""), data.get("code", ""))
                return json.dumps(res, ensure_ascii=False)

            elif action == "export_db":
                path = self.db.export_backup_db(data.get("dest_path"))
                return json.dumps({"ok": True, "path": path, "message": f"تم تصدير النسخة الاحتياطية: {path}"}, ensure_ascii=False)

            elif action == "import_db":
                res = self.db.import_backup_db(data.get("source_path", ""))
                return json.dumps(res, ensure_ascii=False)

            else:
                return json.dumps({"ok": False, "message": f"أمر غير معروف: {action}"}, ensure_ascii=False)

        except PermissionError as pe:
            return json.dumps({"ok": False, "limit_reached": True, "message": str(pe)}, ensure_ascii=False)
        except Exception as exc:
            return json.dumps({"ok": False, "message": f"حدث خطأ: {exc}"}, ensure_ascii=False)


if KIVY_AVAILABLE:
    class QwairahSoftApp(App):
        def build(self):
            self.title = f"{APP_NAME} - {APP_EN_NAME}"
            db_path = get_storage_dir() / DEFAULT_DB_NAME
            self.db = QwairahDatabase(db_path)
            self.bridge = QwairahBackendBridge(self.db)
            layout = BoxLayout()
            if ANDROID_AVAILABLE:
                self._launch_android_webview(layout)
            return layout

        def _launch_android_webview(self, layout):
            from kivy.clock import Clock
            WebView = autoclass("android.webkit.WebView")
            WebViewClient = autoclass("android.webkit.WebViewClient")
            PythonActivity = autoclass("org.kivy.android.PythonActivity")
            activity = PythonActivity.mActivity

            def create_wv(dt):
                wv = WebView(activity)
                settings = wv.getSettings()
                settings.setJavaScriptEnabled(True)
                settings.setDomStorageEnabled(True)
                settings.setAllowFileAccess(True)
                wv.setWebViewClient(WebViewClient())
                html_path = Path(__file__).parent / "static" / "index.html"
                wv.loadUrl(f"file://{html_path}")
                activity.setContentView(wv)

            Clock.schedule_once(create_wv, 0.2)


if __name__ == "__main__":
    db_file = get_storage_dir() / DEFAULT_DB_NAME
    db = QwairahDatabase(db_file)
    bridge = QwairahBackendBridge(db)
    if KIVY_AVAILABLE and ANDROID_AVAILABLE:
        QwairahSoftApp().run()
    else:
        print(f"QwairahSoft initialized at: {db_file}")
        print("Sample activation codes:")
        for ph in ACTIVATION_PHONES:
            print(f"  Phone {ph} -> {generate_activation_code(ph)}")
