#!/usr/bin/env node
/**
 * Screenshots of the app for the README. The calculations come from links with a fixed opening day, so every run gives the
 * same pictures.
 *
 *   npm run screenshot                                         starts its own dev server on a spare port
 *   SCREENSHOT_URL=http://localhost:5173 npm run screenshot    use a server that is already running
 *
 * While `npm run dev` runs, Vite 8 refuses a second dev server of the same project (a lock): use SCREENSHOT_URL=http://127.0.0.1:5195.
 * Needs Chrome or Edge installed (driven through playwright-core, nothing is downloaded).
 * Output: docs/media/*.png.
 *
 * HOW TO USE (a template: copy it into the project as scripts/screenshot.mjs and fill the marked places):
 *   1. npm i -D playwright-core
 *   2. package.json: "screenshot": "node scripts/screenshot.mjs"
 *   3. Fill in PORT, `open()` (how a clean page is brought to its starting state) and the shots at the bottom.
 *   4. Make the data deterministic: an example drawn in code, or a seeded Math.random (see `seedRandom` below).
 * Real examples: sprite-cutter/scripts/screenshot.mjs (UI, example sheet), pkt-cards/scripts/screenshot.mjs (3D, seeded deal).
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const PORT = 5196;
const VIEWPORT = { width: 1280, height: 900 };

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs', 'media');
mkdirSync(OUT, { recursive: true });

async function waitFor(url, ms = 30000) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        try {
            if ((await fetch(url)).ok) return;
        } catch {
            // not up yet
        }
        await new Promise((r) => setTimeout(r, 300));
    }
    throw new Error(`The dev server did not come up at ${url}`);
}

async function startServer() {
    if (process.env.SCREENSHOT_URL) return { url: process.env.SCREENSHOT_URL, stop() {} };
    const vite = join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
    const child = spawn(process.execPath, [vite, '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
    const url = `http://127.0.0.1:${PORT}`; // vite.config listens on 127.0.0.1 only
    await waitFor(url);
    return { url, stop: () => child.kill() };
}

async function launch() {
    for (const channel of ['chrome', 'msedge']) {
        try {
            return await chromium.launch({ channel });
        } catch {
            // try the next one
        }
    }
    throw new Error('Neither Chrome nor Edge could be launched');
}

const server = await startServer();
const browser = await launch();
try {
    const shot = async (page, name, fullPage = false) => {
        await page.screenshot({ path: join(OUT, `${name}.png`), fullPage });
        console.log(`docs/media/${name}.png`);
    };

    /** A fresh page with clean storage, in a language and a theme, on a calculation given by its link. */
    const open = async (query, { locale = 'ru-RU', scheme = 'dark', viewport = VIEWPORT } = {}) => {
        const context = await browser.newContext({ viewport, deviceScaleFactor: 1, colorScheme: scheme, locale });
        const page = await context.newPage();
        await page.addInitScript(() => localStorage.clear());
        await page.goto(`${server.url}/?${query}`);
        await page.waitForSelector('.result__value');
        await page.waitForTimeout(400);
        return page;
    };

    // the example of the reference: 400 000 at 15 %, monthly, a year / пример из референса
    const REFERENCE = 'a=400000&t=12m&o=2026-12-04&r=15&c=month';

    {
        const page = await open(REFERENCE);
        await shot(page, 'main');
        await page.context().close();
    }
    {
        const page = await open(REFERENCE, { locale: 'en-US', scheme: 'light' });
        await shot(page, 'main-en');
        await page.context().close();
    }
    {
        // the goal: what term gives 500 000 after the tax, with a top-up and a withdrawal
        const page = await open('a=400000&t=12m&o=2026-12-04&r=15&c=month&f=2027-03-01_50000~2027-08-01_-20000&tx=ru&ti=150000&g=500000_term');
        for (const name of [/Пополнения/, /Налог/]) await page.getByRole('button', { name }).click();
        await page.waitForTimeout(500);
        await shot(page, 'goal', true);
        await page.context().close();
    }
    {
        const page = await open(REFERENCE, { viewport: { width: 390, height: 844 } });
        await page.locator('.result').scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        await shot(page, 'phone');
        await page.context().close();
    }
} finally {
    await browser.close();
    server.stop();
}
