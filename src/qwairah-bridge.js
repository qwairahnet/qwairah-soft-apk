(function (global) {
  const hasNativeBridge = () =>
    Boolean(global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.QwairahAndroid);

  const callNative = async (method, payload = {}) => {
    if (!hasNativeBridge()) {
      console.warn(`[QwairahBridge] Native plugin not available for "${method}". Payload:`, payload);
      return { ok: false, fallback: true, method, payload };
    }
    return await global.Capacitor.Plugins.QwairahAndroid[method](payload);
  };

  function normalizeBase64(input) {
    if (!input || typeof input !== 'string') return '';
    const commaIdx = input.indexOf(',');
    return commaIdx >= 0 ? input.slice(commaIdx + 1) : input;
  }

  const QwairahBridge = {
    // ===== النسخ الاحتياطي والاستعادة وإدارة النسخ =====
    async createBackup(data, fileName = `qwairah_backup_${Date.now()}.json`) {
      const content = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
      return await callNative('createBackup', { fileName, content });
    },

    async restoreBackup(fileName = '') {
      return await callNative('restoreBackup', { fileName });
    },

    async listBackups() {
      return await callNative('listBackups', {});
    },

    async deleteBackup(fileName) {
      return await callNative('deleteBackup', { fileName });
    },

    // ===== واتساب العادي والأعمال وتيليجرام والمشاركة =====
    async shareToMessenger(opts = {}) {
      const payload = {
        target: opts.target || 'auto',
        phone: (opts.phone || '').replace(/[^\d]/g, ''),
        text: opts.text || '',
        imageBase64: normalizeBase64(opts.imageBase64 || ''),
        imagePath: opts.imagePath || '',
        fileName: opts.fileName || 'qwairah_share.png'
      };
      return await callNative('shareToMessenger', payload);
    },

    shareToWhatsApp(opts = {}) {
      return this.shareToMessenger({ ...opts, target: 'whatsapp' });
    },

    shareToWhatsAppBusiness(opts = {}) {
      return this.shareToMessenger({ ...opts, target: 'whatsapp_business' });
    },

    shareToTelegram(opts = {}) {
      return this.shareToMessenger({ ...opts, target: 'telegram' });
    },

    async shareFile(opts = {}) {
      const payload = {
        target: opts.target || 'chooser',
        text: opts.text || '',
        fileBase64: normalizeBase64(opts.fileBase64 || opts.base64 || ''),
        filePath: opts.filePath || '',
        fileName: opts.fileName || 'qwairah_export.txt',
        mimeType: opts.mimeType || 'application/octet-stream'
      };
      return await callNative('shareFile', payload);
    },

    async checkInstalledMessengers() {
      return await callNative('checkInstalledMessengers', {});
    },

    async openPhoneOrUrl(urlOrPhone) {
      return await callNative('openPhoneOrUrl', { value: urlOrPhone || '' });
    },

    // ===== جهات الاتصال =====
    async pickContact() {
      return await callNative('pickContact', {});
    },

    async getContacts(limit = 200, query = '') {
      return await callNative('getContacts', { limit, query });
    },

    // ===== الصوت والفيديو التعليمي =====
    async playTutorialMedia(opts = {}) {
      const payload = {
        source: opts.source || 'QwairahSoft_turorail.mp4',
        mediaType: opts.mediaType || 'video',
        title: opts.title || 'شرح قويرة سوفت التعليمي',
        audioBase64: normalizeBase64(opts.audioBase64 || ''),
        mimeType: opts.mimeType || ''
      };
      return await callNative('playTutorialMedia', payload);
    },

    stopTutorialMedia() {
      return callNative('stopTutorialMedia', {});
    },

    // ===== أدوات النظام والجهاز في أندرويد =====
    async showToast(message, duration = 'short') {
      return await callNative('showToast', { message: String(message || ''), duration });
    },

    async copyToClipboard(text, label = 'QwairahSoft') {
      return await callNative('copyToClipboard', { text: String(text || ''), label });
    },

    async readFromClipboard() {
      return await callNative('readFromClipboard', {});
    },

    async vibrate(durationMs = 60) {
      return await callNative('vibrate', { durationMs: Number(durationMs) || 60 });
    },

    async getDeviceInfo() {
      return await callNative('getDeviceInfo', {});
    },

    async isOnline() {
      return await callNative('isOnline', {});
    }
  };

  global.QwairahBridge = QwairahBridge;
})(window);


