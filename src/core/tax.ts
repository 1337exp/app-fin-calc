/**
 * The tax on interest: one rule a calendar year, `rate` of the interest above the `free` part, which this deposit shares with
 * the other interest income of the year. Presets of countries only fill the two numbers in; the person may change them.
 * Налог на проценты: одно правило на календарный год, `rate` от процентов сверх `free`, которую вклад делит с другими процентами
 * года. Пресеты стран только заполняют два числа; человек может их поменять.
 *
 * Not modelled: progressive scales (a preset takes the usual rate and says so in its note), a tax withheld at every payout
 * lowering what is capitalized (here the tax is apart from the deposit, as the Russian one paid the next year).
 * Не моделируется: прогрессивные шкалы (пресет берёт обычную ставку и говорит об этом в пояснении), удержание с каждой выплаты,
 * уменьшающее капитализацию (здесь налог отдельно от вклада, как российский, который платят на следующий год).
 */

/** A cent from a fraction of a cent. / Копейка из долей. */
const roundCent = (x: number): number => Math.sign(x) * Math.round(Math.abs(x) + 1e-9);

/**
 * The tax this deposit adds to a year, in cents: the tax on all the interest of the year minus the tax on the other interest
 * alone. / Налог, который вклад добавляет году, в копейках: налог на все проценты года минус налог на одни другие.
 */
export function taxOfYear(rate: number, free: number, other: number, income: number): number {
    const on = (sum: number): number => roundCent(rate * Math.max(0, sum - free));
    return Math.max(0, on(income + other) - on(other));
}

/**
 * The highest key rate of the Bank of Russia on the 1st of a month of the year (from app-fin-view): 1 000 000 times it is
 * not taxed. 2023: 15 %, 2024 and 2025: 21 %, 2026: 16 %.
 * Наибольшая ключевая ставка ЦБ на 1-е число месяца года (из app-fin-view): миллион, умноженный на неё, не облагается.
 */
export const RU_KEY_RATES: readonly { year: number; rate: number }[] = [
    { year: 2023, rate: 0.15 },
    { year: 2024, rate: 0.21 },
    { year: 2025, rate: 0.21 },
    { year: 2026, rate: 0.16 },
];

/** The key rate of a year; a year after the table takes the last one and is a guess. / Ключевая ставка года; после таблицы догадка. */
export function ruKeyRate(year: number): { rate: number; guessed: boolean } {
    const known = RU_KEY_RATES.find((k) => k.year === year);
    if (known) return { rate: known.rate, guessed: false };
    const before = RU_KEY_RATES.filter((k) => k.year < year).at(-1) ?? RU_KEY_RATES[0]!;
    return { rate: before.rate, guessed: true };
}

export interface TaxPreset {
    /** Lower case, as the note of the preset in the texts: `tax.note.<id>`. / Как пояснение пресета в текстах. */
    id: string;
    /** The region code for the name of the country (`Intl.DisplayNames`) and for guessing it. / Код страны. */
    country: string;
    /** The languages of the people it is likely for. / Языки, для которых он вероятен. */
    langs: readonly string[];
    rate: number;
    /** The free part of a year, and whether it is a guess. / Необлагаемая часть года и догадка ли это. */
    free(year: number): { free: number; guessed: boolean };
}

const fixed = (free: number) => (): { free: number; guessed: boolean } => ({ free, guessed: false });

/**
 * As of December 2026; each one has a note in the texts with what it leaves out.
 * На декабрь 2026; у каждого пояснение в текстах, что он не учитывает.
 */
export const TAX_PRESETS: readonly TaxPreset[] = [
    {
        id: 'ru',
        country: 'RU',
        langs: ['ru'],
        rate: 0.13,
        free(year) {
            const key = ruKeyRate(year);
            return { free: Math.round(1_000_000 * key.rate), guessed: key.guessed };
        },
    },
    { id: 'kz', country: 'KZ', langs: ['kk', 'ru'], rate: 0, free: fixed(0) },
    { id: 'ua', country: 'UA', langs: ['uk'], rate: 0.23, free: fixed(0) },
    { id: 'de', country: 'DE', langs: ['de'], rate: 0.26375, free: fixed(1000) },
    { id: 'gb', country: 'GB', langs: ['en'], rate: 0.2, free: fixed(1000) },
    { id: 'us', country: 'US', langs: ['en'], rate: 0.22, free: fixed(0) },
    { id: 'pl', country: 'PL', langs: ['pl'], rate: 0.19, free: fixed(0) },
    { id: 'it', country: 'IT', langs: ['it'], rate: 0.26, free: fixed(0) },
    { id: 'es', country: 'ES', langs: ['es', 'ca'], rate: 0.19, free: fixed(0) },
];

export const presetById = (id: string): TaxPreset | undefined => TAX_PRESETS.find((p) => p.id === id);

/**
 * The presets with the likely ones first, guessed from the languages of the browser: a language with this country
 * (`en-GB` → GB) comes before a language alone (`en` → GB, US); the order of the languages counts; the rest keep their order.
 * Пресеты, вероятные первыми, по языкам браузера: язык со страной (`en-GB` → GB) раньше одного языка; порядок языков важен.
 */
export function sortPresets(languages: readonly string[], presets: readonly TaxPreset[] = TAX_PRESETS): TaxPreset[] {
    const score = (preset: TaxPreset): number => {
        let best = Infinity;
        languages.forEach((tag, index) => {
            const [lang = '', region = ''] = tag.toLowerCase().split('-');
            if (region.toUpperCase() === preset.country) best = Math.min(best, index * 2);
            else if (preset.langs.includes(lang)) best = Math.min(best, index * 2 + 1);
        });
        return best;
    };
    return presets
        .map((preset, index) => ({ preset, index, score: score(preset) }))
        .sort((a, b) => a.score - b.score || a.index - b.index)
        .map((x) => x.preset);
}
