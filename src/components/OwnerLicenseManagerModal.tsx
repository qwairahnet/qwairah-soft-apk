import { useState } from 'react';
import {
  buildAnnualClientEntry,
  OWNER_MASTER_KEY,
  type RemoteStatusPayload,
} from '../services/licenseService';

interface Props {
  currentDeviceId: string;
  currentMacId: string;
  onClose: () => void;
}

export function OwnerLicenseManagerModal({
  currentDeviceId,
  currentMacId,
  onClose,
}: Props) {
  const [masterKeyInput, setMasterKeyInput] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [clientName, setClientName] = useState('');
  const [targetDeviceId, setTargetDeviceId] = useState(currentDeviceId);
  const [targetMac, setTargetMac] = useState(currentMacId);
  const [years, setYears] = useState(1);
  const [enabled, setEnabled] = useState(true);
  const [generatedSnippet, setGeneratedSnippet] = useState('');
  const [copied, setCopied] = useState(false);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (masterKeyInput.trim() === OWNER_MASTER_KEY) {
      setUnlocked(true);
      generateSnippet();
    } else {
      alert('مفتاح المالك غير صحيح');
    }
  };

  const generateSnippet = (customYears = years, customEnabled = enabled) => {
    const cleanId = (targetDeviceId.trim() || currentDeviceId).toUpperCase();
    const entry = buildAnnualClientEntry({
      clientName: clientName.trim() || 'عميل جديد',
      mac: targetMac.trim().toUpperCase(),
      years: customYears,
      enabled: customEnabled,
    });

    const snippet: RemoteStatusPayload = {
      updated_at: new Date().toISOString(),
      global: {
        enabled: true,
        message: 'تم إيقاف تشغيل النظام مؤقتاً من قِبل الإدارة.',
      },
      devices: {
        [cleanId]: entry,
      },
    };

    setGeneratedSnippet(JSON.stringify(snippet, null, 2));
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!generatedSnippet) return;
    try {
      await navigator.clipboard.writeText(generatedSnippet);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0,0,0,0.78)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
      }}
      dir="rtl"
    >
      <div className="card" style={{ width: 'min(96vw, 680px)', maxHeight: '90vh', overflow: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 className="goldt" style={{ margin: 0 }}>
            👑 لوحة مالك التطبيق — تفعيل وتجديد العملاء سنوياً
          </h3>
          <button className="btn sm" onClick={onClose}>
            ✖ إغلاق
          </button>
        </div>

        {!unlocked ? (
          <form onSubmit={handleUnlock}>
            <div className="note">
              هذه اللوحة خاصة بك كمالك للنظام لتوليد بيانات التفعيل والتجديد السنوي وإضافتها في ملف <b>status.json</b>.
              <br />
              مفتاح المالك الافتراضي: <strong dir="ltr">{OWNER_MASTER_KEY}</strong>
            </div>
            <div className="fld">
              <label>أدخل مفتاح المالك</label>
              <input
                type="password"
                dir="ltr"
                value={masterKeyInput}
                onChange={(e) => setMasterKeyInput(e.target.value)}
                placeholder={OWNER_MASTER_KEY}
              />
            </div>
            <button type="submit" className="btn orange big">
              🔓 فتح لوحة الإدارة
            </button>
          </form>
        ) : (
          <div>
            <div className="grid2">
              <div className="fld">
                <label>اسم العميل / المنشأة</label>
                <input
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="مثال: مؤسسة الأفق التجارية"
                />
              </div>
              <div className="fld">
                <label>معرّف الجهاز (Device ID)</label>
                <input
                  dir="ltr"
                  value={targetDeviceId}
                  onChange={(e) => setTargetDeviceId(e.target.value)}
                />
              </div>
              <div className="fld">
                <label>معرّف الماك (MAC ID)</label>
                <input
                  dir="ltr"
                  value={targetMac}
                  onChange={(e) => setTargetMac(e.target.value)}
                />
              </div>
              <div className="fld">
                <label>مدة الاشتراك (بالسنوات)</label>
                <select
                  value={years}
                  onChange={(e) => {
                    const y = Number(e.target.value) || 1;
                    setYears(y);
                    generateSnippet(y, enabled);
                  }}
                >
                  <option value={1}>سنة واحدة (تجديد سنوي)</option>
                  <option value={2}>سنتان</option>
                  <option value={3}>3 سنوات</option>
                </select>
              </div>
            </div>

            <div className="fld">
              <label>حالة الاشتراك</label>
              <select
                value={enabled ? '1' : '0'}
                onChange={(e) => {
                  const en = e.target.value === '1';
                  setEnabled(en);
                  generateSnippet(years, en);
                }}
              >
                <option value="1">مفعّل وسارٍ</option>
                <option value="0">موقّف مؤقتاً</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
              <button type="button" className="btn orange" onClick={() => generateSnippet(years, enabled)}>
                🔄 توليد / تجديد الاشتراك الآن
              </button>
              <button type="button" className="btn gold" onClick={handleCopy}>
                {copied ? '✔ تم النسخ' : '📋 نسخ JSON'}
              </button>
            </div>

            <div className="fld">
              <label>مخرجات JSON الجاهزة للإضافة في status.json</label>
              <pre className="code-box">{generatedSnippet}</pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
