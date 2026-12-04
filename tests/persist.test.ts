import { describe, expect, it } from 'vitest';
import { decode, encode } from '@/app/persist';
import { defaultGoal, defaultInput } from '@/app/state';
import type { DepositInput } from '@/core/types';

const strip = (input: DepositInput) => ({ ...input, flows: input.flows.map(({ date, amount }) => ({ date, amount })) });

describe('the link', () => {
    it('gives back what was put in', () => {
        const input: DepositInput = {
            ...defaultInput(),
            amount: 1_250_000.5,
            term: 90,
            termUnit: 'day',
            opened: '2027-01-31',
            rate: 0.1365,
            capitalization: 'quarter',
            regular: { amount: 5000, every: 'quarter' },
            flows: [
                { id: 'a', date: '2027-02-10', amount: 50_000 },
                { id: 'b', date: '2027-03-01', amount: -20_000.25 },
            ],
            tax: { on: true, preset: '', rate: 0.2, free: 1000, otherIncome: 300 },
        };
        const goal = { mode: 'goal' as const, target: 2_000_000, solve: 'rate' as const };
        const back = decode(encode(input, goal))!;
        expect(strip(back.input)).toEqual(strip(input));
        expect(back.goal).toEqual(goal);
        expect(encode(input, goal).get('r')).toBe('13.65');
    });

    it('a preset is said by its name; its numbers come from it', () => {
        const input = { ...defaultInput(), tax: { on: true, preset: 'de', rate: 0.26375, free: 1000, otherIncome: 0 } };
        const p = encode(input, defaultGoal());
        expect(p.get('tx')).toBe('de');
        expect(decode(p)!.input.tax).toMatchObject({ on: true, preset: 'de', rate: 0.26375 });
    });

    it('no calculation in the link, nothing; a broken part falls back to the default', () => {
        expect(decode(new URLSearchParams('x=1'))).toBeNull();
        const back = decode(new URLSearchParams('a=1000&t=zz&r=-5&c=weekly&o=2027-02-30&f=nope'))!;
        const d = defaultInput();
        expect(back.input).toMatchObject({ amount: 1000, term: d.term, rate: d.rate, capitalization: d.capitalization, opened: d.opened, flows: [] });
        expect(back.goal.mode).toBe('income');
    });
});
