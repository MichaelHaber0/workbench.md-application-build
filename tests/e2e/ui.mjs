// What a person can do, and nothing else: buttons, fields, keys and mouse on the finished app. Results are read from the screen or from the saved file.
import { existsSync, readFileSync, readdirSync } from 'node:fs'; import path from 'node:path'; import { wait } from './launch.mjs';
const rx = s => (s instanceof RegExp ? s : new RegExp('^\\s*' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i'));
export function ui(page, user, easy = false) {
  page.setDefaultTimeout(9000); const U = {
    page, wait,
    right: page.locator('aside.right'), left: page.locator('aside.left'), bottom: page.locator('.bottom'), dlg: page.locator('.dlg'),
    async ready(ms = 60000) { await page.waitForSelector('.vp canvas, .flat', { timeout: ms }); await page.waitForFunction(() => !document.querySelector('.busy, .loading'), null, { timeout: ms }); await wait(400); /* A new profile starts in the easy view. These checks go through every tool, so they press “All tools” like a person would. */ if (!easy) { const b = page.locator('#a-easy', { hasText: 'All tools' }); if (await b.count()) { await b.click(); await wait(200); } } },
    btn: (name, scope = page) => scope.getByRole('button', { name: typeof name === 'string' ? rx(name) : name }).first(),
    async click(name, scope = page) { const b = U.btn(name, scope); await b.scrollIntoViewIfNeeded({ timeout: 6000 }).catch(() => {}); await b.click({ timeout: 8000 }); await wait(120); },
    async rail(name) { if (!(await page.locator('.rail button.on', { hasText: name }).count())) await page.locator('.rail button', { hasText: name }).click(); await wait(250); },
    async view(name) { await page.locator('.vbar button', { hasText: rx(name) }).first().click(); await wait(300); },
    async tab(name) { if (!(await page.locator('.bottom [role=tab][aria-selected=true]', { hasText: name }).count())) await page.locator('.bottom [role=tab]', { hasText: name }).click(); await wait(300); },
    async add(name, times = 1) { await U.rail('Parts'); const f = U.left.locator('input[type=search]'); await f.fill(name); await wait(350); const b = U.btn(`Add ${name}`, U.left); for (let k = 0; k < times; k++) { await b.click({ timeout: 8000 }); await wait(500); } await f.fill(''); },
    async pick(name, more = false) { await U.rail('This project'); const f = U.left.locator('input[type=search]'); await f.fill(name); await wait(200); await U.left.locator('.tree .tn', { hasText: rx(name) }).first().click({ modifiers: more ? ['Control'] : [], timeout: 8000 }); await f.fill(''); /* a person's click leaves the keyboard on the row, not in the search box */ await page.evaluate(() => document.activeElement?.blur()); await wait(250); },
    async port(scope, name) { const l = scope.locator('ul.ports li button'); const n = await l.count(); for (let k = 0; k < n; k++) { const t = await l.nth(k).evaluate(e => e.firstChild?.textContent ?? ''); if (rx(name).test(t)) { await l.nth(k).scrollIntoViewIfNeeded(); await l.nth(k).click(); await wait(200); return; } } throw new Error(`No port ${name}. There is: ${(await l.allInnerTexts()).join(' | ').slice(0, 400)}`); },
    async connect(a, pa, b, pb) { await U.key('Escape'); await U.pick(a); await U.key('c'); await wait(150); await U.port(U.right, pa); await U.right.getByLabel('Part to connect to').selectOption({ label: b }); await wait(150); await U.port(U.right, pb); await wait(250); },
    async open(title, scope = U.right) { const h = scope.locator('.sec > h3 > button', { hasText: title }).first(); await h.scrollIntoViewIfNeeded(); if ((await h.getAttribute('aria-expanded')) !== 'true') await h.click(); await wait(200); },
    async key(k, n = 1) { await page.evaluate(() => { if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) document.activeElement.blur(); }); for (let i = 0; i < n; i++) { await page.keyboard.press(k); await wait(70); } },
    async field(label, value, scope = U.right) { const f = scope.locator('input:not([type=range]):not([type=checkbox]), textarea').and(page.getByLabel(new RegExp('^' + label.replace(/[()]/g, '\\$&') + '(,|$)'))).first(); await f.scrollIntoViewIfNeeded(); await f.fill(String(value)); await f.press('Enter'); await wait(300); },
    async reading(label, scope = U.right) { const r = scope.locator('.reads li', { has: page.locator('span', { hasText: rx(label) }) }).first(); return (await r.locator('b').innerText({ timeout: 6000 })).replace(/\s+/g, ' ').trim(); },
    async pickOption(label, option, scope = U.right) { const f = scope.getByLabel(label, { exact: true }).first(); await f.scrollIntoViewIfNeeded(); await f.selectOption({ label: option }); await wait(300); },
    toast: async () => (await page.locator('.toast').allInnerTexts()).join(' | ').replace(/\s+/g, ' '),
    text: async (l = page.locator('body')) => (await l.innerText()).replace(/\s+/g, ' '),
    async saveCopy(name, device = false) { await U.rail('Projects'); await U.click('Save a copy', U.left); await wait(250); await U.dlg.locator('input[type=text]').first().fill(name); if (device) await U.dlg.getByLabel('Keep it as a device to take apart').check(); await U.click(device ? 'Save as a device' : 'Save the copy', U.dlg); await page.waitForSelector('.dlg', { state: 'detached' }); await wait(700); },
    /** The project as it was written to disk by the app itself. */
    file(name) { const d = path.join(user, 'projects'); if (!existsSync(d)) return null; for (const f of readdirSync(d)) { if (!f.endsWith('.workbench.json')) continue; const j = JSON.parse(readFileSync(path.join(d, f), 'utf8')); if (j.name === name) return { ...j, path: path.join(d, f) }; } return null; },
    async saved(name, ms = 8000) { await page.waitForFunction(() => /Saved/.test(document.querySelector('.proj')?.textContent ?? ''), null, { timeout: ms }).catch(() => {}); await wait(200); return U.file(name); },
    /** The view is drawn with fewer pixels while it moves on a slow machine. A picture waits until it stands still and sharp. */
    async shot(file) { await page.waitForFunction(() => { const c = document.querySelector('.vp canvas'); return !c || !c.clientWidth || c.width >= c.clientWidth * 0.98; }, null, { timeout: 15000 }).catch(() => {}); await wait(150); await page.screenshot({ path: file, timeout: 40000 }); },
  }; return U;
}
