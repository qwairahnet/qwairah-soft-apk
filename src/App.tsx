import { useEffect, useState } from 'react';
import {
  checkAnnualLicense,
  getOrCreateDeviceId,
  getOrCreateMacId,
  type AnnualLicenseResult,
} from './services/licenseService';
import { OwnerLicenseManagerModal } from './components/OwnerLicenseManagerModal';

// استبدل هذا الرابط برابط ملف status.json الخاص بك (مثلاً على GitHub Pages أو Raw)
const STATUS_URL =
  'https://qwairahnet.github.io/qwairah-soft-license/status.json';

export function App() {
  const [checking, setChecking] = useState(true);
  const [deviceId, setDeviceId] = useState('');
  const [macId, setMacId] = useState('');
  const [license, setLicense] = useState<AnnualLicenseResult | null>(null);
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const runLicenseCheck = async () => {
    setChecking(true);
    try {
      const [id, mac] = await Promise.all([
        getOrCreateDeviceId('QWR'),
        getOrCreateMacId(),
      ]);
      setDeviceId(id);
      setMacId(mac);

      const res = await checkAnnualLicense({
        statusUrl: STATUS_URL,
        deviceId: id,
        macAddress: mac,
      });
      setLicense(res);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    runLicenseCheck();
  }, []);

  const copyDeviceId = async () => {
    if (!deviceId) return;
    try {
      await navigator.clipboard.writeText(deviceId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      setCopiedId(false);
    }
  };

  if (checking) {
    return (
      <div className="container" dir="rtl" style={{ textAlign: 'center', paddingTop: 80 }}>
        <div className="card">
          <img
            src="QWAIRAH_SOFT.png"
            alt="قـويــره سوفت"
            style={{ width: 84, height: 84, objectFit: 'contain', marginBottom: 12 }}
          />
          <h2 className="goldt">قـويــره سوفت</h2>
          <p>جاري التحقق من صلاحية الاشتراك السنوي...</p>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl">
      <header className="appbar">
        <div className="brand">
          <div className="lg">
            <img src="QWAIRAH_SOFT.png" alt="شعار قـويــره سوفت" />
          </div>
          <div>
            <h1 className="goldt">قـويــره سوفت</h1>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {license?.allowed && typeof license.daysRemaining === 'number' && (
            <span className="pill ok">✔ متبقي {license.daysRemaining} يوم</span>
          )}
          <button className="btn gold sm" onClick={() => setOwnerModalOpen(true)}>
            👑 إدارة التفعيل السنوي
          </button>
        </div>
      </header>

      <main className="container">
        {!license?.allowed ? (
          <div className="card" style={{ textAlign: 'center', marginTop: 24 }}>
            <div style={{ fontSize: 44, marginBottom: 8 }}>🔒</div>
            <h2 className="goldt">تنبيه الاشتراك السنوي</h2>
            <p style={{ lineHeight: 1.9, fontSize: 15.5 }}>{license?.message}</p>

            {deviceId && (
              <div className="devbox">
                Device ID: {deviceId}
                {macId && (
                  <div style={{ fontSize: 13, color: 'var(--mut)', marginTop: 4 }}>
                    MAC ID: {macId}
                  </div>
                )}
              </div>
            )}

            {license?.expiresAt && (
              <p className="note">
                تاريخ انتهاء الاشتراك: <strong dir="ltr">{license.expiresAt}</strong>
              </p>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 14 }}>
              <button className="btn gold big" onClick={copyDeviceId}>
                {copiedId ? '✔ تم نسخ المعرّف' : '📋 نسخ معرّف الجهاز'}
              </button>
              <button className="btn orange big" onClick={runLicenseCheck}>
                🔄 إعادة التحقق من الاشتراك
              </button>
            </div>
          </div>
        ) : (
          <div className="card">
            {typeof license.daysRemaining === 'number' && license.daysRemaining <= 15 && (
              <div className="note">
                ⚠️ تنبيه: متبقي <strong>{license.daysRemaining}</strong> أيام على انتهاء الاشتراك السنوي. يرجى التواصل للتجديد.
              </div>
            )}
            <h2 className="goldt" style={{ marginTop: 0 }}>
              مرحباً بك في قـويــره سوفت — النظام المحاسبي المتكامل
            </h2>
            <p style={{ lineHeight: 1.9 }}>
              الاشتراك السنوي مفعّل وسارٍ حتى تاريخ:{' '}
              <strong dir="ltr">{license.expiresAt || 'سنة كاملة'}</strong>.
            </p>
            <div className="grid3">
              <div className="card" style={{ marginBottom: 0 }}>
                <h3 style={{ marginTop: 0, color: 'var(--gold2)' }}>🛒 المبيعات والمشتريات</h3>
                <p style={{ color: 'var(--mut)', fontSize: 13.5 }}>
                  إدارة الفواتير النقدية والآجلة والمردودات والخصومات والرسوم مع القيد المزدوج التلقائي.
                </p>
              </div>
              <div className="card" style={{ marginBottom: 0 }}>
                <h3 style={{ marginTop: 0, color: 'var(--gold2)' }}>💵 السندات والقيود والمصارفة</h3>
                <p style={{ color: 'var(--mut)', fontSize: 13.5 }}>
                  سندات قبض وصرف، قيود يومية، ومصارفة العملات مع احتساب فوارق الصرف.
                </p>
              </div>
              <div className="card" style={{ marginBottom: 0 }}>
                <h3 style={{ marginTop: 0, color: 'var(--gold2)' }}>📊 المخزون والتقارير</h3>
                <p style={{ color: 'var(--mut)', fontSize: 13.5 }}>
                  متوسط التكلفة المرجح، حركة المخزون، ميزان المراجعة، قائمة الدخل، والمركز المالي.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {ownerModalOpen && (
        <OwnerLicenseManagerModal
          currentDeviceId={deviceId}
          currentMacId={macId}
          onClose={() => setOwnerModalOpen(false)}
        />
      )}

      <footer className="bottom-credit">
        المهندس والمبرمج المحاسبي / محمد عبدالله عبدالله علي قويره
      </footer>
    </div>
  );
}
