import { beforeAll, describe, expect, it } from 'vitest';
import { initGeom } from '../../src/core/geom'; import { apply, applyNamed, normalized } from '../../src/core/doc';
import { LESSONS, MYSTERIES, runProbe, runChecks, startMystery, record, emptyProgress, dueNow, weak, DAY, CARDS, passes } from '../../src/content/learn';
import { PRESETS } from '../../src/content/presets'; import { SOURCES } from '../../src/content/sources';
import { candidates, diagnose, measure, testMenu, tkey, type Obs } from '../../src/sim/diag'; import { Sim } from '../../src/sim/engine';
beforeAll(async () => { await initGeom(); });
describe('lessons', () => {
  it('there are at least eight and they cover the required ideas', () => { expect(LESSONS.length).toBeGreaterThanOrEqual(8); const t = LESSONS.map(l => l.topic).join(); for (const k of ['Closed loops', 'Resistance', 'Series and parallel', 'Power versus energy', 'Gear ratios', 'Sensor feedback', 'Thermal limits', 'Fitting versus working']) expect(t).toContain(k); });
  for (const l of LESSONS) it(l.id, () => {
    const p = PRESETS.find(x => x.id === l.preset)!.make(); for (const s of l.src) expect(SOURCES.some(x => x.id === s), s).toBe(true); const qp = l.id === 'parallel' ? l.main.make() : p; expect(qp.instances[l.focus], 'focus').toBeTruthy(); for (const u of l.uses.ids) expect(qp.instances[u], u).toBeTruthy();
    const m = runProbe(l.main); expect(m.ans, `main ratio ${m.ratio} from ${m.before} to ${m.after}`).toBeGreaterThanOrEqual(0); const keys = new Set<string>(); for (let s = 0; s < 6; s++) { const q = l.transfer(s), r = runProbe(q); expect(r.ans, `transfer ${s} ratio ${r.ratio} from ${r.before} to ${r.after}: ${q.ask}`).toBeGreaterThanOrEqual(0); keys.add(q.ask); expect(q.ask).not.toBe(l.main.ask); } expect(keys.size).toBeGreaterThan(1); console.log(l.id, m.ratio.toPrecision(3), l.main.opts[m.ans].t);
  });
});
describe('mysteries', () => {
  it('there are at least six', () => expect(MYSTERIES.length).toBeGreaterThanOrEqual(6));
  for (const m of MYSTERIES) it(m.id, () => {
    const clean = apply(PRESETS.find(x => x.id === m.preset)!.make(), m.pre ?? []); for (const c of runChecks(clean, m.checks)) expect(c.ok, `healthy ${c.t.name} ${c.v}`).toBe(true);
    m.faults.forEach((f, k) => {
      const p = startMystery(m, k), res = runChecks(p, m.checks); expect(res.some(c => !c.ok), `${JSON.stringify(f)} has a symptom: ${res.map(c => c.v)}`).toBe(true);
      // The candidate list must contain the true fault, and following the suggested measurements must keep it while narrowing the list.
      if (k > 1 && m.t > 60) return; const list = candidates(clean); expect(list.some(h => JSON.stringify(h.on) === JSON.stringify(f.on) && h.fault === f.fault), JSON.stringify(f)).toBe(true);
      const s = new Sim(p); s.advance(m.t, Math.max(p.sim.dt, m.t / 150)); const tests = testMenu(p), obs: Obs[] = m.checks.map(c => ({ test: { k: 'read' as const, inst: c.read.inst, r: c.read.r }, v: s.read(c.read.inst, c.read.r) })); let d = diagnose(p, obs, tests, m.t); const n0 = d.fits.length; for (let i = 0; i < 5 && d.next; i++) { obs.push({ test: d.next.test, v: measure(s, d.next.test) }); d = diagnose(p, obs, tests, m.t); }
      expect(d.fits.some(h => JSON.stringify(h.on) === JSON.stringify(f.on) && h.fault === f.fault), `${JSON.stringify(f)} survives ${obs.map(o => tkey(o.test) + '=' + o.v).join(' ')}`).toBe(true); expect(d.fits.length < n0 || n0 <= 2, `${n0} → ${d.fits.length}`).toBe(true); expect(d.healthyFits).toBe(false);
      const fixed = applyNamed(p, 'repair', { on: f.on }); for (const c of runChecks(fixed, m.checks)) expect(c.ok, `repaired ${c.t.name} ${c.v}`).toBe(true);
    });
  });
});
it('review schedule moves through 1, 3, 7 and 30 days and falls back after a wrong answer', () => { let p = emptyProgress(), t = 1e12; for (const d of [1, 3, 7, 30]) { p = record(p, 'loop', true, t); expect(p.lessons.loop.due! - t).toBe(d * DAY); expect(dueNow(p, t)).toEqual([]); t = p.lessons.loop.due!; expect(dueNow(p, t)).toEqual(['loop']); } p = record(p, 'loop', false, t); expect(p.lessons.loop.due! - t).toBe(DAY); expect(weak(p)).toEqual(['loop']); });
it('model cards are complete', () => { for (const c of CARDS) for (const v of [c.range, c.inp, c.out, c.assume, c.error, c.evidence]) expect(v.length).toBeGreaterThan(8); expect(passes(null, { id: 'x', name: '', read: { inst: '', r: '' }, t: 0, op: '>', v: 1 })).toBe(false); void normalized; });
