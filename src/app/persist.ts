/**
 * The input lives in two places: in the link (so a calculation can be sent and opened as it is) and in the browser (so the
 * page opens with the last one). The link wins when it has a calculation. A remembered deposit opened «today» opens today
 * again, not on the day it was typed; a link keeps its date.
 * Ввод живёт в двух местах: в ссылке (расчёт можно отправить и открыть как есть) и в браузере (страница открывается с последним).
 * Ссылка главнее, если в ней есть расчёт. Запомненный вклад, открытый «сегодня», снова открывается сегодня; ссылка хранит свою дату.
 *
 * The link: `a` amount, `t` term with its unit (`12m`, `90d`, `2y`), `o` opened, `r` rate in percent, `c` capitalization,
 * `rg` a regular top-up (`10000m`, `5000q`), `f` one-off operations (`2027-03-01_50000~2027-06-01_-20000`), `tx` the tax on
 * (a preset `ru`, or numbers of one's own `_13_160000`), `ti` the other interest income, `g` the goal (`500000_amount`).
 * Ссылка: `a` сумма, `t` срок с единицей, `o` дата открытия, `r` ставка в процентах, `c` капитализация, `rg` регулярное
 * пополнение, `f` разовые операции, `tx` налог включён (пресет или свои числа), `ti` другие проценты, `g` цель.
 */
import { createSavedStorage } from '@1337exp/taoux/storage';
import { isDay, today } from '@/core/day';
import { presetById } from '@/core/tax';
import { CAPITALIZATIONS, type Capitalization, type DepositInput, type Flow, type TermUnit } from '@/core/types';
import { defaultGoal, defaultInput, type Goal } from './state';

const UNIT_CODE: Record<TermUnit, string> = { day: 'd', month: 'm', year: 'y' };
const CODE_UNIT: Record<string, TermUnit> = { d: 'day', m: 'month', y: 'year' };
const SOLVES = ['amount', 'rate', 'term'] as const;

/** A number for the link without float noise: 0.15 × 100 is 15, not 15.000000000000002. / Число для ссылки без шума. */
const n = (value: number, digits = 6): string => String(Number(value.toFixed(digits)));
const num = (text: string | null | undefined): number | null => {
    if (text === null || text === undefined || text.trim() === '') return null;
    const value = Number(text);
    return Number.isFinite(value) ? value : null;
};

export function encode(input: DepositInput, goal: Goal): URLSearchParams {
    const p = new URLSearchParams();
    p.set('a', n(input.amount, 2));
    p.set('t', `${input.term}${UNIT_CODE[input.termUnit]}`);
    p.set('o', input.opened);
    p.set('r', n(input.rate * 100));
    p.set('c', input.capitalization);
    if (input.regular) p.set('rg', `${n(input.regular.amount, 2)}${input.regular.every === 'quarter' ? 'q' : 'm'}`);
    if (input.flows.length) p.set('f', input.flows.map((flow) => `${flow.date}_${n(flow.amount, 2)}`).join('~'));
    if (input.tax.on) {
        p.set('tx', input.tax.preset ? input.tax.preset : `_${n(input.tax.rate * 100)}_${n(input.tax.free, 2)}`);
        if (input.tax.otherIncome) p.set('ti', n(input.tax.otherIncome, 2));
    }
    if (goal.mode === 'goal') p.set('g', `${n(goal.target, 2)}_${goal.solve}`);
    return p;
}

let flowId = 0;
/** A new id for an operation row. / Новый id строки операции. */
export const newFlowId = (): string => `f${Date.now().toString(36)}${(flowId++).toString(36)}`;

/** The input of a link; null when the link holds no calculation. What is broken in it falls back to the default. / Ввод из ссылки. */
export function decode(p: URLSearchParams): { input: DepositInput; goal: Goal } | null {
    if (!p.has('a')) return null;
    const input = defaultInput();
    const goal = defaultGoal();
    input.amount = Math.max(0, num(p.get('a')) ?? input.amount);
    const term = /^(\d+)([dmy])$/.exec(p.get('t') ?? '');
    if (term) {
        input.term = Math.max(1, Number(term[1]));
        input.termUnit = CODE_UNIT[term[2]!]!;
    }
    const opened = p.get('o');
    if (isDay(opened)) input.opened = opened;
    const rate = num(p.get('r'));
    if (rate !== null && rate >= 0) input.rate = rate / 100;
    const cap = p.get('c');
    if (CAPITALIZATIONS.includes(cap as Capitalization)) input.capitalization = cap as Capitalization;
    const regular = /^([\d.]+)([mq])$/.exec(p.get('rg') ?? '');
    if (regular) input.regular = { amount: Number(regular[1]), every: regular[2] === 'q' ? 'quarter' : 'month' };
    input.flows = (p.get('f') ?? '').split('~').flatMap((part): Flow[] => {
        const [date, amount] = part.split('_');
        const value = num(amount);
        return isDay(date) && value !== null ? [{ id: newFlowId(), date, amount: value }] : [];
    });
    const tx = p.get('tx');
    if (tx) {
        const preset = presetById(tx);
        const own = /^_([\d.]+)_([\d.]+)$/.exec(tx);
        if (preset) Object.assign(input.tax, { on: true, preset: preset.id, rate: preset.rate(Number(input.opened.slice(0, 4))) });
        else if (own) Object.assign(input.tax, { on: true, preset: '', rate: Number(own[1]) / 100, free: Number(own[2]) });
        input.tax.otherIncome = Math.max(0, num(p.get('ti')) ?? 0);
    }
    const g = /^([\d.]+)_(amount|rate|term)$/.exec(p.get('g') ?? '');
    if (g) Object.assign(goal, { mode: 'goal', target: Number(g[1]), solve: g[2] as (typeof SOLVES)[number] });
    return { input, goal };
}

const storage = createSavedStorage('fincalc.input');

interface Saved {
    v: 1;
    link: string;
    /** The deposit was opened on the day it was typed. / Вклад был открыт в день ввода. */
    openedToday: boolean;
}

export function save(input: DepositInput, goal: Goal): void {
    const saved: Saved = { v: 1, link: encode(input, goal).toString(), openedToday: input.opened === today() };
    storage.write(JSON.stringify(saved));
}

export function forget(): void {
    storage.remove();
}

/** What to open with: the link of the page, else the remembered one, else nothing. / С чем открыться. */
export function load(search: string): { input: DepositInput; goal: Goal } | null {
    const fromLink = decode(new URLSearchParams(search));
    if (fromLink) return fromLink;
    const text = storage.read();
    if (!text) return null;
    try {
        const saved = JSON.parse(text) as Saved;
        const found = saved?.v === 1 ? decode(new URLSearchParams(saved.link)) : null;
        if (found && saved.openedToday) found.input.opened = today();
        return found;
    } catch {
        storage.backupBroken(text);
        return null;
    }
}

/** The link to this calculation from the address of the page. / Ссылка на этот расчёт от адреса страницы. */
export function linkOf(page: string, input: DepositInput, goal: Goal): string {
    return `${page}?${encode(input, goal).toString()}`;
}
