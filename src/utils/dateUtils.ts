import { DayKey, DayOption } from '../types/index.ts';

const DAYS_SHORT: DayKey[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function getTodayDate(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDayOption(date: Date, isAvailable = true): DayOption {
  const dayOfWeek = DAYS_SHORT[date.getDay()];
  const dayNumber = date.getDate();
  const month = MONTHS_SHORT[date.getMonth()];
  const year = date.getFullYear();

  const dayNameFull = date.toLocaleDateString('en-US', { weekday: 'long' });
  const fullDate = `${dayNameFull}, ${dayNumber} ${month} ${year}`;

  return {
    dateKey: toDateKey(date),
    dayOfWeek,
    dayNumber,
    month,
    fullDate,
    isAvailable,
  };
}

export function generateUpcomingDays(startDate: Date = getTodayDate(), count = 30): DayOption[] {
  const days: DayOption[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    days.push(createDayOption(d, true));
  }
  return days;
}

export interface CalendarCell {
  date: Date;
  dayNumber: number;
  isCurrentMonth: boolean;
  isPast: boolean;
  isToday: boolean;
  dayOption: DayOption;
}

export function generateMonthGrid(year: number, month: number, today: Date = getTodayDate()): CalendarCell[] {
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);

  const startDayOfWeek = firstDayOfMonth.getDay();
  const daysInMonth = lastDayOfMonth.getDate();

  const cells: CalendarCell[] = [];

  const prevMonthLastDay = new Date(year, month, 0).getDate();
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, prevMonthLastDay - i);
    const isPast = d < today;
    cells.push({
      date: d,
      dayNumber: d.getDate(),
      isCurrentMonth: false,
      isPast,
      isToday: d.getTime() === today.getTime(),
      dayOption: createDayOption(d, !isPast),
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day);
    const isPast = d < today;
    cells.push({
      date: d,
      dayNumber: day,
      isCurrentMonth: true,
      isPast,
      isToday: d.getTime() === today.getTime(),
      dayOption: createDayOption(d, !isPast),
    });
  }

  const remainingCells = (7 - (cells.length % 7)) % 7;
  for (let i = 1; i <= remainingCells; i++) {
    const d = new Date(year, month + 1, i);
    cells.push({
      date: d,
      dayNumber: i,
      isCurrentMonth: false,
      isPast: false,
      isToday: d.getTime() === today.getTime(),
      dayOption: createDayOption(d, true),
    });
  }

  return cells;
}

export function formatMonthYear(year: number, month: number): string {
  return `${MONTHS_FULL[month]} ${year}`;
}

export function formatShortTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}
