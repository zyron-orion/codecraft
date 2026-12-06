import { t } from '../i18n';
import { getFormat, validateBarcode } from './barcode';

export interface ValidationResult {
  ok: boolean;
  error?: string;
  value: string;
}

/** Validate a raw value for the given code kind/format (used by the batch generator). */
export function validateValue(kind: 'qr' | 'barcode', format: string, raw: string): ValidationResult {
  const value = (raw ?? '').toString().trim();
  if (!value) return { ok: false, value, error: t('errRequired') };
  if (kind === 'qr') {
    if (value.length > 2953) return { ok: false, value, error: t('errLength') };
    return { ok: true, value };
  }
  const res = validateBarcode(format, value);
  return { ok: res.ok, value: res.ok ? res.value : value, error: res.error };
}

export function formatName(formatId: string): string {
  return getFormat(formatId).name;
}
