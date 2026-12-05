const SPANISH_MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const SPANISH_MONTHS_SHORT = [
  'ene.',
  'feb.',
  'mar.',
  'abr.',
  'may.',
  'jun.',
  'jul.',
  'ago.',
  'sep.',
  'oct.',
  'nov.',
  'dic.',
];

const SPANISH_WEEKDAYS_FULL = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export const WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

export function addDays(dateKey: string, delta: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + delta);
  return formatDateKey(date);
}

export function formatFullSpanishDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  const weekday = SPANISH_WEEKDAYS_FULL[date.getDay()];
  const day = date.getDate();
  const month = SPANISH_MONTHS[date.getMonth()];
  const currentYear = new Date().getFullYear();

  if (date.getFullYear() !== currentYear) {
    return `${weekday}, ${day} de ${month} de ${date.getFullYear()}`;
  }
  return `${weekday}, ${day} de ${month}`;
}

export function formatShortSpanishDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return `${date.getDate()} de ${SPANISH_MONTHS_SHORT[date.getMonth()]}`;
}

export function formatMonthYearSpanish(year: number, monthIndex: number): string {
  const month = SPANISH_MONTHS[monthIndex] ?? '';
  const capitalized = month.charAt(0).toUpperCase() + month.slice(1);
  return `${capitalized} ${year}`;
}

export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

export function getMonthGridDays(year: number, monthIndex: number): CalendarCell[] {
  const todayKey = getTodayKey();
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayOffset = i - startOffset;
    const cellDate = new Date(year, monthIndex, 1 + dayOffset);
    const dateKey = formatDateKey(cellDate);
    cells.push({
      dateKey,
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === monthIndex && cellDate.getFullYear() === year,
      isToday: dateKey === todayKey,
    });
  }

  return cells;
}
