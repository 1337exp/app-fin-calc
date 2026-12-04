/**
 * The calculation against numbers known from outside: the example of the reference screenshot and real deposits as a bank paid
 * them (taken from app-fin-view, where they were checked to the kopeck).
 * Расчёт против чисел, известных снаружи: пример со скриншота референса и настоящие вклады, как их выплатил банк (из app-fin-view).
 */
import { describe, expect, it } from 'vitest';
import { dayNum, fromNum } from '@/core/day';
import { calculate, problemOf } from '@/core/deposit';
import type { DepositInput } from '@/core/types';

const input = (over: Partial<DepositInput> = {}): DepositInput => ({
    amount: 400_000,
    term: 12,
    termUnit: 'month',
    opened: '2026-12-04',
    rate: 0.15,
    capitalization: 'month',
    regular: null,
    flows: [],
    tax: { on: false, preset: '', rate: 0.13, free: 0, otherIncome: 0 },
    ...over,
});
const run = (over: Partial<DepositInput> = {}) => calculate(input(over))!;
const sum = (xs: number[]) => Math.round(xs.reduce((s, x) => s + x * 100, 0)) / 100;

describe('the reference: 400 000 at 15 %, monthly, 12 months', () => {
    const r = run();

    it('gives the interest of each month as the bank calendar', () => {
        expect(r.rows.map((row) => row.interest)).toEqual([
            5095.89, 5160.81, 4720.76, 5286.7, 5181.34, 5420.06, 5312.04, 5556.78, 5627.57, 5515.42, 5769.53, 5654.55,
        ]);
        expect(r.rows.map((row) => row.days)).toEqual([31, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30]);
        expect(r.rows[0]!.date).toBe('2027-01-04');
        expect(r.closes).toBe('2027-12-04');
    });

    it('adds up: 64 301.45 of interest, 464 301.45 at the end', () => {
        expect(r.interest).toBe(64_301.45);
        expect(r.final).toBe(464_301.45);
        expect(r.rows.at(-1)!.balance).toBe(r.final);
        expect(sum(r.rows.map((row) => row.interest))).toBe(r.interest);
        expect(r.days).toBe(365);
    });

    it('says the gain on the money and the effective rate', () => {
        expect(r.gain).toBeCloseTo(64_301.45 / 400_000, 10);
        expect(r.effectiveRate).toBeCloseTo(64_301.45 / 400_000, 10);
        expect(r.contributed).toBe(400_000);
    });

    it('capitalization adds to the simple interest, and a rarer one adds less', () => {
        expect(r.simpleInterest).toBe(60_000);
        const quarterly = run({ capitalization: 'quarter' });
        const daily = run({ capitalization: 'day' });
        expect(run({ capitalization: 'none' }).interest).toBe(60_000);
        expect(quarterly.interest).toBeLessThan(r.interest);
        expect(quarterly.interest).toBeGreaterThan(60_000);
        expect(daily.interest).toBeGreaterThan(r.interest);
        expect(quarterly.rows).toHaveLength(4);
    });
});

// Real deposits, interest at the end, as the bank showed them (app-fin-view, tests/bank.test.ts).
// Настоящие вклады, проценты в конце, как их показал банк.
const BANK = [
    { amount: 130_000, rate: 0.1365, term: 95, close: '2027-02-11', income: 4_618.56 },
    { amount: 100_000, rate: 0.135, term: 90, close: '2027-01-21', income: 3_328.76 },
    { amount: 200_000, rate: 0.135, term: 90, close: '2027-01-17', income: 6_657.53 },
    { amount: 350_000, rate: 0.135, term: 90, close: '2027-01-10', income: 11_650.68 },
    { amount: 100_000, rate: 0.14, term: 90, close: '2026-12-28', income: 3_452.05 },
    { amount: 350_000, rate: 0.14, term: 90, close: '2026-12-21', income: 12_082.19 },
];

describe('deposits as the bank paid them', () => {
    for (const b of BANK) {
        it(`${b.amount} at ${b.rate * 100} % for ${b.term} days to ${b.close}: ${b.income}`, () => {
            const opened = fromNum(dayNum(b.close) - b.term);
            const r = run({ amount: b.amount, rate: b.rate, term: b.term, termUnit: 'day', opened, capitalization: 'none' });
            expect(r.interest).toBe(b.income);
            expect(r.closes).toBe(b.close);
            expect(r.final).toBe(Math.round((b.amount + b.income) * 100) / 100);
        });
    }
});

