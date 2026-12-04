/**
 * The goal mode: what amount, rate or term gives a sum at the end (after the tax, when the tax is on). The sum grows with each
 * of them, so a halving search finds the smallest one that reaches the goal.
 * Режим цели: какая сумма, ставка или срок дают сумму в конце (после налога, если налог включён). Сумма растёт с каждым из них,
 * поэтому поиск делением пополам находит наименьшее значение, достигающее цели.
 */
import { calculate, closingDay, MAX_DAYS } from './deposit';
import { dayNum, isDay } from './day';
import type { DepositInput } from './types';

export type SolveFor = 'amount' | 'rate' | 'term';

/** What the deposit leaves: the sum at the end, minus the tax when it is on. / Что остаётся: сумма в конце минус налог. */
export function kept(input: DepositInput): number | null {
    const result = calculate(input, { bare: true });
    return result ? result.final - result.tax : null;
}

/** The smallest x in [lo, hi] with `reaches(x)`, to `precision`, when `reaches(hi)`. / Наименьшее x, достигающее цели. */
function search(lo: number, hi: number, precision: number, reaches: (x: number) => boolean): number {
    for (let i = 0; i < 200 && hi - lo > precision; i++) {
        const mid = (lo + hi) / 2;
        if (reaches(mid)) hi = mid;
        else lo = mid;
    }
    return hi;
}

/**
 * The value that reaches `target`, rounded up to what the field shows (a cent, 0.01 %, a whole term), and the input with it;
 * null when no value reaches it (no interest at all, or more than a hundred years).
 * Значение, достигающее `target`, округлённое вверх до того, что показывает поле, и ввод с ним; null, если цель недостижима.
 */
export function solve(input: DepositInput, what: SolveFor, target: number): { value: number; input: DepositInput } | null {
    if (!(target > 0) || !isDay(input.opened)) return null;
    const reaches = (over: Partial<DepositInput>): boolean => (kept({ ...input, ...over }) ?? -Infinity) >= target - 1e-9;
    const done = (over: Partial<DepositInput>, value: number) => (reaches(over) ? { value, input: { ...input, ...over } } : null);

    if (what === 'amount') {
        if (reaches({ amount: 0 })) return done({ amount: 0 }, 0);
        let hi = Math.max(1, target);
        for (let i = 0; i < 60 && !reaches({ amount: hi }); i++) hi *= 2;
        if (!reaches({ amount: hi })) return null;
        const amount = Math.ceil(search(0, hi, 0.001, (x) => reaches({ amount: x })) * 100 - 1e-6) / 100;
        return done({ amount }, amount);
    }

    if (what === 'rate') {
        if (reaches({ rate: 0 })) return done({ rate: 0 }, 0);
        const MAX_RATE = 100; // 10 000 % a year / 10 000 % годовых
        if (!reaches({ rate: MAX_RATE })) return null;
        // up to 0.01 %, the step the field shows / до 0,01 %, шаг поля
        const rate = Math.ceil(search(0, MAX_RATE, 1e-7, (x) => reaches({ rate: x })) * 10_000 - 1e-6) / 10_000;
        return done({ rate }, rate);
    }

    const opened = dayNum(input.opened);
    // the longest term in this unit within a hundred years / самый длинный срок в этой единице в пределах ста лет
    let max = input.termUnit === 'day' ? MAX_DAYS : input.termUnit === 'month' ? 1200 : 100;
    while (closingDay(opened, max, input.termUnit) - opened > MAX_DAYS) max--;
    if (!reaches({ term: max })) return null;
    let lo = 0;
    let hi = max;
    while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (reaches({ term: mid })) hi = mid;
        else lo = mid;
    }
    return done({ term: hi }, hi);
}
