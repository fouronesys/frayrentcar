const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateString(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parseUtcDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatUtcDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function calculateRentalDays(startDate: string, endDate: string): number {
  const start = parseUtcDate(startDate);
  const end = parseUtcDate(endDate);
  const diffMs = end.getTime() - start.getTime();
  if (diffMs < 0) return 0;
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  // Inclusive minimum 1 day: same-day rental = 1 day, next-day return = 1 day, etc.
  return Math.max(1, diffDays === 0 ? 1 : diffDays);
}

export function rangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  return startA <= endB && startB <= endA;
}

export function expandDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = parseUtcDate(startDate);
  const end = parseUtcDate(endDate);
  const maxDays = 365;
  let count = 0;

  const current = new Date(start.getTime());
  while (current.getTime() <= end.getTime() && count < maxDays) {
    dates.push(formatUtcDate(current));
    current.setUTCDate(current.getUTCDate() + 1);
    count += 1;
  }
  return dates;
}