async function openPdf(opts) {
  opts = opts || {};
  const native = (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.QwairahAndroidPlugin) || null;
  const payload = {
    filePath: opts.filePath || 'guide.pdf',
    fileName: opts.fileName || 'document.pdf',
    external: opts.external !== false
  };
  if (native && typeof native.openPdf === 'function') {
    return await native.openPdf(payload);
  }
  if (payload.external && payload.filePath) {
    window.open(payload.filePath, '_blank', 'noopener');
    return { ok: true, mode: 'browser', path: payload.filePath };
  }
  return { ok: true, mode: 'internal', path: payload.filePath };
}

async function openImage(opts) {
  opts = opts || {};
  const native = (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.QwairahAndroidPlugin) || null;
  const payload = {
    imagePath: opts.imagePath || 'QWAIRAH_SOFT.png',
    external: Boolean(opts.external)
  };
  if (native && typeof native.openImage === 'function') {
    return await native.openImage(payload);
  }
  return { ok: true, mode: payload.external ? 'external' : 'internal', path: payload.imagePath };
}

if (window.QwairahBridge && typeof window.QwairahBridge === 'object') {
  window.QwairahBridge.openPdf = openPdf;
  window.QwairahBridge.openImage = openImage;
}


async function speakText(text) {
  const native = (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.QwairahAndroidPlugin) || null;
  if (native && typeof native.speakText === 'function') {
    return await native.speakText({ text: String(text || '') });
  }
  if ('speechSynthesis' in window && text) {
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = 'ar';
    window.speechSynthesis.speak(u);
    return { ok: true, mode: 'web-tts', spoken: text };
  }
  return { ok: false, error: 'النطق غير مدعوم' };
}

async function startVoiceInput(lang) {
  lang = lang || 'ar-YE';
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return { ok: false, error: 'التعرف الصوتي غير مدعوم على هذا الجهاز' };
  return await new Promise((resolve) => {
    try {
      const rec = new SR();
      rec.lang = lang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = (ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
        resolve({ ok: true, transcript });
      };
      rec.onerror = (ev) => resolve({ ok: false, error: (ev && ev.error) || 'speech-error' });
      rec.start();
    } catch (e) {
      resolve({ ok: false, error: e.message });
    }
  });
}

async function openCameraNative(front) {
  const native = (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.QwairahAndroidPlugin) || null;
  if (native && typeof native.openCameraIntent === 'function') {
    return await native.openCameraIntent({ front: Boolean(front) });
  }
  return { ok: false, error: 'واجهة الكاميرا غير متاحة' };
}

async function getLocationNative() {
  const native = (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.QwairahAndroidPlugin) || null;
  if (native && typeof native.getCurrentLocation === 'function') {
    return await native.getCurrentLocation({});
  }
  if (navigator.geolocation) {
    return await new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({
          ok: true,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          mapsUrl: 'https://maps.google.com/?q=' + pos.coords.latitude + ',' + pos.coords.longitude
        }),
        (err) => resolve({ ok: false, error: err.message })
      );
    });
  }
  return { ok: false, error: 'الموقع غير مدعوم' };
}

async function directSendMessage(opts) {
  opts = opts || {};
  const native = (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.QwairahAndroidPlugin) || null;
  const payload = {
    target: opts.target || 'whatsapp',
    phone: opts.phone || '',
    text: opts.text || '',
    filePath: opts.filePath || '',
    mimeType: opts.mimeType || '*/*'
  };
  if (native && typeof native.directSendMessage === 'function') {
    return await native.directSendMessage(payload);
  }
  const cleanPhone = String(payload.phone || '').replace(/[^0-9]/g, '');
  if (payload.target === 'telegram') {
    window.open('https://t.me/share/url?text=' + encodeURIComponent(payload.text || ''), '_blank');
  } else {
    const base = cleanPhone ? ('https://wa.me/' + cleanPhone + '?text=') : ('https://api.whatsapp.com/send?text=');
    window.open(base + encodeURIComponent(payload.text || ''), '_blank');
  }
  return { ok: true, mode: 'web-fallback', target: payload.target };
}

if (window.QwairahBridge && typeof window.QwairahBridge === 'object') {
  window.QwairahBridge.speakText = speakText;
  window.QwairahBridge.startVoiceInput = startVoiceInput;
  window.QwairahBridge.openCameraNative = openCameraNative;
  window.QwairahBridge.getLocationNative = getLocationNative;
  window.QwairahBridge.directSendMessage = directSendMessage;
}
