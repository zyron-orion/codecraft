import { t } from '../i18n';
import type { QrForm, QrTypeId, SocialNetwork } from '../types';

export interface PayloadResult {
  data: string;
  errors: Partial<Record<keyof QrForm, string>>;
  ok: boolean;
}

export const QR_TYPES: { id: QrTypeId; labelKey: string; sample: string }[] = [
  { id: 'url', labelKey: 'qrUrl', sample: 'https://github.com/codecraft' },
  { id: 'text', labelKey: 'qrText', sample: 'CODECRAFT' },
  { id: 'wifi', labelKey: 'qrWifi', sample: 'WIFI:T:WPA;S:Home;P:password;;' },
  { id: 'phone', labelKey: 'qrPhone', sample: 'tel:+982112345678' },
  { id: 'sms', labelKey: 'qrSms', sample: 'SMSTO:+982112345678:Hello' },
  { id: 'email', labelKey: 'qrEmail', sample: 'mailto:hello@codecraft.studio' },
  { id: 'vcard', labelKey: 'qrVcard', sample: 'BEGIN:VCARD...' },
  { id: 'geo', labelKey: 'qrGeo', sample: 'geo:35.6892,51.3890' },
  { id: 'event', labelKey: 'qrEvent', sample: 'BEGIN:VEVENT...' },
  { id: 'social', labelKey: 'qrSocial', sample: 'https://instagram.com/codecraft' },
  { id: 'telegram', labelKey: 'qrTelegram', sample: 'https://t.me/codecraft' },
];

export const SOCIAL_NETWORKS: { id: SocialNetwork; name: string; base: string; prefix: string }[] = [
  { id: 'instagram', name: 'Instagram', base: 'https://instagram.com/', prefix: '@' },
  { id: 'x', name: 'X (Twitter)', base: 'https://x.com/', prefix: '@' },
  { id: 'linkedin', name: 'LinkedIn', base: 'https://linkedin.com/in/', prefix: '' },
  { id: 'facebook', name: 'Facebook', base: 'https://facebook.com/', prefix: '' },
  { id: 'youtube', name: 'YouTube', base: 'https://youtube.com/@', prefix: '' },
  { id: 'github', name: 'GitHub', base: 'https://github.com/', prefix: '' },
  { id: 'tiktok', name: 'TikTok', base: 'https://tiktok.com/@', prefix: '' },
  { id: 'whatsapp', name: 'WhatsApp', base: 'https://wa.me/', prefix: '' },
];

export function emptyForm(): QrForm {
  return {
    type: 'url',
    url: 'https://github.com/codecraft',
    text: '',
    wifiSsid: '',
    wifiPassword: '',
    wifiEnc: 'WPA',
    wifiHidden: false,
    phone: '',
    smsPhone: '',
    smsMessage: '',
    emailTo: '',
    emailSubject: '',
    emailBody: '',
    vcFirst: '',
    vcLast: '',
    vcOrg: '',
    vcTitle: '',
    vcPhone: '',
    vcEmail: '',
    vcSite: '',
    vcAddress: '',
    vcNote: '',
    geoLat: '35.6892',
    geoLng: '51.3890',
    geoLabel: '',
    evTitle: '',
    evStart: '',
    evEnd: '',
    evLocation: '',
    evDesc: '',
    social: 'instagram',
    socialHandle: '',
    tgUser: '',
  };
}

const escWifi = (v: string) => v.replace(/([\\;,":])/g, '\\$1');
const escVcard = (v: string) => v.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
const escQ = (v: string) => encodeURIComponent(v);

export function normalizeUrl(raw: string): string {
  const v = raw.trim();
  if (!v) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return v;
  return 'https://' + v.replace(/^\/+/, '');
}

export function isValidUrl(raw: string): boolean {
  const v = normalizeUrl(raw);
  try {
    const u = new URL(v);
    if (!u.hostname || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)) return false;
    return ['http:', 'https:', 'ftp:', 'tel:', 'mailto:'].includes(u.protocol);
  } catch {
    return false;
  }
}

export function isValidEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim());
}

export function isValidPhone(v: string): boolean {
  return /^\+?[0-9\s()-]{5,20}$/.test(v.trim()) && (v.match(/\d/g) || []).length >= 5;
}

function dateToIcs(value: string): string {
  // value is "YYYY-MM-DDTHH:mm" (datetime-local) or "YYYY-MM-DD"
  if (!value) return '';
  const clean = value.replace(/[-:]/g, '');
  return clean.includes('T') ? `${clean}00`.slice(0, 15) : clean;
}

