/**
 * What the person typed: the terms of the deposit and the goal mode. The page reads and writes it; the result is counted
 * from it (`calc.ts`), and it is kept in the link and in the browser (`persist.ts`).
 * Что ввёл человек: условия вклада и режим цели. Страница читает и пишет это состояние, результат считается из него (`calc.ts`),
 * а хранится оно в ссылке и в браузере (`persist.ts`).
 */
import { reactive } from 'vue';
import { today } from '@/core/day';
import { sortPresets } from '@/core/tax';
import type { DepositInput, TaxInput } from '@/core/types';

export { today };
export type Mode = 'income' | 'goal';
export type Solve = 'amount' | 'rate' | 'term';

/** The languages of the browser, the likely country of the tax first. / Языки браузера: по ним угадываем страну налога. */
export const browserLanguages = (): readonly string[] => (typeof navigator === 'undefined' ? [] : navigator.languages ?? [navigator.language]);

/** The tax as the likely country has it; off until asked. / Налог вероятной страны; выключен, пока не попросили. */
export function defaultTax(year = new Date().getFullYear()): TaxInput {
    const preset = sortPresets(browserLanguages())[0]!;
    return { on: false, preset: preset.id, rate: preset.rate(year), free: preset.free(year).free, otherIncome: 0 };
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
        tax: defaultTax(),
    };
}

export interface Goal {
    mode: Mode;
    target: number;
    solve: Solve;
}

export const defaultGoal = (): Goal => ({ mode: 'income', target: 500_000, solve: 'amount' });

export const input = reactive<DepositInput>(defaultInput());
export const goal = reactive<Goal>(defaultGoal());

export function reset(): void {
    Object.assign(input, defaultInput());
    Object.assign(goal, defaultGoal());
}
