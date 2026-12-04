import { createI18n, type MessageArgs, type Paths } from '@1337exp/taoux/i18n';
import { FALLBACK_LOCALE, LOCALES, type LocaleCode } from './locales';
import type ru from './locales/ru';

export type MessageKey = Paths<typeof ru>;
export type { MessageArgs };
export { LOCALES, LOCALE_CODES, LOCALE_NAMES, type LocaleCode } from './locales';

/**
 * Our texts. The language itself is chosen and saved by `createKitPrefs` of TaoUI (in `App.vue`); here it is only applied.
 * Наши тексты. Сам язык выбирает и сохраняет `createKitPrefs` из TaoUI; здесь он только применяется.
 */
const i18n = createI18n<typeof LOCALES, MessageKey>({ locales: LOCALES, fallback: FALLBACK_LOCALE, storageKey: 'fincalc.locale' });

export const { translate, useI18n, isLocaleCode } = i18n;

export function applyLocale(code: string): void {
    i18n.applyLocale(isLocaleCode(code) ? code : FALLBACK_LOCALE);
}

export const currentLocale = (): LocaleCode => i18n.current.value;

type PluralKey = 'day' | 'period';

/**
 * A count with the right word form of the language: «5 дней», «1 day». The forms are `plural.<key>.<one|few|many|other>`.
 * Число с нужной формой слова: «5 дней», «1 day». Формы лежат в `plural.<key>.<one|few|many|other>`.
 */
export function plural(key: PluralKey, count: number, shown: string = String(count)): string {
    const code = currentLocale();
    const form = new Intl.PluralRules(code).select(count);
    const pick = form === 'one' || form === 'few' || form === 'many' ? form : 'other';
    return translate(code, `plural.${key}.${pick}`, [shown]);
}
