(function (global) {
  function getBridge() {
    return global.QwairahBridge || null;
  }

  function applyEmeraldGoldSideTheme() {
    if (document.getElementById('qwairah-emerald-gold-theme')) return;
    const style = document.createElement('style');
    style.id = 'qwairah-emerald-gold-theme';
    style.textContent = `
      .qwairah-side-frame {
        position: relative;
        background:
          linear-gradient(90deg,
            rgba(212, 175, 55, 0.35) 0%,
            rgba(10, 74, 46, 0.92) 8%,
            rgba(5, 20, 14, 0.97) 22%,
            rgba(5, 20, 14, 0.97) 78%,
            rgba(10, 74, 46, 0.92) 92%,
            rgba(255, 215, 0, 0.38) 100%
          ),
          url('QWAIRAH_SOFT.png') center / contain no-repeat,
          linear-gradient(135deg, #042216 0%, #0b4a2f 50%, #03170f 100%);
        border: 1.5px solid #d4af37;
        box-shadow: 0 0 28px rgba(212, 175, 55, 0.25), inset 0 0 35px rgba(0, 0, 0, 0.55);
      }
      .qwairah-hero-logo-box {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 14px;
        border-radius: 16px;
        background:
          radial-gradient(circle at left center, rgba(255, 215, 0, 0.28), transparent 45%),
          radial-gradient(circle at right center, rgba(212, 175, 55, 0.28), transparent 45%),
          linear-gradient(90deg, #063822 0%, #05140e 30%, #05140e 70%, #074229 100%);
        border: 1px solid rgba(255, 215, 0, 0.55);
      }
      .qwairah-hero-logo-box img {
        max-height: 210px;
        width: auto;
        max-width: 100%;
        object-fit: contain;
        filter: drop-shadow(0 0 12px rgba(255, 215, 0, 0.45));
      }
      .qwairah-fn-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: 8px;
        margin-top: 10px;
      }
      .qwairah-fn-btn {
        background: linear-gradient(145deg, #07281b, #04150e);
        color: #ffd700;
        border: 1px solid #d4af37;
        border-radius: 9px;
        padding: 9px 10px;
        font-family: "Tajawal", sans-serif;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        transition: transform 0.12s ease, box-shadow 0.12s ease;
      }
      .qwairah-fn-btn:active {
        transform: scale(0.97);
        box-shadow: 0 0 12px rgba(255, 215, 0, 0.4);
      }
      .qwairah-fn-btn.gold-accent {
        background: linear-gradient(135deg, #b88b1e, #ffd700, #d4af37);
        color: #05140e;
        font-weight: 800;
      }
      .qwairah-output-box {
        margin-top: 10px;
        padding: 10px;
        border-radius: 9px;
        background: rgba(2, 12, 8, 0.92);
        border: 1px solid rgba(212, 175, 55, 0.45);
        color: #e8fff4;
        font-family: "Tajawal", monospace;
        font-size: 12.5px;
        max-height: 180px;
        overflow-y: auto;
        white-space: pre-wrap;
        word-break: break-word;
      }
    `;
    document.head.appendChild(style);

    const isGenerator = /actvation_panel|activation_generator/i.test(location.pathname + location.href);
    const bgImg = isGenerator ? 'Generator_Qwairah_soft.png' : 'QWAIRAH_SOFT.png';
    if (!isGenerator) {
      document.body.classList.add('qwairah-side-frame');
    }

    const toolbar = document.getElementById('qwairah-native-toolbar');
    if (toolbar && !document.getElementById('qwairah-logo-preview-banner')) {
      const banner = document.createElement('div');
      banner.id = 'qwairah-logo-preview-banner';
      banner.className = 'qwairah-hero-logo-box';
      banner.style.marginBottom = '10px';
      banner.innerHTML = `<img src="${bgImg}" alt="Qwairah Soft Logo" onerror="this.src='QWAIRAH_SOFT.png'" />`;
      toolbar.prepend(banner);
    }
  }

  function setOutput(text) {
    const out = document.getElementById('qwairah-android-output');
    if (out) {
      out.textContent = typeof text === 'string' ? text : JSON.stringify(text, null, 2);
    }
  }

  async function notifyUser(message) {
    setOutput(message);
    const bridge = getBridge();
    if (bridge && typeof bridge.showToast === 'function') {
      try { await bridge.showToast(message, 'short'); } catch (_) {}
    }
  }

  function collectBackupData() {
    if (typeof global.getQwairahBackupPayload === 'function') {
      return global.getQwairahBackupPayload();
    }
    const dump = { app: 'Qwairah Soft', exportedAt: new Date().toISOString(), localStorage: {} };
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) dump.localStorage[k] = localStorage.getItem(k);
      }
    } catch (_) {}
    return dump;
  }

  function applyRestoredData(content) {
    if (typeof global.applyQwairahRestoredBackup === 'function') {
      return global.applyQwairahRestoredBackup(content);
    }
    try {
      const parsed = typeof content === 'string' ? JSON.parse(content) : content;
      if (parsed && parsed.localStorage && typeof parsed.localStorage === 'object') {
        Object.keys(parsed.localStorage).forEach((k) => localStorage.setItem(k, parsed.localStorage[k]));
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function readSharePayload(el) {
    const textInput = document.getElementById('qwairah-share-text') || (el && el.getAttribute('data-text-from') && document.querySelector(el.getAttribute('data-text-from')));
    const phoneInput = document.getElementById('qwairah-share-phone') || (el && el.getAttribute('data-phone-from') && document.querySelector(el.getAttribute('data-phone-from')));
    const text = (textInput && (textInput.value || textInput.textContent)) || (el && el.getAttribute('data-share-text')) || 'رسالة من قويرة سوفت (Qwairah Soft)';
    const phone = (phoneInput && (phoneInput.value || phoneInput.textContent)) || (el && el.getAttribute('data-phone')) || '';
    const imagePath = (el && el.getAttribute('data-image-path')) || 'QWAIRAH_SOFT.png';
    return { text, phone, imagePath };
  }

  const actions = {
    async 'backup-create'(el) {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const fileName = (el && el.getAttribute('data-file-name')) || `qwairah_backup_${Date.now()}.json`;
      const res = await bridge.createBackup(collectBackupData(), fileName);
      setOutput(res);
      if (res && res.ok) await notifyUser(`تم حفظ النسخة الاحتياطية: ${res.fileName}\nالمسار: ${res.path}`);
      return res;
    },

    async 'backup-restore'(el) {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const fileName = (el && el.getAttribute('data-file-name')) || '';
      const res = await bridge.restoreBackup(fileName);
      setOutput(res);
      if (res && res.ok && res.content) {
        applyRestoredData(res.content);
        await notifyUser(`تمت استعادة النسخة الاحتياطية: ${res.fileName}`);
      }
      return res;
    },

    async 'backup-list'() {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const res = await bridge.listBackups();
      setOutput(res);
      return res;
    },

    async 'share-whatsapp'(el) {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const { text, phone, imagePath } = readSharePayload(el);
      const res = await bridge.shareToWhatsApp({ target: 'whatsapp', phone, text, imagePath, fileName: 'QWAIRAH_SOFT.png' });
      setOutput(res);
      return res;
    },

    async 'share-wa-business'(el) {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const { text, phone, imagePath } = readSharePayload(el);
      const res = await bridge.shareToWhatsAppBusiness({ target: 'whatsapp_business', phone, text, imagePath, fileName: 'QWAIRAH_SOFT.png' });
      setOutput(res);
      return res;
    },

    async 'share-telegram'(el) {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const { text, phone, imagePath } = readSharePayload(el);
      const res = await bridge.shareToTelegram({ target: 'telegram', phone, text, imagePath, fileName: 'Generator_Qwairah_soft.png' });
      setOutput(res);
      return res;
    },

    async 'check-messengers'() {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const res = await bridge.checkInstalledMessengers();
      setOutput(res);
      return res;
    },

    async 'pick-contact'() {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const res = await bridge.pickContact();
      setOutput(res);
      if (res && res.ok) {
        const phoneInput = document.getElementById('qwairah-share-phone');
        if (phoneInput && res.phone) phoneInput.value = res.phone;
        document.dispatchEvent(new CustomEvent('qwairah:contact-picked', { detail: res }));
      }
      return res;
    },

    async 'list-contacts'() {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const res = await bridge.getContacts(100, '');
      setOutput(res);
      return res;
    },

    async 'play-tutorial'(el) {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const source = (el && el.getAttribute('data-media-source')) || 'QwairahSoft_turorail.mp4';
      const res = await bridge.playTutorialMedia({
        source,
        mediaType: 'video',
        title: 'الفيديو التعليمي لقويرة سوفت'
      });
      setOutput(res);
      return res;
    },

    async 'play-audio'(el) {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const source = (el && el.getAttribute('data-media-source')) || 'QwairahSoft_turorail.mp4';
      const res = await bridge.playTutorialMedia({
        source,
        mediaType: 'audio',
        title: 'تشغيل الصوت التعليمي'
      });
      setOutput(res);
      return res;
    },

    async 'stop-media'() {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح في المتصفح');
      const res = await bridge.stopTutorialMedia();
      setOutput(res);
      return res;
    },

    async 'copy-text'() {
      const bridge = getBridge();
      const { text } = readSharePayload(null);
      if (bridge) {
        const res = await bridge.copyToClipboard(text, 'QwairahSoft');
        setOutput(res);
        await notifyUser('تم نسخ النص إلى الحافظة');
        return res;
      }
      return notifyUser('جسر الأندرويد غير متاح');
    },

    async 'paste-text'() {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح');
      const res = await bridge.readFromClipboard();
      const input = document.getElementById('qwairah-share-text');
      if (input && res && res.text) input.value = res.text;
      setOutput(res);
      return res;
    },

    async 'vibrate-test'() {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح');
      const res = await bridge.vibrate(80);
      setOutput(res);
      return res;
    },

    async 'device-info'() {
      const bridge = getBridge();
      if (!bridge) return notifyUser('جسر الأندرويد غير متاح');
      const info = await bridge.getDeviceInfo();
      const net = await bridge.isOnline();
      const merged = { device: info, network: net };
      setOutput(merged);
      return merged;
    }
  };

  function bindUiButtons() {
    applyEmeraldGoldSideTheme();
    document.addEventListener('click', async (event) => {
      const btn = event.target.closest('[data-qw-action]');
      if (!btn) return;
      const act = btn.getAttribute('data-qw-action');
      if (actions[act]) {
        try {
          await actions[act](btn);
        } catch (err) {
          setOutput({ ok: false, error: err && err.message ? err.message : String(err) });
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindUiButtons);
  } else {
    bindUiButtons();
  }

  global.QwairahUIActions = Object.assign({}, actions, {
    handleBackupCreate: actions['backup-create'],
    handleBackupRestore: actions['backup-restore'],
    handleMessengerShare: (el, target) => actions[target === 'telegram' ? 'share-telegram' : target === 'whatsapp_business' ? 'share-wa-business' : 'share-whatsapp'](el),
    handlePickContact: actions['pick-contact'],
    handlePlayTutorial: actions['play-tutorial']
  });
})(window);


function ensureMediaModal() {
  let modal = document.getElementById('qwairah-media-viewer-modal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'qwairah-media-viewer-modal';
  modal.dir = 'rtl';
  modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:99999;background:rgba(2,12,8,0.95);flex-direction:column;padding:12px;gap:10px;font-family:"Tajawal",sans-serif;';
  modal.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#06281a;border:1px solid #d4af37;border-radius:10px;padding:8px 12px;"><span id="qwairah-viewer-title" style="color:#ffd700;font-weight:800;font-size:14px;">معاينة الملف</span><div style="display:flex;gap:8px;"><button type="button" id="qwairah-viewer-external-btn" class="qwairah-fn-btn" style="padding:6px 10px;font-size:12px;">فتح في تطبيق آخر</button><button type="button" id="qwairah-viewer-close-btn" class="qwairah-fn-btn gold-accent" style="padding:6px 12px;font-size:12px;">رجوع / إغلاق</button></div></div><div id="qwairah-viewer-body" style="flex:1;display:flex;align-items:center;justify-content:center;overflow:auto;border:1px solid rgba(212,175,55,0.4);border-radius:12px;background:#03120c;padding:8px;"></div>';
  document.body.appendChild(modal);
  document.getElementById('qwairah-viewer-close-btn').addEventListener('click', closeMediaModal);
  modal.addEventListener('click', function(e){ if (e.target === modal) closeMediaModal(); });
  return modal;
}

function closeMediaModal() {
  const modal = document.getElementById('qwairah-media-viewer-modal');
  if (modal && modal.style.display !== 'none') {
    modal.style.display = 'none';
    const body = document.getElementById('qwairah-viewer-body');
    if (body) body.innerHTML = '';
    return true;
  }
  return false;
}

async function openPdfSmart(src, external) {
  const bridge = getBridge();
  if (external && bridge && typeof bridge.openPdf === 'function') {
    const res = await bridge.openPdf({ filePath: src, external: true });
    setOutput(res);
    return res;
  }
  const modal = ensureMediaModal();
  document.getElementById('qwairah-viewer-title').textContent = 'عرض ملف PDF داخل التطبيق';
  document.getElementById('qwairah-viewer-body').innerHTML = '<iframe src="' + src + '" style="width:100%;height:100%;min-height:72vh;border:none;background:#fff;border-radius:8px;"></iframe>';
  document.getElementById('qwairah-viewer-external-btn').onclick = function(){ openPdfSmart(src, true); };
  modal.style.display = 'flex';
  setOutput({ ok: true, mode: 'internal-pdf', file: src });
}

async function openImageSmart(src, external) {
  const bridge = getBridge();
  if (external && bridge && typeof bridge.openImage === 'function') {
    const res = await bridge.openImage({ imagePath: src, external: true });
    setOutput(res);
    return res;
  }
  const modal = ensureMediaModal();
  document.getElementById('qwairah-viewer-title').textContent = 'معاينة الصورة (PNG / JPG)';
  document.getElementById('qwairah-viewer-body').innerHTML = '<img src="' + src + '" alt="Preview" style="max-width:100%;max-height:80vh;object-fit:contain;border-radius:10px;border:1.5px solid #ffd700;" />';
  document.getElementById('qwairah-viewer-external-btn').onclick = function(){ openImageSmart(src, true); };
  modal.style.display = 'flex';
  setOutput({ ok: true, mode: 'internal-image', image: src });
}

Object.assign(actions, {
  'open-pdf-internal': function(el){ return openPdfSmart((el && el.getAttribute('data-pdf-path')) || 'guide.pdf', false); },
  'open-pdf-external': function(el){ return openPdfSmart((el && el.getAttribute('data-pdf-path')) || 'guide.pdf', true); },
  'open-img-internal': function(el){ return openImageSmart((el && el.getAttribute('data-image-path')) || 'QWAIRAH_SOFT.png', false); },
  'open-img-external': function(el){ return openImageSmart((el && el.getAttribute('data-image-path')) || 'QWAIRAH_SOFT.png', true); },
  'smart-back': function(){
    if (closeMediaModal()) return { ok: true, back: 'closed-viewer' };
    if (window.history && window.history.length > 1) { window.history.back(); return { ok: true, back: 'history' }; }
    return { ok: true, back: 'root' };
  }
});

document.addEventListener('qwairah:smart-back', function(e){
  if (closeMediaModal()) { e.preventDefault(); }
});
document.addEventListener('backbutton', function(e){
  if (closeMediaModal()) { e.preventDefault(); return; }
  if (window.history && window.history.length > 1) { e.preventDefault(); window.history.back(); }
}, false);
window.addEventListener('popstate', function(){ closeMediaModal(); });


function ensureAudioVideoBox() {
  let box = document.getElementById('qwairah-media-player-box');
  if (box) return box;
  box = document.createElement('div');
  box.id = 'qwairah-media-player-box';
  box.dir = 'rtl';
  box.style.cssText = 'margin:10px 0;padding:10px;border-radius:12px;border:1px solid #d4af37;background:#041a11;color:#ffd700;font-family:"Tajawal",sans-serif;';
  box.innerHTML = '<div style="font-weight:800;margin-bottom:6px;">مشغّل الصوت والفيديو التعليمي (QwairahSoft_turorail.mp4)</div>' +
    '<audio id="qwairah-audio-player" controls preload="metadata" style="width:100%;margin-bottom:8px;"></audio>' +
    '<video id="qwairah-video-player" controls playsinline preload="metadata" style="width:100%;max-height:240px;border-radius:8px;background:#000;display:none;"></video>';
  const out = document.getElementById('qwairah-android-output');
  if (out && out.parentNode) out.parentNode.insertBefore(box, out);
  else document.body.appendChild(box);
  return box;
}

actions['play-audio'] = async function(el) {
  const src = (el && el.getAttribute('data-media-source')) || 'QwairahSoft_turorail.mp4';
  ensureAudioVideoBox();
  const audio = document.getElementById('qwairah-audio-player');
  const video = document.getElementById('qwairah-video-player');
  if (video) { video.pause(); video.style.display = 'none'; }
  if (audio) {
    audio.src = src;
    audio.muted = false;
    audio.volume = 1.0;
    try { await audio.play(); } catch (e) { setOutput('تعذر التشغيل التلقائي للصوت، اضغط زر التشغيل في المشغّل: ' + e.message); }
  }
  const bridge = getBridge();
  if (bridge && typeof bridge.playTutorialMedia === 'function') {
    try { await bridge.playTutorialMedia({ source: src, mediaType: 'audio' }); } catch (_) {}
  }
  setOutput({ ok: true, action: 'play-audio', source: src });
};

actions['play-tutorial'] = async function(el) {
  const src = (el && el.getAttribute('data-media-source')) || 'QwairahSoft_turorail.mp4';
  ensureAudioVideoBox();
  const audio = document.getElementById('qwairah-audio-player');
  const video = document.getElementById('qwairah-video-player');
  if (audio) { audio.pause(); }
  if (video) {
    video.style.display = 'block';
    video.src = src;
    video.muted = false;
    video.volume = 1.0;
    try { await video.play(); } catch (e) { setOutput('اضغط زر التشغيل داخل الفيديو: ' + e.message); }
  }
  const bridge = getBridge();
  if (bridge && typeof bridge.playTutorialMedia === 'function') {
    try { await bridge.playTutorialMedia({ source: src, mediaType: 'video' }); } catch (_) {}
  }
  setOutput({ ok: true, action: 'play-tutorial', source: src });
};

actions['stop-media'] = async function() {
  const audio = document.getElementById('qwairah-audio-player');
  const video = document.getElementById('qwairah-video-player');
  if (audio) { audio.pause(); audio.currentTime = 0; }
  if (video) { video.pause(); video.currentTime = 0; }
  const bridge = getBridge();
  if (bridge && typeof bridge.stopTutorialMedia === 'function') {
    try { await bridge.stopTutorialMedia(); } catch (_) {}
  }
  setOutput({ ok: true, action: 'stop-media' });
};


function getActiveAccountPhone() {
  const inp = document.querySelector('input[data-qw-phone], input[name*="phone"], input[id*="phone"], input[placeholder*="جوال"], input[placeholder*="واتساب"]');
  if (inp && inp.value) return inp.value.replace(/[^0-9]/g, '');
  return (window.QW_ACCOUNT_PHONE || '').replace(/[^0-9]/g, '');
}

function getDispatchPayload(el) {
  const phone = (el && el.getAttribute('data-phone')) || getActiveAccountPhone() || '';
  const text = (el && el.getAttribute('data-text')) || 'إشعار من قويرة سوفت — Qwairah Soft';
  const filePath = (el && el.getAttribute('data-file-path')) || '';
  const mimeType = (el && el.getAttribute('data-mime-type')) || '*/*';
  return { phone, text, filePath, mimeType };
}

Object.assign(actions, {
  'open-camera-back': async function() {
    const bridge = getBridge();
    const res = bridge && bridge.openCameraNative ? await bridge.openCameraNative(false) : { ok: false, error: 'no-bridge' };
    setOutput(res);
    return res;
  },
  'open-camera-front': async function() {
    const bridge = getBridge();
    const res = bridge && bridge.openCameraNative ? await bridge.openCameraNative(true) : { ok: false, error: 'no-bridge' };
    setOutput(res);
    return res;
  },
  'voice-listen': async function(el) {
    const bridge = getBridge();
    const res = bridge && bridge.startVoiceInput ? await bridge.startVoiceInput('ar-YE') : { ok: false };
    if (res && res.ok && res.transcript) {
      const targetSel = el && el.getAttribute('data-target-input');
      const targetEl = targetSel ? document.querySelector(targetSel) : document.activeElement;
      if (targetEl && ('value' in targetEl)) {
        targetEl.value = res.transcript;
        targetEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (bridge && bridge.speakText) {
        try { await bridge.speakText('تم سماع: ' + res.transcript); } catch (_) {}
      }
    }
    setOutput(res);
    return res;
  },
  'voice-speak': async function(el) {
    const bridge = getBridge();
    const txt = (el && el.getAttribute('data-speak-text')) || 'مرحباً بك في نظام قويرة سوفت المحاسبي';
    const res = bridge && bridge.speakText ? await bridge.speakText(txt) : { ok: false };
    setOutput(res);
    return res;
  },
  'get-location': async function() {
    const bridge = getBridge();
    const res = bridge && bridge.getLocationNative ? await bridge.getLocationNative() : { ok: false };
    setOutput(res);
    return res;
  },
  'direct-send-wa': async function(el) {
    const bridge = getBridge();
    const p = getDispatchPayload(el);
    const res = bridge && bridge.directSendMessage ? await bridge.directSendMessage({ target: 'whatsapp', ...p }) : { ok: false };
    setOutput(res);
    return res;
  },
  'direct-send-wab': async function(el) {
    const bridge = getBridge();
    const p = getDispatchPayload(el);
    const res = bridge && bridge.directSendMessage ? await bridge.directSendMessage({ target: 'whatsapp_business', ...p }) : { ok: false };
    setOutput(res);
    return res;
  },
  'direct-send-tg': async function(el) {
    const bridge = getBridge();
    const p = getDispatchPayload(el);
    const res = bridge && bridge.directSendMessage ? await bridge.directSendMessage({ target: 'telegram', ...p }) : { ok: false };
    setOutput(res);
    return res;
  }
});
