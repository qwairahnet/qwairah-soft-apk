import { Preferences } from '@capacitor/preferences';

export type LicenseReason =
  | 'active'
  | 'global_disabled'
  | 'device_disabled'
  | 'expired'
  | 'clock_tampered'
  | 'offline_grace_exceeded'
  | 'device_not_found';

export interface AnnualLicenseResult {
  allowed: boolean;
  reason: LicenseReason;
  plan?: string;
  expiresAt?: string;
  daysRemaining?: number;
  message: string;
}

export interface DeviceLicenseEntry {
  client_name?: string;
  plan?: string;
  mac?: string;
  enabled: boolean;
  activated_at?: string;
  expires_at: string; // مثال: "2027-12-09T23:59:59Z"
  expired_message?: string;
  disabled_message?: string;
}

export interface RemoteStatusPayload {
  server_time?: string;
  updated_at?: string;
  global?: {
    enabled: boolean;
    message?: string;
  };
  devices?: Record<string, DeviceLicenseEntry>;
}

const STORAGE_KEYS = {
  LAST_SUCCESS_AT: 'qwairah_license_last_success_at',
  LAST_KNOWN_SERVER_TIME: 'qwairah_license_last_server_time',
  CACHED_PAYLOAD: 'qwairah_license_cached_payload',
  DEVICE_ID: 'qwairah_device_id',
  MAC_ID: 'qwairah_mac_id',
};

// مهلة السماح بالعمل أوفلاين بعد آخر تحقق ناجح (24 ساعة)
const OFFLINE_GRACE_MS = 24 * 60 * 60 * 1000;

// هامش تسامح بسيط لفروق التوقيت (5 دقائق)
const CLOCK_SKEW_TOLERANCE_MS = 5 * 60 * 1000;

// مفتاح المالك الداخلي لتوليد مدخلات JSON السريعة للعملاء وتجديدها سنوياً
export const OWNER_MASTER_KEY = 'QWAIRAH-OWNER-2026-MASTER';

function normalizeKey(value: string): string {
  return value.trim().toUpperCase();
}

function computeDaysRemaining(expiresAtIso: string, referenceTimeMs: number): number {
  const expMs = Date.parse(expiresAtIso);
  if (Number.isNaN(expMs)) return 0;
  return Math.max(0, Math.ceil((expMs - referenceTimeMs) / (1000 * 60 * 60 * 24)));
}

export async function getOrCreateDeviceId(prefix = 'QWR'): Promise<string> {
  const existing = await Preferences.get({ key: STORAGE_KEYS.DEVICE_ID });
  if (existing.value && existing.value.trim()) {
    return existing.value.trim().toUpperCase();
  }

  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().split('-')[0].toUpperCase()
      : Math.random().toString(36).substring(2, 10).toUpperCase();

  const generatedId = `${prefix}-${randomPart}`;
  await Preferences.set({ key: STORAGE_KEYS.DEVICE_ID, value: generatedId });
  return generatedId;
}

export async function getOrCreateMacId(): Promise<string> {
  const existing = await Preferences.get({ key: STORAGE_KEYS.MAC_ID });
  if (existing.value && existing.value.trim()) {
    return existing.value.trim().toUpperCase();
  }

  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const mac = [...bytes]
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(':');

  await Preferences.set({ key: STORAGE_KEYS.MAC_ID, value: mac });
  return mac;
}

/**
 * يضيف سنة كاملة (365 يوماً أو سنة ميلادية كاملة) من تاريخ محدد
 */
export function addOneYearIso(fromDate: Date = new Date()): string {
  const next = new Date(fromDate.getTime());
  next.setFullYear(next.getFullYear() + 1);
  return next.toISOString();
}

/**
 * دالة مساعدة لك كمالك التطبيق لإنشاء أو تجديد اشتراك عميل سنوياً في ملف status.json
 */
export function buildAnnualClientEntry(params: {
  clientName?: string;
  mac?: string;
  years?: number;
  startDate?: Date;
  enabled?: boolean;
}): DeviceLicenseEntry {
  const {
    clientName = 'عميل قـويــره سوفت',
    mac = '',
    years = 1,
    startDate = new Date(),
    enabled = true,
  } = params;

  const exp = new Date(startDate.getTime());
  exp.setFullYear(exp.getFullYear() + Math.max(1, Math.round(years)));

  return {
    client_name: clientName.trim() || 'عميل قـويــره سوفت',
    plan: years > 1 ? `multi_${years}y` : 'annual',
    mac: mac.trim().toUpperCase() || undefined,
    enabled,
    activated_at: startDate.toISOString(),
    expires_at: exp.toISOString(),
    expired_message:
      'انتهى اشتراكك السنوي في قـويــره سوفت. يرجى التواصل مع الإدارة لتجديد الاشتراك.',
    disabled_message:
      'تم إيقاف اشتراك هذا الجهاز مؤقتاً من قِبل الإدارة.',
  };
}

