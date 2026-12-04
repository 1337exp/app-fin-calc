/**
 * What the person typed: the terms of the deposit and the goal mode. The page reads and writes it; the result is counted
 * from it.
 * Что ввёл человек: условия вклада и режим цели. Страница читает и пишет это состояние, результат считается из него.
 */
import { reactive } from 'vue';
import type { DepositInput } from '@/core/types';

export type Mode = 'income' | 'goal';
export type Solve = 'amount' | 'rate' | 'term';

/** Today as `YYYY-MM-DD` in the local calendar. / Сегодня в местном календаре. */
export function today(): string {
    const now = new Date();
    const pad = (n: number): string => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function defaultInput(): DepositInput {
    return {
        amount: 400_000,
        term: 12,
        termUnit: 'month',
        opened: today(),
        rate: 0.15,
        capitalization: 'month',
        regular: null,
        flows: [],
        tax: { on: false, otherIncome: 0 },
    };
}

export const input = reactive<DepositInput>(defaultInput());

export const goal = reactive({
    mode: 'income' as Mode,
    target: 500_000,
    solve: 'amount' as Solve,
});

export function reset(): void {
    Object.assign(input, defaultInput());
    Object.assign(goal, { mode: 'income', target: 500_000, solve: 'amount' });
}
