import { t } from '../i18n';

export interface BarcodeFormat {
  id: string;
  name: string;
  /** bwip-js symbology id */
  bcid: string;
  /** digits required in the payload (bwip computes the check digit itself) */
  payloadLengths: number[];
  numeric: boolean;
  uppercase?: boolean;
  sample: string;
  usage: { fa: string; en: string };
}

export const BARCODE_FORMATS: BarcodeFormat[] = [
  {
    id: 'ean13',
    name: 'EAN-13',
    bcid: 'ean13',
    payloadLengths: [12, 13],
    numeric: true,
    sample: '590123412345',
    usage: { fa: 'کالاهای خرده‌فروشی — ۱۲ رقم داده + رقم کنترلی', en: 'Retail products — 12 digits + check digit' },
  },
  {
    id: 'ean8',
    name: 'EAN-8',
    bcid: 'ean8',
    payloadLengths: [7, 8],
    numeric: true,
    sample: '9638507',
    usage: { fa: 'بسته‌بندی کوچک — ۷ رقم داده + رقم کنترلی', en: 'Small packages — 7 digits + check digit' },
  },
  {
    id: 'upca',
    name: 'UPC-A',
    bcid: 'upca',
    payloadLengths: [11, 12],
    numeric: true,
    sample: '03600029145',
    usage: { fa: 'خرده‌فروشی آمریکای شمالی — ۱۱ رقم + رقم کنترلی', en: 'North-American retail — 11 digits + check digit' },
  },
  {
    id: 'upce',
    name: 'UPC-E',
    bcid: 'upce',
    payloadLengths: [6, 7, 8],
    numeric: true,
    sample: '0123456',
    usage: { fa: 'بسته‌بندی فشرده — ۶ رقم (UPC-A فشرده‌شده)', en: 'Compact packages — 6 digits (compressed UPC-A)' },
  },
  {
    id: 'code128',
    name: 'Code 128',
    bcid: 'code128',
    payloadLengths: [],
    numeric: false,
    sample: 'CODECRAFT-2026',
    usage: { fa: 'عمومی و انبار — همه نویسه‌های ASCII', en: 'General purpose / logistics — full ASCII' },
  },
  {
    id: 'code39',
    name: 'Code 39',
    bcid: 'code39',
    payloadLengths: [],
    numeric: false,
    uppercase: true,
    sample: 'CODE-39',
    usage: { fa: 'صنعتی و شناسایی دارایی — حروف بزرگ و رقم', en: 'Industrial / asset tags — uppercase and digits' },
  },
  {
    id: 'itf14',
    name: 'ITF-14',
    bcid: 'itf14',
    payloadLengths: [13, 14],
    numeric: true,
    sample: '1234567890123',
    usage: { fa: 'کارتن و بسته‌بندی عمده — ۱۳ رقم + رقم کنترلی', en: 'Cartons / outer cases — 13 digits + check digit' },
  },
  {
    id: 'codabar',
    name: 'Codabar',
    bcid: 'rationalizedCodabar',
    payloadLengths: [],
    numeric: false,
    sample: 'A123456789B',
    usage: { fa: 'کتابخانه، خون و حمل‌ونقل — ارقام با A-D', en: 'Libraries, blood banks, transport — digits with A-D' },
  },
  {
    id: 'pdf417',
    name: 'PDF417',
    bcid: 'pdf417',
    payloadLengths: [],
    numeric: false,
    sample: 'CODECRAFT PDF417',
    usage: { fa: 'بارکد دوبعدی با ظرفیت بالا — مدارک و بلیت', en: 'High-capacity 2D barcode — documents and tickets' },
  },
  {
    id: 'datamatrix',
    name: 'Data Matrix',
    bcid: 'datamatrix',
    payloadLengths: [],
    numeric: false,
    sample: 'CODECRAFT',
    usage: { fa: 'بارکد دوبعدی فشرده — قطعات و دارو', en: 'Compact 2D barcode — parts and pharma' },
  },
];

export function getFormat(id: string): BarcodeFormat {
  return BARCODE_FORMATS.find((f) => f.id === id) || BARCODE_FORMATS[0];
}

/** GS1 mod-10 check digit over the given digits (weights 3,1 from the right). */
export function mod10CheckDigit(digits: string): string {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const d = Number(digits[digits.length - 1 - i]);
    sum += d * (i % 2 === 0 ? 3 : 1);
  }
  return String((10 - (sum % 10)) % 10);
}

