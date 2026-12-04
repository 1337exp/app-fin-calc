/**
 * The deposit counted day by day, as a bank does (the rule of app-fin-view, checked there on real deposits):
 * - the interest of a day is on the balance at the start of that day, at the rate over the days of that year (365 or 366);
 * - money that came in today earns from tomorrow; the interest added today earns from tomorrow as well;
 * - the interest of a period is kept in calendar-year parts, each part rounded to a cent on its own;
 * - capitalization days are the same day of the month every N months from the opening (the 31st becomes the last day of a
 *   shorter month), the last one is the closing day.
 * Money is counted in cents inside, so the rows add up to the total exactly.
 * Вклад по дням, как считает банк (правило app-fin-view, проверено там на настоящих вкладах):
 * - процент дня идёт на остаток начала дня по ставке, делённой на дни года (365 или 366);
 * - пришедшие сегодня деньги зарабатывают с завтра, прибавленные сегодня проценты тоже;
 * - проценты периода хранятся по частям календарных лет, каждая часть округляется до копейки сама;
 * - дни капитализации это то же число раз в N месяцев от открытия (31-е становится последним днём короткого месяца), последний
 *   это день закрытия.
 * Деньги внутри считаются в копейках, поэтому строки складываются в итог точно.
 */
import { addMonths, dayNum, daysInYear, fromNum, isDay, yearOf, type DayNum } from './day';
import { taxOfYear } from './tax';
import type { Capitalization, DepositInput, DepositResult, ScheduleRow, TaxYear, TermUnit } from './types';

const CAP_MONTHS: Record<Exclude<Capitalization, 'none' | 'day'>, number> = { month: 1, month2: 2, quarter: 3, month4: 4, half: 6, year: 12 };
const EVERY_MONTHS = { month: 1, quarter: 3 } as const;

/** The longest term counted: a hundred years. / Самый длинный срок, который считаем: сто лет. */
export const MAX_DAYS = 36_525;

/** A cent from a fraction of a cent, halves away from zero. / Копейка из долей, половина от нуля. */
const roundCent = (x: number): number => Math.sign(x) * Math.round(Math.abs(x) + 1e-9);
const cents = (units: number): number => Math.round(units * 100);
const units = (c: number): number => c / 100;

/**
 * Interest of a period in calendar-year parts, each rounded on its own: this is how the bank pays a period that crosses a
 * New Year. / Проценты периода по частям календарных лет, каждая округляется сама: так банк платит период через Новый год.
 */
class Accrual {
    private year = NaN;
    private part = 0;
    private whole = 0;

    add(day: DayNum, amount: number): void {
        const y = yearOf(day);
        if (y !== this.year) {
            this.whole += roundCent(this.part);
            this.part = 0;
            this.year = y;
        }
        this.part += amount;
    }

    /** What is accrued so far, rounded, without taking it. / Начисленное на сейчас, округлённое, не забирая. */
    peek(): number {
        return this.whole + roundCent(this.part);
    }

    take(): number {
        const total = this.peek();
        this.year = NaN;
        this.part = 0;
        this.whole = 0;
        return total;
    }
}

/** The closing day of a term. / День закрытия. */
export function closingDay(opened: DayNum, term: number, unit: TermUnit): DayNum {
    if (unit === 'day') return opened + term;
    return addMonths(opened, unit === 'year' ? term * 12 : term);
}

/** Days every `step` months from the opening, before the closing, then the closing day. / Дни раз в `step` месяцев и день закрытия. */
function monthly(opened: DayNum, end: DayNum, step: number): DayNum[] {
    const days: DayNum[] = [];
    for (let k = 1; ; k++) {
        const d = addMonths(opened, k * step);
        if (d >= end) break;
        days.push(d);
    }
    days.push(end);
    return days;
}

/** What is wrong with the input, or null. / Что не так во вводе, или null. */
export type InputProblem = 'amount' | 'term' | 'rate' | 'date';

export function problemOf(input: DepositInput): InputProblem | null {
    if (!isDay(input.opened)) return 'date';
    if (!(input.amount >= 0) || !Number.isFinite(input.amount)) return 'amount';
    if (!(input.rate >= 0) || !Number.isFinite(input.rate)) return 'rate';
    if (!Number.isInteger(input.term) || input.term < 1) return 'term';
    const opened = dayNum(input.opened);
    if (closingDay(opened, input.term, input.termUnit) - opened > MAX_DAYS) return 'term';
    return null;
}

/**
 * Counts the deposit. Null when the input cannot be counted (see `problemOf`) or nothing is put in. `bare` skips the second
 * run without capitalization (`simpleInterest` is then the interest itself): the goal search needs only the sums.
 * Считает вклад. Null, если ввод не считается (см. `problemOf`) или ничего не вложено. `bare` пропускает второй прогон без
 * капитализации (`simpleInterest` тогда равен процентам): поиску цели нужны только суммы.
 */
