// Shared by every gate: records what was seen, not what was hoped for. One JSON file per gate and target, tied to the build that was tested.
import { mkdirSync, writeFileSync } from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { ROOT, buildId } from '../../scripts/build-id.mjs'; import { WIN, launch, profile, wait } from '../e2e/launch.mjs'; import { ui } from '../e2e/ui.mjs';
export { ROOT, WIN, wait, profile };
/** Results can be published. Account names, home folders and the computer's name are taken out of everything that is printed or kept. */
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), HOST = os.hostname(); export const scrub = s => { let t = String(s).replaceAll(ROOT, '(project)').replaceAll(ROOT.replaceAll('\\', '/'), '(project)').replace(/([A-Z]:[\\/]+Users[\\/]+)(?!Public\b)[^\\/"'<>|:*?\r\n]+/gi, '$1(name)'); if (WIN && HOST.length > 2) t = t.replace(new RegExp(esc(HOST), 'gi'), '(computer)'); return t; };
const clean = v => (typeof v === 'string' ? scrub(v) : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v), say = s => console.log(scrub(s));
export const num = s => { const m = String(s).replace(/−/g, '-').match(/(-?\d[\d,]*\.?\d*(?:e-?\d+)?)\s*(p|n|µ|m|k|M)?(V|A|W|Ω|J|Wh|Ah|h|s|m|g|N|Hz|°|%|rpm|lx|°C|K|Pa)?/); if (!m) return NaN; return parseFloat(m[1].replace(/,/g, '')) * ({ p: 1e-12, n: 1e-9, µ: 1e-6, m: 1e-3, k: 1e3, M: 1e6 }[m[2]] ?? 1); };
export function gate(id, target, o = {}) {
  const out = path.join(ROOT, 'evidence', o.dir ?? 'gates', target); mkdirSync(path.join(out, 'shots'), { recursive: true }); const R = { gate: id, target, build: buildId(), at: new Date().toISOString(), checks: [], shots: [], notes: [] }; const open = [];
  const G = {
    R, target,
    ok(name, pass, seen = '') { R.checks.push({ name, pass: !!pass, seen: typeof seen === 'string' ? seen.slice(0, 600) : seen }); say(`${pass ? '  ok  ' : ' FAIL '} ${id} ${name}${seen !== '' ? '  [' + (typeof seen === 'string' ? seen : JSON.stringify(seen)).slice(0, 220) + ']' : ''}`); return !!pass; },
    near: (name, a, b, tol) => G.ok(name, Math.abs(a - b) <= tol, { seen: a, expected: b, within: tol }), note(s) { R.notes.push(s); say(`  --   ${s}`); },
    async app(user = profile(id.toLowerCase()), opt = {}) { const a = await launch({ target, user, ...opt }), u = ui(a.page, user, opt.easy); open.push(a); await u.ready(); return { a, u, page: a.page, user, done: async () => { open.splice(open.indexOf(a), 1); const e = a.errors.splice(0), q = a.requests.slice(); G.ok('No errors in the app log', !e.length, e.join(' / ')); G.ok('No request left the program', !q.length, q.join(' / ')); return a.close(); } }; },
    async shot(u, name) { const f = path.join(out, 'shots', `${id}-${name}.png`); await u.shot(f); R.shots.push(path.relative(ROOT, f).replaceAll('\\', '/')); },
    async run(fn) { const t = Date.now(); try { await fn(G); } catch (e) { G.ok('The journey ran to its end', false, String(e.stack ?? e).slice(0, 900)); for (const a of open) await a.page.screenshot({ path: path.join(out, 'shots', `${id}-stopped.png`), timeout: 20000 }).catch(e => console.log('no picture: ' + String(e).slice(0, 120))); } for (const a of open.splice(0)) { if (a.errors.length) G.ok('No errors in the app log', false, a.errors.join(' / ')); await a.close().catch(() => {}); } R.seconds = +((Date.now() - t) / 1000).toFixed(1); R.pass = R.checks.length > 0 && R.checks.every(c => c.pass); writeFileSync(path.join(out, `${id}.json`), JSON.stringify(clean(R), null, 1)); console.log(`${R.pass ? 'PASS' : 'FAIL'} ${id} (${target}) ${R.checks.filter(c => c.pass).length}/${R.checks.length} in ${R.seconds} s`); return R; },
  }; return G;
}
/** What is joined to what in a saved file, without positions, colours or time. */
export const graphOf = p => JSON.stringify({ i: Object.values(p.instances).map(i => [i.id, i.def, i.place, !!i.used, !!i.retired]).sort(), c: Object.values(p.connections).map(c => [c.id, !!c.on, c.kind]).sort(), j: Object.values(p.joints ?? {}).map(j => [j.id, !!j.on]).sort() });
export const byName = (p, n) => Object.values(p.instances).find(i => i.name === n);
export const probe = async (u, arm, part, term) => { await u.bottom.getByLabel(`${arm} probe, part`).selectOption({ label: part }); await wait(150); const t = u.bottom.getByLabel(`${arm} probe, terminal`), o = (await t.locator('option').allInnerTexts()).find(x => term.test(x)); await t.selectOption({ label: o }); await wait(400); };
export const lcd = async u => u.text(u.bottom.locator('.lcd, output').first());
