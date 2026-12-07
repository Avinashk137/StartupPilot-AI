import { CURRENCY_CONFIG, type CurrencyCode } from '../types/finance';

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const isNegative = safeAmount < 0;
  const absVal = Math.abs(safeAmount);

  const formatted = new Intl.NumberFormat(cfg.locale, {
    maximumFractionDigits: absVal % 1 === 0 ? 0 : 2,
    minimumFractionDigits: 0,
  }).format(absVal);

  return `${isNegative ? '-' : ''}${cfg.symbol}${formatted}`;
}

export function formatCompactCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const sign = safeAmount < 0 ? '-' : '';
  const absVal = Math.abs(safeAmount);

  if (currency === 'INR') {
    if (absVal >= 10000000) return `${sign}${cfg.symbol}${(absVal / 10000000).toFixed(2)}Cr`;
    if (absVal >= 100000) return `${sign}${cfg.symbol}${(absVal / 100000).toFixed(2)}L`;
    if (absVal >= 1000) return `${sign}${cfg.symbol}${(absVal / 1000).toFixed(1)}k`;
    return `${sign}${cfg.symbol}${absVal.toFixed(0)}`;
  }

  if (absVal >= 1000000) return `${sign}${cfg.symbol}${(absVal / 1000000).toFixed(2)}M`;
  if (absVal >= 1000) return `${sign}${cfg.symbol}${(absVal / 1000).toFixed(1)}k`;
  return `${sign}${cfg.symbol}${absVal.toFixed(0)}`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // YYYY-MM
}

export function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthKey;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function formatDateDisplay(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
