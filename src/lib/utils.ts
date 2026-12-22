import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO, isValid, differenceInCalendarDays } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
}

/** Integer paise arithmetic helpers to avoid floating-point drift */
export function toPaise(amount: number): number {
  return Math.round((Number.isFinite(amount) ? amount : 0) * 100);
}

export function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

export function addMoney(...amounts: number[]): number {
  return fromPaise(amounts.reduce((acc, a) => acc + toPaise(a), 0));
}

export function subMoney(a: number, b: number): number {
  return fromPaise(toPaise(a) - toPaise(b));
}

export function mulMoney(a: number, qty: number): number {
  return fromPaise(Math.round(toPaise(a) * qty));
}

export function formatCurrency(amount: number, currency = 'INR', locale = 'en-IN'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatCurrencyCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)}L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

export function formatDate(dateStr?: string | null, dateFmt = 'dd/MM/yyyy'): string {
  if (!dateStr) return '—';
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return dateStr;
  try {
    return format(parsed, dateFmt);
  } catch {
    return format(parsed, 'dd/MM/yyyy');
  }
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return dateStr;
  return format(parsed, 'dd/MM/yyyy, hh:mm a');
}

export function daysUntil(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return null;
  return differenceInCalendarDays(parsed, new Date());
}

export function exportToCSV(filename: string, rows: Record<string, any>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h] ?? '';
          const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
          return `"${str.replace(/"/g, '""')}"`;
        })
        .join(','),
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJSON(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const OFFICIAL_LOGO_URL = 'https://www.legendaryone.in/logo.png';
export const LOCAL_LOGO_PATH = '/logo.png';
export const OFFICIAL_WEBSITE = 'https://www.legendaryone.in/';
export const PRODUCT_NAME = 'LEO Wedding Planning & Vendor Management CRM';
export const PRODUCT_SHORT_NAME = 'LEO Wedding CRM';
export const PRODUCT_TAGLINE = 'Beautiful Celebrations. Flawlessly Organized.';
export const COMPANY_TAGLINE = 'Where Innovation Meets Excellence';
export const APP_VERSION = '1.0.0';
export const SCHEMA_VERSION = 1;
