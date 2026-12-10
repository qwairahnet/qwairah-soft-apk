import React, { Component, useEffect, useState, type ReactNode } from 'react';
import {
  checkAnnualLicense,
  getOrCreateDeviceId,
  getOrCreateMacId,
  type AnnualLicenseResult,
} from './services/licenseService';
import { OwnerLicenseManagerModal } from './components/OwnerLicenseManagerModal';

const STATUS_URL =
  'https://qwairahnet.github.io/qwairah-soft-license/status.json';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMsg: string;
}

class AppErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const msg =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
        ? error
        : 'حدث خطأ غير متوقع في الواجهة';
    return { hasError: true, errorMsg: msg };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div dir="rtl" className="container" style={{ paddingTop: 48 }}>
          <div className="card" style={{ textAlign: 'center' }}>
            <h2 className="goldt">تنبيه استقرار النظام</h2>
            <p style={{ lineHeight: 1.8, color: 'var(--mut)' }}>
              تم منع تعليق التطبيق إثر خطأ: <strong>{this.state.errorMsg}</strong>
            </p>
            <button
              className="btn gold big"
              onClick={() => this.setState({ hasError: false, errorMsg: '' })}
            >
              🔄 استعادة الواجهة الآن
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function playSafeTone(freq = 660, durationMs = 140) {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      try {
        osc.stop();
        ctx.close();
      } catch {
        // تجاهل آمن
      }
    }, durationMs);
  } catch {
    // عدم تعطيل الواجهة إذا منع الجهاز الصوت
  }
}

export async function sendToClientWithText(params: {
  text: string;
  file?: File | null;
  title?: string;
}) {
  const title = params.title || 'قـويــره سوفت';
  const text = (params.text || '').trim();
  const file = params.file || null;

  try {
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
    };

    if (file && nav.share && (!nav.canShare || nav.canShare({ files: [file], title, text }))) {
      await nav.share({
        title,
        text,
        files: [file],
      });
      return 'shared-file';
    }

    if (nav.share && text) {
      await nav.share({
        title,
        text,
      });
      return 'shared-text';
    }

    if (file) {
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }

    if (text && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    }

    return 'fallback-done';
  } catch {
    return 'cancelled-or-fallback';
  }
}

export function App() {
  const [checking, setChecking] = useState(true);
  const [deviceId, setDeviceId] = useState('');
  const [macId, setMacId] = useState('');
  const [license, setLicense] = useState<AnnualLicenseResult | null>(null);
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // أدوات المعاينة والإرسال للعميل (صور / PDF / صوت / نص)
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [previewPdfName, setPreviewPdfName] = useState<string>('document.pdf');
  const [clientMessage, setClientMessage] = useState<string>('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [sendStatus, setSendStatus] = useState<string>('');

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
    } catch {
      const fallbackCheck = await checkAnnualLicense({
        statusUrl: '',
        deviceId: '',
        macAddress: '',
      }).catch(() => null);

      if (fallbackCheck) {
        setLicense({
          ...fallbackCheck,
          allowed: false,
          message: 'تعذر التحقق من الاشتراك حالياً، يمكنك إعادة المحاولة.',
        });
      } else {
        setLicense(null);
      }
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    runLicenseCheck();
    const onRejection = (event: PromiseRejectionEvent) => {
      event.preventDefault();
    };
    window.addEventListener('unhandledrejection', onRejection);
    return () => window.removeEventListener('unhandledrejection', onRejection);
  }, []);

  const copyDeviceId = async () => {
    if (!deviceId) return;
    try {
      await navigator.clipboard.writeText(deviceId);
      setCopiedId(true);
      playSafeTone(740, 120);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      setCopiedId(false);
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachedFile(file);
    const objectUrl = URL.createObjectURL(file);

    if (file.type.startsWith('image/')) {
      setPreviewImageUrl(objectUrl);
      setPreviewPdfUrl(null);
    } else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      setPreviewPdfUrl(objectUrl);
      setPreviewPdfName(file.name);
      setPreviewImageUrl(null);
    }
    playSafeTone(600, 110);
  };

  const handleSendClient = async () => {
    playSafeTone(800, 140);
    const result = await sendToClientWithText({
      text: clientMessage || 'مرحباً بك من قـويــره سوفت',
      file: attachedFile,
      title: 'قـويــره سوفت',
    });
    if (result === 'shared-file' || result === 'shared-text') {
      setSendStatus('✔ تم فتح نافذة المشاركة وإرسال النص مع المرفق للعميل.');
    } else {
      setSendStatus('✔ تم تجهيز المحتوى ونسخ النص / حفظ الملف للمشاركة مع العميل.');
    }
  };

  if (checking) {
    return (
      <AppErrorBoundary>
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
      </AppErrorBoundary>
    );
  }

  return (
    <AppErrorBoundary>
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
            <button
              className="btn sm"
              onClick={() => {
                playSafeTone(660, 140);
                setPreviewImageUrl('QWAIRAH_SOFT.png');
              }}
            >
              🖼️ عرض الشعار
            </button>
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

              <div className="card" style={{ marginTop: 16 }}>
                <h3 style={{ marginTop: 0, color: 'var(--gold2)' }}>
                  📎 معاينة الصور وملفات PDF والصوت وإرسالها للعميل مع النص
                </h3>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                  <label className="btn gold sm" style={{ cursor: 'pointer' }}>
                    📁 اختيار صورة أو PDF
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      style={{ display: 'none' }}
                      onChange={handleFilePick}
                    />
                  </label>
                  <button
                    className="btn sm"
                    onClick={() => playSafeTone(880, 180)}
                  >
                    🔊 اختبار الصوت
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={clientMessage}
                  onChange={(e) => setClientMessage(e.target.value)}
                  placeholder="اكتب نص الرسالة أو تفاصيل الفاتورة للعميل هنا..."
                  style={{ width: '100%', padding: 10, borderRadius: 8, marginBottom: 10 }}
                />

                <button className="btn orange big" onClick={handleSendClient}>
                  📤 إرسال للعميل (الكتابة + الصورة أو PDF)
                </button>

                {sendStatus && (
                  <p className="note" style={{ marginTop: 10 }}>
                    {sendStatus}
                  </p>
                )}

                {previewImageUrl && (
                  <div style={{ marginTop: 14, textAlign: 'center' }}>
                    <img
                      src={previewImageUrl}
                      alt="معاينة الصورة"
                      style={{ maxWidth: '100%', maxHeight: 320, borderRadius: 10, objectFit: 'contain' }}
                    />
                  </div>
                )}

                {previewPdfUrl && (
                  <div style={{ marginTop: 14 }}>
                    <p style={{ marginBottom: 8 }}>📄 معاينة ملف PDF: <strong>{previewPdfName}</strong></p>
                    <iframe
                      src={previewPdfUrl}
                      title={previewPdfName}
                      style={{ width: '100%', height: 360, border: '1px solid #2d5a43', borderRadius: 8 }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        {previewImageUrl && (
          <div
            onClick={() => setPreviewImageUrl(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.85)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: 16,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="card"
              style={{ maxWidth: 420, width: '100%', textAlign: 'center' }}
            >
              <img
                src={previewImageUrl}
                alt="عرض الصورة"
                style={{ maxWidth: '100%', maxHeight: '65vh', objectFit: 'contain', borderRadius: 10 }}
              />
              <div style={{ marginTop: 12 }}>
                <button className="btn gold sm" onClick={() => setPreviewImageUrl(null)}>
                  ✖ إغلاق المعاينة
                </button>
              </div>
            </div>
          </div>
        )}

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
    </AppErrorBoundary>
  );
}
