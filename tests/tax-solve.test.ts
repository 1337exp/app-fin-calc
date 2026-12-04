import { describe, expect, it } from 'vitest';
import { calculate } from '@/core/deposit';
import { kept, solve } from '@/core/solve';
import { presetById, ruKeyRate, ruKeyYear, sortPresets, taxOfYear } from '@/core/tax';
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

describe('tax', () => {
    it('is the rate of what is above the free part, which the other income shares', () => {
        expect(taxOfYear(0.13, 160_000_00, 0, 200_000_00)).toBe(5_200_00);
        expect(taxOfYear(0.13, 160_000_00, 0, 100_000_00)).toBe(0);
        // the other income took 150 000 of the free part: 90 000 of this deposit is taxed
        expect(taxOfYear(0.13, 160_000_00, 150_000_00, 100_000_00)).toBe(11_700_00);
        expect(taxOfYear(0.13, 160_000_00, 300_000_00, 100_000_00)).toBe(13_000_00);
    });

    it('is counted by the year the interest is paid or added', () => {
        const tax = { on: true, preset: '', rate: 0.13, free: 10_000, otherIncome: 0 };
        const r = calculate(input({ amount: 1_000_000, opened: '2026-07-01', tax }))!;
        expect(r.taxYears.map((y) => y.year)).toEqual([2026, 2027]);
        expect(Math.round(r.taxYears.reduce((s, y) => s + y.income, 0) * 100) / 100).toBe(r.interest);
        for (const y of r.taxYears) expect(y.tax).toBeCloseTo(Math.max(0, y.income - 10_000) * 0.13, 2);
        expect(kept(input({ amount: 1_000_000, opened: '2026-07-01', tax }))).toBeCloseTo(r.final - r.tax, 6);
        const none = calculate(input({ capitalization: 'none', tax }))!;
        expect(none.taxYears.map((y) => y.year)).toEqual([2027]);
    });

    it('Russia: 1 000 000 × the key rate of the year, from 2027 of the year before; a year not known yet takes the rate now', () => {
        const ru = presetById('ru')!;
        expect(ru.free(2026)).toEqual({ free: 160_000, guessed: false });
        expect(ru.free(2024)).toEqual({ free: 210_000, guessed: false });
        expect(ru.free(2027)).toEqual({ free: 160_000, guessed: false });
        expect(ru.free(2028)).toEqual({ free: 140_000, guessed: true });
        expect(ruKeyRate(2027).guessed).toBe(true);
        expect(ruKeyYear(2026)).toBe(2026);
        expect(ruKeyYear(2027)).toBe(2026);
    });

    it('the UK: 22 % from the tax year of April 2027', () => {
        const gb = presetById('gb')!;
        expect([gb.rate(2026), gb.rate(2027)]).toEqual([0.2, 0.22]);
    });

    it('the presets likely for the browser come first', () => {
        const ids = (langs: string[]) => sortPresets(langs).map((p) => p.id);
        expect(ids(['ru-RU', 'en']).slice(0, 2)).toEqual(['ru', 'kz']);
        expect(ids(['ru-KZ', 'ru']).slice(0, 2)).toEqual(['kz', 'ru']);
        expect(ids(['en-GB', 'en']).slice(0, 2)).toEqual(['gb', 'us']);
        expect(ids(['en-US']).slice(0, 2)).toEqual(['us', 'gb']);
        expect(ids(['de-DE'])[0]).toBe('de');
        expect(ids([])).toEqual(sortPresets([]).map((p) => p.id));
        expect(ids(['xx']).length).toBe(ids(['ru']).length);
    });
});

describe('the goal', () => {
    const target = 500_000;

    it('finds the smallest amount, to a cent', () => {
        const found = solve(input(), 'amount', target)!;
        expect(kept(found.input)!).toBeGreaterThanOrEqual(target);
        expect(kept({ ...found.input, amount: found.value - 0.01 })!).toBeLessThan(target);
        expect(found.value).toBeCloseTo(430_756, -1);
    });

    it('finds the smallest rate, to 0.01 %', () => {
        const found = solve(input(), 'rate', target)!;
        expect(kept(found.input)!).toBeGreaterThanOrEqual(target);
        expect(kept({ ...found.input, rate: found.value - 0.0001 })!).toBeLessThan(target);
        expect(Math.round(found.value * 10_000)).toBe(found.value * 10_000);
    });

    it('finds the shortest term in its unit', () => {
        const found = solve(input(), 'term', target)!;
        expect(kept(found.input)!).toBeGreaterThanOrEqual(target);
        expect(kept({ ...found.input, term: found.value - 1 })!).toBeLessThan(target);
        expect(found.value).toBe(18);
    });

    it('counts the goal after the tax when the tax is on', () => {
        const tax = { on: true, preset: '', rate: 0.13, free: 0, otherIncome: 0 };
        const plain = solve(input(), 'amount', target)!.value;
        const taxed = solve(input({ tax }), 'amount', target)!.value;
        expect(taxed).toBeGreaterThan(plain);
    });

    it('says when it cannot be reached', () => {
        expect(solve(input({ rate: 0 }), 'term', target)).toBeNull();
        expect(solve(input(), 'term', 1e15)).toBeNull();
        expect(solve(input(), 'amount', 0)).toBeNull();
        expect(solve(input({ amount: 600_000 }), 'rate', target)!.value).toBe(0);
    });
});
