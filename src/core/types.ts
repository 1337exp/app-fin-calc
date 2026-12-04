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

export const CAPITALIZATIONS: readonly Capitalization[] = ['none', 'day', 'month', 'month2', 'quarter', 'month4', 'half', 'year'];

/** How often a regular top-up comes. / Как часто приходит регулярное пополнение. */
export type RegularEvery = 'month' | 'quarter';

/** One top-up (a plus) or withdrawal (a minus) on a day. / Разовое пополнение (плюс) или снятие (минус) в день. */
export interface Flow {
    id: string;
    date: string;
    amount: number;
}

/**
 * The tax on interest, the same rule each calendar year: `rate` of what is above `free`. The other interest income of the
 * year (other deposits, accounts) shares the same `free` part. A preset only fills these numbers in.
 * Налог на проценты, одно правило на каждый календарный год: `rate` от того, что выше `free`. Другие проценты года (другие
 * вклады, счета) делят ту же необлагаемую часть. Пресет только заполняет эти числа.
 */
export interface TaxInput {
    on: boolean;
    /** The id of the preset the numbers came from, '' for numbers of one's own. / Пресет, из которого числа; '' свои. */
    preset: string;
    /** A fraction: 0.13 is 13 %. / Доля. */
    rate: number;
    /** Interest a year that is not taxed. / Проценты за год без налога. */
    free: number;
    otherIncome: number;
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
    tax: TaxInput;
}

/** One line of the calendar: a capitalization, a payout or a month of accrual. / Строка графика. */
export interface ScheduleRow {
    date: string;
    days: number;
    /** Top-ups minus withdrawals in this period. / Пополнения минус снятия за период. */
    flow: number;
    interest: number;
    /** What the deposit holds at the end of the row, the interest earned so far included. / Сколько во вкладе к концу строки. */
    balance: number;
}

/** The tax of one calendar year. / Налог одного календарного года. */
export interface TaxYear {
    year: number;
    /** Interest of this deposit paid or added that year. / Проценты этого вклада, выплаченные или добавленные в этом году. */
    income: number;
    tax: number;
}

export interface DepositResult {
    opened: string;
    closes: string;
    days: number;
    /** The amount plus every top-up minus every withdrawal. / Сумма плюс пополнения минус снятия. */
    invested: number;
    /** The amount plus every top-up: the money that was put in. / Сумма плюс пополнения: сколько денег вложено. */
    contributed: number;
    interest: number;
    tax: number;
    taxYears: TaxYear[];
    final: number;
    /** Interest over what was put in: 0.05 is +5 % to one's money. / Проценты к вложенному: 0.05 это +5 % к своим деньгам. */
    gain: number;
    /**
     * The rate a year the deposit really gives on the money put in, compounding included: the interest over the money that
     * lay in the deposit, day by day, as a share of a year.
     * Ставка в год, которую вклад реально даёт на вложенное, с капитализацией: проценты к деньгам, пролежавшим во вкладе, день за днём.
     */
    effectiveRate: number;
    /** The interest the same deposit would give without capitalization. / Проценты без капитализации. */
    simpleInterest: number;
    /** One-off operations outside the term (before the opening or on and after the closing): not counted. / Вне срока, не учтены. */
    skipped: number;
    rows: ScheduleRow[];
}