/** Build the canonical payload string for the selected QR content type. */
export function buildQrPayload(form: QrForm): PayloadResult {
  const errors: Partial<Record<keyof QrForm, string>> = {};
  let data = '';

  switch (form.type) {
    case 'url': {
      if (!form.url.trim()) errors.url = t('errRequired');
      else if (!isValidUrl(form.url)) errors.url = t('errUrl');
      data = normalizeUrl(form.url);
      break;
    }
    case 'text': {
      if (form.text.trim().length === 0) errors.text = t('errRequired');
      data = form.text;
      break;
    }
    case 'wifi': {
      if (!form.wifiSsid.trim()) errors.wifiSsid = t('errRequired');
      if (form.wifiEnc !== 'nopass' && !form.wifiPassword) errors.wifiPassword = t('errRequired');
      const t1 = form.wifiEnc;
      const hidden = form.wifiHidden ? ';H:true' : '';
      data = `WIFI:T:${t1};S:${escWifi(form.wifiSsid)};${form.wifiEnc === 'nopass' ? '' : `P:${escWifi(form.wifiPassword)};`}${hidden};`;
      break;
    }
    case 'phone': {
      if (!isValidPhone(form.phone)) errors.phone = t('errPhone');
      data = `tel:${form.phone.replace(/[^\d+]/g, '')}`;
      break;
    }
    case 'sms': {
      if (!isValidPhone(form.smsPhone)) errors.smsPhone = t('errPhone');
      data = `SMSTO:${form.smsPhone.replace(/[^\d+]/g, '')}:${form.smsMessage || ''}`;
      break;
    }
    case 'email': {
      if (!isValidEmail(form.emailTo)) errors.emailTo = t('errEmail');
      const q: string[] = [];
      if (form.emailSubject) q.push(`subject=${escQ(form.emailSubject)}`);
      if (form.emailBody) q.push(`body=${escQ(form.emailBody)}`);
      data = `mailto:${form.emailTo.trim()}${q.length ? '?' + q.join('&') : ''}`;
      break;
    }
    case 'vcard': {
      if (!form.vcFirst.trim() && !form.vcLast.trim()) errors.vcFirst = t('errRequired');
      if (form.vcEmail && !isValidEmail(form.vcEmail)) errors.vcEmail = t('errEmail');
      const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
      lines.push(`N:${escVcard(form.vcLast)};${escVcard(form.vcFirst)};;;`);
      lines.push(`FN:${escVcard(`${form.vcFirst} ${form.vcLast}`.trim())}`);
      if (form.vcOrg) lines.push(`ORG:${escVcard(form.vcOrg)}`);
      if (form.vcTitle) lines.push(`TITLE:${escVcard(form.vcTitle)}`);
      if (form.vcPhone) lines.push(`TEL;TYPE=CELL:${escVcard(form.vcPhone)}`);
      if (form.vcEmail) lines.push(`EMAIL;TYPE=INTERNET:${escVcard(form.vcEmail)}`);
      if (form.vcSite) lines.push(`URL:${normalizeUrl(form.vcSite)}`);
      if (form.vcAddress) lines.push(`ADR;TYPE=WORK:;;${escVcard(form.vcAddress)};;;;`);
      if (form.vcNote) lines.push(`NOTE:${escVcard(form.vcNote)}`);
      lines.push('END:VCARD');
      data = lines.join('\r\n');
      break;
    }
    case 'geo': {
      const lat = Number(form.geoLat);
      const lng = Number(form.geoLng);
      if (!form.geoLat.trim() || Number.isNaN(lat) || lat < -90 || lat > 90) errors.geoLat = t('errLat');
      if (!form.geoLng.trim() || Number.isNaN(lng) || lng < -180 || lng > 180) errors.geoLng = t('errLng');
      data = `geo:${lat},${lng}${form.geoLabel ? `?q=${lat},${lng}(${escQ(form.geoLabel)})` : ''}`;
      break;
    }
    case 'event': {
      if (!form.evTitle.trim()) errors.evTitle = t('errRequired');
      if (!form.evStart) errors.evStart = t('errRequired');
      if (form.evEnd && form.evStart && new Date(form.evEnd) < new Date(form.evStart)) errors.evEnd = t('errDate');
      const lines = ['BEGIN:VEVENT', `SUMMARY:${escVcard(form.evTitle)}`, `DTSTART:${dateToIcs(form.evStart)}`];
      if (form.evEnd) lines.push(`DTEND:${dateToIcs(form.evEnd)}`);
      if (form.evLocation) lines.push(`LOCATION:${escVcard(form.evLocation)}`);
      if (form.evDesc) lines.push(`DESCRIPTION:${escVcard(form.evDesc)}`);
      lines.push('END:VEVENT');
      data = lines.join('\r\n');
      break;
    }
    case 'social': {
      const net = SOCIAL_NETWORKS.find((n) => n.id === form.social)!;
      if (!form.socialHandle.trim()) errors.socialHandle = t('errRequired');
      const handle = form.socialHandle.trim().replace(/^@/, '').replace(/^\/+/, '');
      if (net.id === 'whatsapp') {
        const digits = handle.replace(/[^\d]/g, '');
        if (digits.length < 6) errors.socialHandle = t('errPhone');
        data = `https://wa.me/${digits}`;
      } else {
        data = net.base + handle;
      }
      break;
    }
    case 'telegram': {
      if (!form.tgUser.trim()) errors.tgUser = t('errRequired');
      data = `https://t.me/${form.tgUser.trim().replace(/^@/, '')}`;
      break;
    }
    default:
      data = '';
  }

  return { data, errors, ok: Object.keys(errors).length === 0 };
}

