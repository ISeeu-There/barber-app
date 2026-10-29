import { DayOption } from '../types/index.ts';

const DAYS_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function getTodayDate(): Date {
  // Respect current time or fall back to system date
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function createDayOption(date: Date, isAvailable = true): DayOption {
  const dayOfWeek = DAYS_SHORT[date.getDay()];
  const dayNumber = date.getDate();
  const month = MONTHS_SHORT[date.getMonth()];
  const year = date.getFullYear();

  const dayNameFull = date.toLocaleDateString('en-US', { weekday: 'long' });
  const fullDate = `${dayNameFull}, ${dayNumber} ${month} ${year}`;

  return {
    dayOfWeek,
    dayNumber,
    month,
    fullDate,
    isAvailable,
  };
}

/**
 * Generate 21 upcoming days from today for the horizontal quick-strip
 */
export function generateUpcomingDays(startDate: Date = getTodayDate(), count = 21): DayOption[] {
  const days: DayOption[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    days.push(createDayOption(d, true));
  }
  return days;
}

/**
 * Generate calendar grid cells for a given month and year
 */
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

  // Sunday = 0, Monday = 1, etc.
  const startDayOfWeek = firstDayOfMonth.getDay(); // 0 for Sunday
  const daysInMonth = lastDayOfMonth.getDate();

  const cells: CalendarCell[] = [];

  // Previous month filler days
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

  // Current month days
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

  // Next month filler days to complete grid (multiples of 7)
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
