/**
 * What the calculator takes and what it gives back. Dates are days `YYYY-MM-DD` with no time and no zone; money is a plain
 * number in the units of any currency (the currency is never named: it does not change the sums).
 * Что калькулятор принимает и что отдаёт. Даты это дни `YYYY-MM-DD` без времени и зоны; деньги это просто число в единицах
 * любой валюты (валюту мы не называем: на суммы она не влияет).
 */

/** The unit of the term. / Единица срока. */
export type TermUnit = 'day' | 'month' | 'year';

/**
 * How often the interest is added to the deposit: `none` pays it all at the end, `day` every day, the rest every N months
 * counted from the day of opening.
 * Как часто проценты прибавляются ко вкладу: `none` всё в конце, `day` каждый день, остальное раз в N месяцев от дня открытия.
 */
export type Capitalization = 'none' | 'day' | 'month' | 'month2' | 'quarter' | 'month4' | 'half' | 'year';

/** How often a regular top-up comes. / Как часто приходит регулярное пополнение. */
export type RegularEvery = 'month' | 'quarter';

/** One top-up (a plus) or withdrawal (a minus) on a day. / Разовое пополнение (плюс) или снятие (минус) в день. */
export interface Flow {
    id: string;
    date: string;
    amount: number;
}

export interface DepositInput {
    amount: number;
    term: number;
    termUnit: TermUnit;
    /** The day the deposit is opened; interest runs from the next day. / День открытия; проценты идут со следующего дня. */
    opened: string;
    /** Annual rate as a fraction: 0.15 is 15 %. / Годовая ставка долей: 0.15 это 15 %. */
    rate: number;
    capitalization: Capitalization;
    /** A top-up of the same sum every month or quarter, from the day of opening; null for none. / Регулярное пополнение или null. */
    regular: { amount: number; every: RegularEvery } | null;
    flows: Flow[];
    /** Count the personal income tax on interest (Russia). / Учитывать НДФЛ с процентов (Россия). */
    tax: { on: boolean; otherIncome: number };
}

/** One line of the calendar: a capitalization, a payout or a month of accrual. / Строка графика. */
export interface ScheduleRow {
    date: string;
    days: number;
    /** Top-ups minus withdrawals in this period. / Пополнения минус снятия за период. */
    flow: number;
    interest: number;
    balance: number;
}

/** The tax of one calendar year. / Налог одного календарного года. */
export interface TaxYear {
    year: number;
    income: number;
    /** The part that is not taxed: 1 000 000 × the highest key rate of the year. / Необлагаемая часть. */
    free: number;
    tax: number;
    /** The key rate of that year is not known yet: the last known one is used. / Ставка года ещё неизвестна. */
    guessed: boolean;
}

export interface DepositResult {
    opened: string;
    closes: string;
    days: number;
    /** The amount plus every top-up minus every withdrawal. / Сумма плюс пополнения минус снятия. */
    invested: number;
    interest: number;
    tax: number;
    taxYears: TaxYear[];
    final: number;
    /**
     * The yearly growth the deposit really gives, compounding included: what the money would earn at this rate paid once a
     * year. / Годовой рост с учётом капитализации: ставка с выплатой раз в год, дающая тот же доход.
     */
    effectiveRate: number;
    /** The interest the same deposit would give without capitalization. / Проценты без капитализации. */
    simpleInterest: number;
    rows: ScheduleRow[];
}