export function detectQrType(content: string): QrTypeId | null {
  if (/^WIFI:/i.test(content)) return 'wifi';
  if (/^BEGIN:VCARD/i.test(content)) return 'vcard';
  if (/^BEGIN:VEVENT/i.test(content)) return 'event';
  if (/^SMSTO:/i.test(content) || /^sms:/i.test(content)) return 'sms';
  if (/^tel:/i.test(content)) return 'phone';
  if (/^mailto:/i.test(content)) return 'email';
  if (/^geo:/i.test(content)) return 'geo';
  if (/^https?:\/\/t\.me\//i.test(content)) return 'telegram';
  if (/^https?:\/\//i.test(content)) return 'url';
  return 'text';
}

/** Best-effort parse of a scanned QR payload back into the editor form. */
export function parseQrToForm(content: string, base: QrForm): QrForm {
  const form: QrForm = { ...base, type: detectQrType(content) ?? base.type };
  try {
    if (form.type === 'wifi') {
      const get = (k: string) => {
        const m = new RegExp(`${k}:((?:\\\\.|[^;])*)`, 'i').exec(content);
        return m ? m[1].replace(/\\(.)/g, '$1') : '';
      };
      form.wifiSsid = get('S');
      form.wifiPassword = get('P');
      const enc = get('T').toUpperCase();
      form.wifiEnc = enc === 'WEP' ? 'WEP' : enc === 'NOPASS' ? 'nopass' : 'WPA';
      form.wifiHidden = /H:true/i.test(content);
    } else if (form.type === 'url' || form.type === 'telegram') {
      form.type = detectQrType(content) || 'text';
      if (form.type === 'telegram') form.tgUser = content.replace(/^.*t\.me\//i, '');
      else form.url = content;
    } else if (form.type === 'phone') {
      form.phone = content.replace(/^tel:/i, '');
    } else if (form.type === 'sms') {
      const body = content.replace(/^SMSTO:/i, '');
      const idx = body.indexOf(':');
      form.smsPhone = idx > -1 ? body.slice(0, idx) : body;
      form.smsMessage = idx > -1 ? body.slice(idx + 1) : '';
    } else if (form.type === 'email') {
      const [mail, query] = content.replace(/^mailto:/i, '').split('?');
      form.emailTo = mail;
      const params = new URLSearchParams(query || '');
      form.emailSubject = params.get('subject') || '';
      form.emailBody = params.get('body') || '';
    } else if (form.type === 'geo') {
      const m = /^geo:(-?[\d.]+),(-?[\d.]+)/i.exec(content);
      if (m) {
        form.geoLat = m[1];
        form.geoLng = m[2];
      }
      const label = /\(([^)]*)\)/.exec(content);
      if (label) form.geoLabel = decodeURIComponent(label[1]);
    } else if (form.type === 'vcard') {
      const get = (k: string) => {
        const m = new RegExp(`^${k}[^:\\r\\n]*:(.*)$`, 'im').exec(content);
        return m ? m[1].replace(/\\n/g, '\n').replace(/\\([;,])/g, '$1') : '';
      };
      const n = get('N').split(';');
      form.vcFirst = (n[1] || '').trim();
      form.vcLast = (n[0] || '').trim();
      form.vcOrg = get('ORG');
      form.vcTitle = get('TITLE');
      form.vcPhone = get('TEL');
      form.vcEmail = get('EMAIL');
      form.vcSite = get('URL');
      form.vcAddress = get('ADR').replace(/;+$/, '').replace(/^;+/, '');
      form.vcNote = get('NOTE');
    } else if (form.type === 'event') {
      const get = (k: string) => {
        const m = new RegExp(`^${k}[^:\\r\\n]*:(.*)$`, 'im').exec(content);
        return m ? m[1] : '';
      };
      form.evTitle = get('SUMMARY');
      const dt = get('DTSTART');
      const toLocal = (v: string) => {
        if (!v) return '';
        const m = /^(\d{4})(\d{2})(\d{2})T?(\d{2})?(\d{2})?/.exec(v);
        if (!m) return '';
        return `${m[1]}-${m[2]}-${m[3]}T${m[4] || '00'}:${m[5] || '00'}`;
      };
      form.evStart = toLocal(dt);
      form.evEnd = toLocal(get('DTEND'));
      form.evLocation = get('LOCATION');
      form.evDesc = get('DESCRIPTION');
    } else {
      form.text = content;
    }
  } catch {
    form.text = content;
  }
  return form;
}
