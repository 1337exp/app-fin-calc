/**
 * The result of what is typed, counted again on every change: in the goal mode the found value is put into the input first.
 * Результат введённого, пересчитывается на каждое изменение: в режиме цели сначала подставляется подобранное значение.
 */
import { computed, watchEffect } from 'vue';
import { dayNum, isDay, yearOf } from '@/core/day';
import { calculate, closingDay, problemOf, type InputProblem } from '@/core/deposit';
import { solve } from '@/core/solve';
import { presetById } from '@/core/tax';
import type { DepositInput, DepositResult } from '@/core/types';
import { goal, input } from './state';

/** Why there is no result. / Почему нет результата. */
export type Trouble = InputProblem | 'nothing' | 'unreachable' | 'target';

/** The goal mode: what was found, null when the goal cannot be reached. / Режим цели: что подобрано. */
export const solved = computed(() => {
    if (goal.mode !== 'goal' || problemOf(input)) return null;
    return solve(input, goal.solve, goal.target);
});

/** The input the result is counted from. / Ввод, из которого считается результат. */
export const counted = computed<DepositInput | null>(() => (goal.mode === 'goal' ? (solved.value?.input ?? null) : input));

export const result = computed<DepositResult | null>(() => (counted.value ? calculate(counted.value) : null));

export const trouble = computed<Trouble | null>(() => {
    if (result.value) return null;
    const problem = problemOf(input);
    if (problem) return problem;
    if (goal.mode === 'goal') return goal.target > 0 ? 'unreachable' : 'target';
    return 'nothing';
});

/** The year the tax numbers of a preset are for: the closing year of the typed deposit. / Год для чисел пресета: год закрытия. */
export const taxYear = computed(() => {
    if (!isDay(input.opened) || !(input.term >= 1)) return new Date().getFullYear();
    return yearOf(closingDay(dayNum(input.opened), Math.min(input.term, 36_600), input.termUnit));
});

/**
 * While a preset is chosen its numbers follow it (the Russian free part changes with the year); a number typed by hand
 * makes them one's own (the form clears the preset).
 * Пока выбран пресет, числа идут за ним (российская необлагаемая часть меняется с годом); число, набранное руками, делает их своими.
 */
export function keepPresetLive(): void {
    watchEffect(() => {
        const preset = presetById(input.tax.preset);
        if (!preset) return;
        input.tax.rate = preset.rate(taxYear.value);
        input.tax.free = preset.free(taxYear.value).free;
    });
}
