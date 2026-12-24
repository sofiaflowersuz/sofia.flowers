/** The shop is open 10:00 to 24:00, Tashkent time (UTC+5, no daylight saving). */
export const OPEN_MINUTE = 10 * 60;
export const CLOSE_MINUTE = 24 * 60;
export const SLOT_STEP = 30;
export const MIN_LEAD_MINUTES = 30;
export const MAX_DAYS_AHEAD = 14;

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface Slot {
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  start: string;
  /** HH:MM, up to 24:00 */
  end: string;
}

export function toMinutes(time: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return NaN;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function toTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function tashkentNow(now: Date): { date: string; minutes: number } {
  const local = new Date(now.getTime() + TASHKENT_OFFSET_MS);
  return { date: local.toISOString().slice(0, 10), minutes: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

function endOptionsFrom(date: string, now: Date): number[] {
  const today = tashkentNow(now);
  const earliest = date === today.date ? today.minutes + MIN_LEAD_MINUTES : 0;
  const result: number[] = [];
  for (let m = OPEN_MINUTE + SLOT_STEP; m <= CLOSE_MINUTE; m += SLOT_STEP) if (m >= earliest) result.push(m);
  return result;
}

/** Dates that still have at least one usable slot. */
export function availableDates(now: Date): string[] {
  const start = Date.parse(tashkentNow(now).date);
  return Array.from({ length: MAX_DAYS_AHEAD + 1 }, (_, i) =>
    new Date(start + i * DAY_MS).toISOString().slice(0, 10),
  ).filter((date) => endOptionsFrom(date, now).length > 0);
}

export function startOptions(date: string, now: Date): string[] {
  return endOptionsFrom(date, now).map((end) => toTime(end - SLOT_STEP));
}

export function endOptions(date: string, start: string, now: Date): string[] {
  return endOptionsFrom(date, now)
    .filter((end) => end > toMinutes(start))
    .map(toTime);
}

export function isValidSlot(slot: Slot, now: Date): boolean {
  return (
    availableDates(now).includes(slot.date) &&
    startOptions(slot.date, now).includes(slot.start) &&
    endOptions(slot.date, slot.start, now).includes(slot.end)
  );
}

/** The nearest slot, two hours long where the day allows it. */
export function defaultSlot(now: Date): Slot {
  const date = availableDates(now)[0]!;
  const start = startOptions(date, now)[0]!;
  const end = Math.min(toMinutes(start) + 120, CLOSE_MINUTE);
  return { date, start, end: toTime(end) };
}
