/**
 * Numbers and dates for people, in the language of the page. Money has no currency sign: the sums are the same in any
 * currency, so the page shows only the number.
 * Числа и даты для людей на языке страницы. У денег нет знака валюты: суммы одинаковы в любой валюте.
 */
import { currentLocale } from '@/i18n';

const tag = (): string => (currentLocale() === 'ru' ? 'ru-RU' : 'en-US');
const MINUS = '−';

function number(value: number, max: number, min = max): string {
    return new Intl.NumberFormat(tag(), { minimumFractionDigits: min, maximumFractionDigits: max }).format(Math.abs(value));
}

/** 405 095,89 / 405,095.89; a minus is a real minus sign. / Деньги с копейками; минус настоящий. */
export function money(value: number): string {
    return `${value < 0 ? MINUS : ''}${number(value, 2)}`;
}

/** Whole units: 405 096. / Целые: 405 096. */
export function whole(value: number): string {
    return `${value < 0 ? MINUS : ''}${number(Math.round(value), 0)}`;
}

/** +5 095,89 for a top-up, −20 000,00 for a withdrawal, an empty string for zero. / Со знаком; ноль пустой. */
export function signed(value: number): string {
    if (value === 0) return '';
    return `${value > 0 ? '+' : MINUS}${number(value, 2)}`;
}

/** A fraction as a percent: 0.16075 → 16,08 %. / Доля процентом. */
export function percent(fraction: number, digits = 2): string {
    return new Intl.NumberFormat(tag(), { style: 'percent', minimumFractionDigits: 0, maximumFractionDigits: digits }).format(fraction);
}

function utc(iso: string): number {
    const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
    return Date.UTC(y, m - 1, d);
}

/** 4 дек. 2027 / Dec 4, 2027 */
export function day(iso: string): string {
    return new Intl.DateTimeFormat(tag(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(utc(iso));
}

/** 04.12.2027 / 12/04/2027: the short form for a table. / Короткая форма для таблицы. */
export function dayShort(iso: string): string {
    return new Intl.DateTimeFormat(tag(), { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(utc(iso));
}

/** A sum in a field: digit groups, cents only when there are any (400 000, 1 250,5). / Сумма в поле: разряды, копейки если есть. */
export function amount(value: number): string {
    return `${value < 0 ? MINUS : ''}${number(value, 2, 0)}`;
}

/** The name of a country in the language of the page: RU → Россия / Russia. / Название страны на языке страницы. */
export function regionName(code: string): string {
    try {
        return new Intl.DisplayNames([tag()], { type: 'region' }).of(code) ?? code;
    } catch {
        return code;
    }
}

/** A plain number in a field, up to four decimals in the way of the language: 26,375. / Простое число в поле: 26,375. */
export function decimal(value: number): string {
    return `${value < 0 ? MINUS : ''}${number(value, 4, 0)}`;
}