export function calculate(input: DepositInput, options: { bare?: boolean } = {}): DepositResult | null {
    if (problemOf(input)) return null;
    const opened = dayNum(input.opened);
    const end = closingDay(opened, input.term, input.termUnit);
    const cap = input.capitalization;

    // the money that comes and goes, by day / деньги, которые приходят и уходят, по дням
    const flows = new Map<DayNum, number>();
    const put = (day: DayNum, amount: number): void => {
        if (amount !== 0) flows.set(day, (flows.get(day) ?? 0) + amount);
    };
    put(opened, cents(input.amount));
    if (input.regular && input.regular.amount > 0) {
        const step = EVERY_MONTHS[input.regular.every];
        for (let k = 1; ; k++) {
            const d = addMonths(opened, k * step);
            if (d >= end) break;
            put(d, cents(input.regular.amount));
        }
    }
    let skipped = 0;
    for (const flow of input.flows) {
        if (!isDay(flow.date) || !Number.isFinite(flow.amount) || flow.amount === 0) continue;
        const d = dayNum(flow.date);
        if (d < opened || d >= end) skipped++;
        else put(d, cents(flow.amount));
    }

    const payDays = new Set(cap === 'none' ? [end] : cap === 'day' ? [] : monthly(opened, end, CAP_MONTHS[cap]));
    // a row a capitalization, or a month when the interest is daily or at the end / строка на капитализацию или на месяц
    const rowDays = new Set(cap === 'none' || cap === 'day' ? monthly(opened, end, 1) : payDays);

    let balance = 0;
    /** The money put in that still lies in the deposit, without the interest. / Вложенные деньги во вкладе, без процентов. */
    let principal = 0;
    let contributed = 0;
    const apply = (day: DayNum): number => {
        const amount = flows.get(day) ?? 0;
        if (amount > 0) {
            balance += amount;
            principal += amount;
            contributed += amount;
            return amount;
        }
        // a withdrawal takes no more than the deposit holds / снятие не больше, чем во вкладе
        const out = Math.min(-amount, balance);
        balance -= out;
        principal = Math.max(0, principal - out);
        return -out;
    };

    let invested = apply(opened);
    if (!(contributed > 0)) return null;

    const accrual = new Accrual();
    const incomeByYear = new Map<number, number>();
    const rows: ScheduleRow[] = [];
    let interest = 0;
    /** The part of the current accrual already shown in rows. / Часть текущего начисления, уже показанная в строках. */
    let shown = 0;
    let rowInterest = 0;
    let rowFlow = 0;
    let rowStart = opened;
    /** The money put in times the share of a year it lay in: the base of the effective rate. / Вложенное на долю года. */
    let principalYears = 0;

    for (let d = opened + 1; d <= end; d++) {
        const share = 1 / daysInYear(yearOf(d));
        accrual.add(d, balance * input.rate * share);
        principalYears += units(principal) * share;
        if (cap === 'day' || payDays.has(d)) {
            const paid = accrual.take();
            balance += paid;
            interest += paid;
            rowInterest += paid - shown;
            shown = 0;
            incomeByYear.set(yearOf(d), (incomeByYear.get(yearOf(d)) ?? 0) + paid);
        }
        if (d < end && flows.has(d)) {
            const moved = apply(d);
            invested += moved;
            rowFlow += moved;
        }
        if (rowDays.has(d)) {
            const pending = accrual.peek();
            rowInterest += pending - shown;
            shown = pending;
            rows.push({ date: fromNum(d), days: d - rowStart, flow: units(rowFlow), interest: units(rowInterest), balance: units(balance + pending) });
            rowInterest = 0;
            rowFlow = 0;
            rowStart = d;
        }
    }

    const taxYears: TaxYear[] = [];
    if (input.tax.on) {
        for (const [year, income] of [...incomeByYear.entries()].sort(([a], [b]) => a - b)) {
            taxYears.push({ year, income: units(income), tax: units(taxOfYear(input.tax.rate, cents(input.tax.free), cents(input.tax.otherIncome), income)) });
        }
    }
    const tax = taxYears.reduce((sum, y) => sum + cents(y.tax), 0);
    const simpleInterest = options.bare || cap === 'none' ? interest : cents(calculate({ ...input, capitalization: 'none' }, { bare: true })!.interest);

    return {
        opened: input.opened,
        closes: fromNum(end),
        days: end - opened,
        invested: units(invested),
        contributed: units(contributed),
        interest: units(interest),
        tax: units(tax),
        taxYears,
        final: units(balance),
        gain: interest / contributed,
        effectiveRate: principalYears > 0 ? units(interest) / principalYears : 0,
        simpleInterest: units(simpleInterest),
        skipped,
        rows,
    };
}
