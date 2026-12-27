const money = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 1232.5 → "₹1,232.50" */
export const rupees = (amount: number): string => `₹${money.format(amount)}`;

/** "2026-12-31" or "2026-12" as a local date. (new Date() would read it as UTC.) */
const parse = (day: string): Date => {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
};

/** "2026-12-31" → "31 Dec 2026" */
export const dayName = (day: string): string =>
  parse(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** "2026-12-31" → "Thu, 31 Dec" */
export const weekdayName = (day: string): string =>
  parse(day).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

/** "2026-12" → "December 2026" */
export const monthName = (month: string): string =>
  parse(month).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

/** 1, "day" → "1 day"; 2, "day" → "2 days" */
export const countOf = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;
