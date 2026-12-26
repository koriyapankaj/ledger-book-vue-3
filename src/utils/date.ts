/**
 * A date as YYYY-MM-DD in the user's own timezone.
 * (toISOString() uses UTC, which is still yesterday in India until 05:30.)
 */
export function toDateInput(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${date.getFullYear()}-${month}-${day}`;
}
