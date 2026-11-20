export type DayKey = 'SUN' | 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT';

const DAY_KEYS: DayKey[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  if (!DATE_KEY_REGEX.test(dateKey)) {
    throw new Error(`Invalid dateKey format: ${dateKey}. Expected YYYY-MM-DD.`);
  }
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    throw new Error(`Invalid calendar date: ${dateKey}`);
  }
  return dt;
}

export function getDayKeyFromDateKey(dateKey: string): DayKey {
  const dt = parseDateKey(dateKey);
  return DAY_KEYS[dt.getDay()];
}

export function formatDisplayDateFromKey(dateKey: string): {
  fullDate: string;
  dayAbbr: DayKey;
  dayNumber: number;
  monthAbbr: string;
} {
  const dt = parseDateKey(dateKey);
  const dayAbbr = DAY_KEYS[dt.getDay()];
  const dayNumber = dt.getDate();
  const monthAbbr = MONTHS_SHORT[dt.getMonth()];
  const weekday = WEEKDAYS_LONG[dt.getDay()];
  return {
    fullDate: `${weekday}, ${dayNumber} ${monthAbbr} ${dt.getFullYear()}`,
    dayAbbr,
    dayNumber,
    monthAbbr,
  };
}

export function isPastDateKey(dateKey: string, referenceDate: Date = new Date()): boolean {
  const todayKey = formatDateKey(referenceDate);
  return dateKey < todayKey;
}