function upceToUpca(six: string): string {
  const [d1, d2, d3, d4, d5, d6] = six.split('');
  let manufacturer = '';
  let product = '';
  switch (d6) {
    case '0':
    case '1':
    case '2':
      manufacturer = `${d1}${d2}${d6}00`;
      product = `00${d3}${d4}${d5}`;
      break;
    case '3':
      manufacturer = `${d1}${d2}${d3}00`;
      product = `000${d4}${d5}`;
      break;
    case '4':
      manufacturer = `${d1}${d2}${d3}${d4}0`;
      product = `0000${d5}`;
      break;
    default:
      manufacturer = `${d1}${d2}${d3}${d4}${d5}`;
      product = `0000${d6}`;
      break;
  }
  return `0${manufacturer}${product}`;
}

export interface BarcodeValidation {
  ok: boolean;
  value: string;
  error?: string;
  checkDigit?: string;
}

/** Validate + normalise user input for the chosen symbology. */
export function validateBarcode(formatId: string, raw: string): BarcodeValidation {
  const fmt = getFormat(formatId);
  let value = raw.trim();

  if (!value) return { ok: false, value, error: t('errRequired') };

  if (fmt.numeric && !/^\d+$/.test(value)) return { ok: false, value, error: t('errDigits') };

  if (fmt.uppercase) value = value.toUpperCase();
  if (formatId === 'code128') {
    if (!/^[\x20-\x7E]+$/.test(value)) return { ok: false, value, error: t('errChars') };
    if (value.length > 80) return { ok: false, value, error: t('errLength') };
    return { ok: true, value };
  }

  if (formatId === 'code39') {
    if (!/^[0-9A-Z\-. $/+%]+$/.test(value)) return { ok: false, value, error: t('errChars') };
    if (value.length > 40) return { ok: false, value, error: t('errLength') };
    return { ok: true, value };
  }

  if (formatId === 'codabar') {
    if (/^[A-D][0-9\-.$:/+]+[A-D]$/.test(value)) return { ok: true, value };
    if (/^[0-9\-.$:/+]+$/.test(value)) return { ok: true, value: `A${value}A` };
    return { ok: false, value, error: t('errChars') };
  }

  if (formatId === 'pdf417' || formatId === 'datamatrix') {
    if (value.length > 1000) return { ok: false, value, error: t('errLength') };
    return { ok: true, value };
  }

  // UPC-E: 6 digits (payload), 7 (number system + payload) or 8 (plus check digit)
  if (formatId === 'upce') {
    if (![6, 7, 8].includes(value.length)) {
      return { ok: false, value, error: `${t('errLength')} (6 / 7 / 8)` };
    }
    let six = value;
    let ns = '0';
    if (value.length === 7) {
      ns = value[0];
      six = value.slice(1);
    } else if (value.length === 8) {
      ns = value[0];
      six = value.slice(1, 7);
      const expected = mod10CheckDigit(upceToUpca(six).slice(0, 11));
      if (expected !== value[7]) return { ok: false, value, error: `${t('checkDigit')}: ${expected}` };
    }
    const check = mod10CheckDigit(upceToUpca(six).slice(0, 11));
    return { ok: true, value: `${ns}${six}`, checkDigit: check };
  }

  // numeric retail symbologies
  let payload = value;
  if (fmt.payloadLengths.length > 1 && value.length === fmt.payloadLengths[1]) {
    const body = value.slice(0, -1);
    const check = mod10CheckDigit(body);
    if (check !== value.slice(-1)) {
      return { ok: false, value, error: `${t('checkDigit')}: ${check}` };
    }
    payload = body;
  }

  if (!fmt.payloadLengths.includes(value.length)) {
    return { ok: false, value, error: `${t('errLength')} (${fmt.payloadLengths.join(' / ')})` };
  }

  const check = formatId === 'itf14' ? mod10CheckDigit(payload.slice(0, 13)) : mod10CheckDigit(payload);

  return { ok: true, value: payload, checkDigit: check };
}

/** The exact string bwip-js should encode (payload without the check digit it computes). */
export function encodeBarcodeValue(formatId: string, value: string): string {
  return value;
}

export function barcodeFullText(formatId: string, value: string): string {
  const v = validateBarcode(formatId, value);
  if (!v.ok || v.checkDigit === undefined) return value;
  if (formatId === 'codabar' || formatId === 'code128' || formatId === 'code39') return value;
  if (formatId === 'pdf417' || formatId === 'datamatrix') return value;
  if (formatId === 'upce') return `${v.value}${v.checkDigit}`;
  return v.value + v.checkDigit;
}
