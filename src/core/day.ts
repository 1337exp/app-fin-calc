/**
 * Calendar days without time or time zone, taken from app-fin-view. A day is written `YYYY-MM-DD` and counted as a whole
 * number of days since 1970-01-01.
 * Календарные дни без времени и часового пояса, из app-fin-view. День пишется `YYYY-MM-DD` и считается целым числом дней от 1970-01-01.
 */

/** A day as a number: days since 1970-01-01. / День числом: дней от 1970-01-01. */
export type DayNum = number;

const MS_DAY = 86_400_000;
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Is this text a real calendar day? / Это настоящий календарный день? */
export function isDay(text: unknown): text is string {
    if (typeof text !== 'string') return false;
    const m = DAY_RE.exec(text);
    if (!m) return false;
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    return mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo);
}

export function dayNum(day: string): DayNum {
    const m = DAY_RE.exec(day);
    if (!m) throw new Error(`Not a day: ${day}`);
    return Math.round(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / MS_DAY);
}

export function fromNum(n: DayNum): string {
    return new Date(n * MS_DAY).toISOString().slice(0, 10);
}

/** The year of a day number. / Год дня. */
export const yearOf = (n: DayNum): number => new Date(n * MS_DAY).getUTCFullYear();

function parts(n: DayNum): { y: number; m: number; d: number } {
    const date = new Date(n * MS_DAY);
    return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() };
}

const fromParts = (y: number, m: number, d: number): DayNum => Math.round(Date.UTC(y, m - 1, d) / MS_DAY);

export const isLeap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const daysInYear = (y: number): number => (isLeap(y) ? 366 : 365);
export const daysInMonth = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate();

/**
 * The same day of the month `k` months later; when that month is shorter, its last day (31 January + 1 month = 28 or 29
 * February). Counted from the start each time, so the 31st does not drift to the 28th for good.
 * То же число через `k` месяцев; если месяц короче, его последний день. Считается каждый раз от начала, поэтому 31-е не съезжает.
 */
export function addMonths(n: DayNum, k: number): DayNum {
    const { y, m, d } = parts(n);
    const total = y * 12 + (m - 1) + k;
    const ty = Math.floor(total / 12);
    const tm = (total % 12) + 1;
    return fromParts(ty, tm, Math.min(d, daysInMonth(ty, tm)));
}

/** Today in the local calendar of the computer. / Сегодня по местному календарю компьютера. */
export function today(now: Date = new Date()): string {
    const pad = (v: number): string => String(v).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
