/**
 * DESIGN STAGE ONLY: a fixed result for the mockup, the example of the reference (400 000 at 15 %, monthly, 12 months from
 * 4 December 2026), counted by days. The real calculation replaces this file.
 * ТОЛЬКО ДЛЯ МАКЕТА: готовый результат примера из референса, посчитанный по дням. Настоящий расчёт заменит этот файл.
 */
import type { DepositResult } from '@/core/types';

const ROWS: [string, number, number, number][] = [
    ['2027-01-04', 31, 5095.89, 405095.89],
    ['2027-02-04', 31, 5160.81, 410256.7],
    ['2027-03-04', 28, 4720.76, 414977.46],
    ['2027-04-04', 31, 5286.7, 420264.16],
    ['2027-05-04', 30, 5181.34, 425445.5],
    ['2027-06-04', 31, 5420.06, 430865.56],
    ['2027-07-04', 30, 5312.04, 436177.6],
    ['2027-08-04', 31, 5556.78, 441734.38],
    ['2027-09-04', 31, 5627.57, 447361.95],
    ['2027-10-04', 30, 5515.42, 452877.37],
    ['2027-11-04', 31, 5769.53, 458646.9],
    ['2027-12-04', 30, 5654.55, 464301.45],
];

export const MOCK_RESULT: DepositResult = {
    opened: '2026-12-04',
    closes: '2027-12-04',
    days: 365,
    invested: 400_000,
    interest: 64_301.45,
    tax: 0,
    taxYears: [{ year: 2027, income: 64_301.45, free: 160_000, tax: 0, guessed: true }],
    final: 464_301.45,
    effectiveRate: 0.1607536,
    simpleInterest: 60_000,
    rows: ROWS.map(([date, days, interest, balance]) => ({ date, days, flow: 0, interest, balance })),
};

/** What the goal mode would find for a target of 500 000. / Что нашёл бы режим цели для 500 000. */
export const MOCK_SOLVED = { amount: 430_755.98, rate: 0.2195, term: 25 };
