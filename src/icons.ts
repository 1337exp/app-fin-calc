import { registerTaoIcons } from '@1337exp/taoui';

/**
 * Icons of the app for `TaoIcon`: a 24 grid, a 2px stroke, `currentColor`, like the built-in `tao-*` of TaoUI.
 * Иконки приложения для `TaoIcon`: сетка 24, обводка 2px, `currentColor`, как у встроенных `tao-*`.
 */
export function registerAppIcons(): void {
    registerTaoIcons({
        // two links of a chain: a link to this calculation / два звена цепи: ссылка на расчёт
        link: { body: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>' },
        // an arrow back round a circle: start again / стрелка назад по кругу: начать заново
        reset: { body: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v4h4"/>' },
        // a table: copy the calendar / таблица: скопировать график
        table: { body: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 10v10"/>' },
    });
}