export async function checkAnnualLicense(params: {
  statusUrl: string;
  deviceId: string;
  macAddress?: string;
  timeoutMs?: number;
}): Promise<AnnualLicenseResult> {
  const { statusUrl, deviceId, macAddress, timeoutMs = 8000 } = params;
  const nowDeviceMs = Date.now();

  let payload: RemoteStatusPayload | null = null;
  let fetchedOnline = false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const separator = statusUrl.includes('?') ? '&' : '?';
    const urlWithBust = `${statusUrl}${separator}t=${nowDeviceMs}`;

    const response = await fetch(urlWithBust, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });

    if (response.ok) {
      payload = (await response.json()) as RemoteStatusPayload;
      fetchedOnline = true;

      const serverTimeMs =
        payload.server_time && !Number.isNaN(Date.parse(payload.server_time))
          ? Date.parse(payload.server_time)
          : nowDeviceMs;

      await Promise.all([
        Preferences.set({ key: STORAGE_KEYS.LAST_SUCCESS_AT, value: String(nowDeviceMs) }),
        Preferences.set({
          key: STORAGE_KEYS.LAST_KNOWN_SERVER_TIME,
          value: String(serverTimeMs),
        }),
        Preferences.set({
          key: STORAGE_KEYS.CACHED_PAYLOAD,
          value: JSON.stringify(payload),
        }),
      ]);
    }
  } catch {
    fetchedOnline = false;
  } finally {
    clearTimeout(timer);
  }

  let effectiveNowMs = nowDeviceMs;

  if (!fetchedOnline) {
    const [cachedRaw, lastSuccessRaw, lastServerRaw] = await Promise.all([
      Preferences.get({ key: STORAGE_KEYS.CACHED_PAYLOAD }),
      Preferences.get({ key: STORAGE_KEYS.LAST_SUCCESS_AT }),
      Preferences.get({ key: STORAGE_KEYS.LAST_KNOWN_SERVER_TIME }),
    ]);

    const lastSuccessMs = lastSuccessRaw.value ? Number(lastSuccessRaw.value) : 0;
    const lastServerMs = lastServerRaw.value ? Number(lastServerRaw.value) : 0;

    if (lastServerMs > 0 && nowDeviceMs + CLOCK_SKEW_TOLERANCE_MS < lastServerMs) {
      return {
        allowed: false,
        reason: 'clock_tampered',
        message:
          'تم رصد اختلاف في تاريخ ووقت الجهاز. يرجى ضبط التاريخ تلقائياً والاتصال بالإنترنت للتحقق من الاشتراك.',
      };
    }

    if (
      !cachedRaw.value ||
      !lastSuccessMs ||
      nowDeviceMs - lastSuccessMs > OFFLINE_GRACE_MS
    ) {
      return {
        allowed: false,
        reason: 'offline_grace_exceeded',
        message:
          'انتهت فترة السماح للعمل دون إنترنت (24 ساعة). يرجى الاتصال بالإنترنت لتأكيد صلاحية الاشتراك السنوي.',
      };
    }

    payload = JSON.parse(cachedRaw.value) as RemoteStatusPayload;
    effectiveNowMs = nowDeviceMs;
  } else if (payload?.server_time && !Number.isNaN(Date.parse(payload.server_time))) {
    effectiveNowMs = Date.parse(payload.server_time);
  }

  if (!payload) {
    return {
      allowed: false,
      reason: 'offline_grace_exceeded',
      message: 'تعذّر التحقق من حالة الاشتراك حالياً.',
    };
  }

  if (payload.global && payload.global.enabled === false) {
    return {
      allowed: false,
      reason: 'global_disabled',
      message:
        payload.global.message?.trim() ||
        'تم إيقاف تشغيل النظام مؤقتاً من قِبل الإدارة.',
    };
  }

  const devices = payload.devices ?? {};
  const candidates = [deviceId, macAddress]
    .filter(Boolean)
    .map((v) => normalizeKey(v!));

  let matchedEntry: DeviceLicenseEntry | undefined;
  for (const [key, entry] of Object.entries(devices)) {
    const normalizedKey = normalizeKey(key);
    const normalizedEntryMac = entry.mac ? normalizeKey(entry.mac) : '';
    if (
      candidates.includes(normalizedKey) ||
      (normalizedEntryMac && candidates.includes(normalizedEntryMac))
    ) {
      matchedEntry = entry;
      break;
    }
  }

  if (!matchedEntry) {
    return {
      allowed: false,
      reason: 'device_not_found',
      message:
        'هذا الجهاز غير مفعّل في النظام أو لم يتم تسجيل اشتراكه بعد. أرسل معرف الجهاز (Device ID) للإدارة لتفعيل اشتراكك.',
    };
  }

  if (matchedEntry.enabled === false) {
    return {
      allowed: false,
      reason: 'device_disabled',
      expiresAt: matchedEntry.expires_at,
      message:
        matchedEntry.disabled_message?.trim() ||
        'تم إيقاف اشتراك هذا الجهاز من قِبل الإدارة.',
    };
  }

  const expiresMs = Date.parse(matchedEntry.expires_at);
  if (Number.isNaN(expiresMs) || effectiveNowMs > expiresMs) {
    return {
      allowed: false,
      reason: 'expired',
      plan: matchedEntry.plan ?? 'annual',
      expiresAt: matchedEntry.expires_at,
      daysRemaining: 0,
      message:
        matchedEntry.expired_message?.trim() ||
        'انتهى اشتراكك السنوي في قـويــره سوفت. يرجى التواصل مع الإدارة لتجديد الاشتراك.',
    };
  }

  return {
    allowed: true,
    reason: 'active',
    plan: matchedEntry.plan ?? 'annual',
    expiresAt: matchedEntry.expires_at,
    daysRemaining: computeDaysRemaining(matchedEntry.expires_at, effectiveNowMs),
    message: 'الاشتراك السنوي مفعّل وسارٍ.',
  };
}
