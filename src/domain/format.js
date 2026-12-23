const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const MONTH_SHORT_NAMES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

const MAX_CLP_AMOUNT = 999_999_999;

/**
 * Formatea un entero CLP de manera determinística con separador de miles '.'
 * (ej. 15990 -> "$15.990", -5000 -> "-$5.000").
 */
export function formatClp(amount) {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = String(abs).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-$${formatted}` : `$${formatted}`;
}

/**
 * Formatea un valor numérico para inputs editables sin signo peso.
 * Retorna cadena vacía si el monto es 0.
 */
export function formatClpInputValue(amount) {
  if (!Number.isFinite(amount) || amount <= 0) return '';
  return String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Extrae solo dígitos de un texto de entrada y lo convierte a entero seguro.
 */
export function parseClpInput(raw) {
  const digits = String(raw ?? '').replace(/\D+/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(parsed, MAX_CLP_AMOUNT);
}

/**
 * Retorna la fecha local actual en formato YYYY-MM-DD (sin desfase UTC).
 */
export function getTodayLocalDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Retorna el mes calendario actual en formato YYYY-MM.
 */
export function getCurrentMonthKey() {
  return getTodayLocalDate().slice(0, 7);
}

/**
 * Retorna una fecha por defecto válida dentro del mes seleccionado.
 */
export function getDefaultDateForMonth(monthKey) {
  const today = getTodayLocalDate();
  if (today.startsWith(`${monthKey}-`)) return today;
  return `${monthKey}-01`;
}

/**
 * Desplaza un monthKey YYYY-MM en `delta` meses manejando cambios de año.
 */
export function shiftMonthKey(monthKey, delta) {
  const [yearStr, monthStr] = String(monthKey).split('-');
  const year = Number.parseInt(yearStr ?? '', 10);
  const month = Number.parseInt(monthStr ?? '', 10);
  if (!Number.isFinite(year) || !Number.isFinite(month)) {
    return getCurrentMonthKey();
  }
  const date = new Date(year, month - 1 + delta, 1);
  const nextYear = date.getFullYear();
  const nextMonth = String(date.getMonth() + 1).padStart(2, '0');
  return `${nextYear}-${nextMonth}`;
}

/**
 * Formatea "2026-12" como "Diciembre 2026".
 */
export function formatMonthLabel(monthKey) {
  const [yearStr, monthStr] = String(monthKey).split('-');
  const year = Number.parseInt(yearStr ?? '', 10);
  const month = Number.parseInt(monthStr ?? '', 10);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return monthKey;
  }
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

/**
 * Formatea "2026-12-22" como "22 dic".
 */
export function formatShortDate(isoDate) {
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  const month = Number.parseInt(parts[1] ?? '', 10);
  const day = Number.parseInt(parts[2] ?? '', 10);
  if (!Number.isFinite(month) || !Number.isFinite(day) || month < 1 || month > 12) {
    return isoDate;
  }
  return `${day} ${MONTH_SHORT_NAMES[month - 1]}`;
}

/**
 * Formatea un timestamp ISO como fecha corta legible (ej. "22 dic · 14:30").
 */
export function formatTimestampShort(isoTimestamp) {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  const day = date.getDate();
  const month = MONTH_SHORT_NAMES[date.getMonth()] ?? '';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} · ${hh}:${mm}`;
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map((n) => Number.parseInt(n, 10));
  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const check = new Date(y, m - 1, d);
  return check.getFullYear() === y && check.getMonth() === m - 1 && check.getDate() === d;
}

export function isValidMonthKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}$/.test(value)) return false;
  const m = Number.parseInt(value.slice(5, 7), 10);
  return m >= 1 && m <= 12;
}
