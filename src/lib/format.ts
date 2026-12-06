import { t, toFaDigits } from '../i18n';
import type { Lang } from '../types';

export function uid(prefix = 'c'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatDate(ts: number, lang: Lang, calendar: 'jalali' | 'gregorian' = 'jalali'): string {
  const d = new Date(ts);
  const locale = lang === 'fa' ? 'fa-IR' : 'en-GB';
  const useJalali = lang === 'fa' && calendar === 'jalali';
  try {
    return new Intl.DateTimeFormat(useJalali ? 'fa-IR' : locale === 'fa-IR' ? 'fa-IR' : 'en-GB', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      calendar: useJalali ? 'persian' : 'gregory',
    }).format(d);
  } catch {
    return d.toLocaleDateString();
  }
}

export function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function relativeDay(ts: number, lang: Lang): string {
  const now = new Date();
  const then = new Date(ts);
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((startOf(now) - startOf(then)) / 86400000);
  if (diff <= 0) return t('today');
  if (diff === 1) return t('yesterday');
  if (lang === 'fa') return `${toFaDigits(diff)} ${t('daysAgo')}`;
  return `${diff} ${t('daysAgo')}`;
}

export function bytesLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function truncate(s: string, n = 60): string {
  const v = (s || '').replace(/\s+/g, ' ').trim();
  return v.length > n ? v.slice(0, n - 1) + '…' : v;
}

export function safeFileName(s: string): string {
  return (s || 'codecraft').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-').slice(0, 60);
}
