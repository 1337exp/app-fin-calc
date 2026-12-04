# app-fin-calc

**English** · [Русский](README.ru.md)

A return calculator on one screen: what money at interest will earn (a deposit, a savings account, a loan), counted by days as a bank does. There is no currency: it does not change the sums, so the page shows only numbers.

![The return calculator](docs/media/main-en.png)

**Stack:** Vue 3 + TypeScript + Vite, the UI on [TaoUI](https://www.npmjs.com/package/@1337exp/taoui) 6, the texts and the memory on [TaoUX](https://www.npmjs.com/package/@1337exp/taoux) (`i18n`, `storage`), the Roboto font. Tests: Vitest.

```bash
npm install
npm run dev          # http://localhost:5195
npm run build        # type check and build into dist/
npm test             # tests
npm run typecheck
npm run screenshot   # the pictures of the README (needs Chrome or Edge)
```

## What it does

- **Income.** Enter the amount, the term (days, months or years), the rate, the start day and the compounding: none, daily, or every 1, 2, 3, 4, 6 or 12 months. You get:
  - the sum at the end of the term;
  - the income and **what it is as a share of the money put in** ("+5 % in a week");
  - the effective rate a year;
  - what the total is made of and how much the compounding added.
- **Goal.** Enter what you want by the end of the term and pick what to find: the amount, the rate or the term. You get the smallest value that reaches the goal, to a cent, to 0.01 % or to a whole term. With the tax on, the goal is counted after the tax.
- **Top-ups and withdrawals.** A regular top-up comes every month or quarter, and one-off operations come on their days; a withdrawal is an amount with a minus. Operations outside the term are not counted, and the page says so.
- **Tax.** The rate and the tax-free amount a year are plain fields. A country preset fills them in and notes what it leaves out. Countries likely for the languages of the browser come first in the list.
  - Russia: 1,000,000 × the highest key rate of the year is tax-free, and from 2027 the rate of the year before. When the rate is not known yet, the rate now is taken, and the page says so.
  - The UK: 22 % instead of 20 % from 6 April 2027.
  - Other presets: Kazakhstan, Ukraine, Germany, the US, Poland, Italy and Spain.
  - The numbers were checked against the news and the tax services of the countries in December 2026.
  - Other interest of the year shares the same tax-free part.
- **Interest calendar.** One row a compounding, or one row a month when the interest is daily or paid at the end. Each row shows the days, the operations, the interest and the balance, with a total under them. "Copy the table" pastes into a spreadsheet as columns.
- **Link and memory.** The calculation lives in the address bar: "Copy the link" gives all of it. The browser remembers the last calculation. A deposit opened "today" opens today again next time.
- Light and dark themes, Russian and English, phones: a bar at the bottom shows the total while the result is out of sight.

![The goal, top-ups and the tax](docs/media/goal.png)

## How it counts

The rule comes from app-fin-view (our project of personal finance), where it was checked to the kopeck against real deposits:

- the interest of a day is on the balance at the start of the day, at the rate over the days of that year (365 or 366);
- money that came in today, and interest added today, earn from tomorrow;
- the interest of a period is kept in calendar-year parts, each rounded to a cent on its own (this is how a bank pays a period across a New Year);
- compounding comes on the same day of the month as the opening; the 31st becomes the last day of a shorter month.

The core in `src/core` has no DOM: days (`day.ts`), the deposit (`deposit.ts`), the tax and its presets (`tax.ts`), and the goal found by halving (`solve.ts`). The tests in `tests/` hold the example of the reference screenshot and six real deposits from app-fin-view. The example is 400,000 at 15 %, monthly, for a year: 5,095.89, 5,160.81, 4,720.76…, 64,301.45 in all.

## Not yet

- Progressive tax scales: a preset takes the usual rate and says so.
- A tax withheld at every payout that lowers what is compounded: here the tax is counted apart from the deposit.
- A rate that changes during the term, and closing early.

## License

MIT, see [LICENSE](LICENSE).

## Us

Homepage: [666.io](https://666.io). If you want to help, suggest an idea or just talk, come by.