describe('top-ups and withdrawals (1 000 000 at 18 % for 181 days from 2026-01-10, app-fin-view)', () => {
    const base = { amount: 1_000_000, rate: 0.18, term: 181, termUnit: 'day' as const, opened: '2026-01-10', capitalization: 'none' as const };

    it('plain', () => {
        expect(run(base).interest).toBe(89_260.27);
    });

    it('a top-up earns from the next day', () => {
        const r = run({ ...base, flows: [{ id: '1', date: '2026-02-09', amount: 100_000 }] });
        expect(r.interest).toBe(96_706.85);
        expect(r.final).toBe(1_100_000 + 96_706.85);
        expect(r.contributed).toBe(1_100_000);
        expect(r.invested).toBe(1_100_000);
    });

    it('a withdrawal earns on the rest', () => {
        const r = run({ ...base, flows: [{ id: '1', date: '2026-02-09', amount: -200_000 }] });
        expect(r.interest).toBe(74_367.12);
        expect(r.invested).toBe(800_000);
        expect(r.contributed).toBe(1_000_000);
    });

    it('a withdrawal takes no more than there is', () => {
        const r = run({ ...base, flows: [{ id: '1', date: '2026-02-09', amount: -5_000_000 }] });
        expect(r.rows.find((row) => row.flow !== 0)!.flow).toBe(-1_000_000);
        // the 30 days before it still earned / 30 дней до снятия всё равно заработали
        expect(r.final).toBe(r.interest);
        expect(r.interest).toBe(Math.round(100_000_000 * 0.18 * 30 / 365) / 100);
    });

    it('operations outside the term are not counted, and said', () => {
        const r = run({ ...base, flows: [{ id: '1', date: '2025-12-31', amount: 5 }, { id: '2', date: '2026-07-10', amount: 5 }] });
        expect(r.interest).toBe(89_260.27);
        expect(r.skipped).toBe(2);
    });

    it('the row of a month shows its flow', () => {
        const r = run({ ...base, flows: [{ id: '1', date: '2026-02-09', amount: 100_000 }] });
        expect(r.rows.map((row) => row.flow)).toEqual([100_000, 0, 0, 0, 0, 0]);
        expect(sum(r.rows.map((row) => row.interest))).toBe(r.interest);
    });
});

describe('the rules of days', () => {
    it('daily capitalization: every day is rounded and earns from the next one', () => {
        const r = run({ amount: 24_000, rate: 0.12, term: 3, termUnit: 'day', opened: '2026-03-01', capitalization: 'day' });
        const day1 = Math.round(2_400_000 * 0.12 / 365);
        const day2 = Math.round((2_400_000 + day1) * 0.12 / 365);
        const day3 = Math.round((2_400_000 + day1 + day2) * 0.12 / 365);
        expect(Math.round(r.interest * 100)).toBe(day1 + day2 + day3);
    });

    it('a leap year has 366 days, and a period over the New Year is rounded by years', () => {
        const r = run({ amount: 100_000, rate: 0.1, term: 1, termUnit: 'year', opened: '2027-07-01', capitalization: 'none' });
        // 183 days of 2027 over 365 and 183 days of 2028 over 366 / 183 дня 2027 из 365 и 183 дня 2028 из 366
        expect(r.interest).toBe((Math.round(100_000_00 * 0.1 * 183 / 365) + Math.round(100_000_00 * 0.1 * 183 / 366)) / 100);
        expect(r.days).toBe(366);
    });

    it('the 31st becomes the last day of a short month, and comes back', () => {
        const r = run({ opened: '2027-01-31', term: 3 });
        expect(r.rows.map((row) => row.date)).toEqual(['2027-02-28', '2027-03-31', '2027-04-30']);
    });

    it('a regular top-up comes every month from the opening, not on the closing day', () => {
        const r = run({ regular: { amount: 10_000, every: 'month' } });
        expect(r.contributed).toBe(400_000 + 11 * 10_000);
        expect(r.rows.filter((row) => row.flow === 10_000)).toHaveLength(11);
        const q = run({ regular: { amount: 10_000, every: 'quarter' } });
        expect(q.contributed).toBe(400_000 + 3 * 10_000);
    });

    it('what cannot be counted', () => {
        expect(problemOf(input({ term: 0 }))).toBe('term');
        expect(problemOf(input({ term: 101, termUnit: 'year' }))).toBe('term');
        expect(problemOf(input({ rate: -0.01 }))).toBe('rate');
        expect(problemOf(input({ amount: Number.NaN }))).toBe('amount');
        expect(problemOf(input({ opened: '2026-02-30' }))).toBe('date');
        expect(calculate(input({ amount: 0 }))).toBeNull();
        expect(calculate(input({ amount: 0, flows: [{ id: '1', date: '2026-12-04', amount: 1000 }] }))!.contributed).toBe(1000);
    });
});
