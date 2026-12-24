import { beforeAll, describe, expect, it } from 'vitest';
import { initGeom } from '../../src/core/geom'; import { apply, applyNamed, openProject, serialize } from '../../src/core/doc'; import { checklist, plan } from '../../src/core/assembly'; import { clashes, bom } from '../../src/core/checks'; import { compat } from '../../src/core/connect'; import { checkGraph } from '../../src/sim/behavior'; import { Sim } from '../../src/sim/engine';
import { PRESETS } from '../../src/content/presets'; import type { Project, Read } from '../../src/core/types';
beforeAll(async () => { await initGeom(); });
export const at = (p: Project, r: Read, t: number) => { const s = new Sim(p); s.step(Math.round(t / p.sim.dt)); return s.read(r.inst, r.r); };
describe.each(PRESETS.map(x => [x.id, x] as const))('%s', (_, x) => {
  it('builds, round trips and passes its stated checks', () => {
    const p = x.make(); expect(Object.keys(p.instances).length).toBeGreaterThanOrEqual(6); expect(p.views.length).toBeGreaterThanOrEqual(3); expect(p.experiments.length).toBeGreaterThanOrEqual(1); expect(p.scope && p.desc).toBeTruthy();
    const o = openProject(serialize(p)); expect(serialize(o.p)).toBe(serialize(p)); expect(bom(p).length).toBeGreaterThan(3);
    const bad: string[] = []; for (const c of Object.values(p.connections)) { const q = structuredClone(p); delete q.connections[c.id]; const r = compat(q, c.a, c.b); if (r.level === 'bad') bad.push(`${c.id}: ${r.reasons.join(' ')}`); } expect(bad).toEqual([]);
    for (const i of Object.values(p.instances)) if (i.graph) expect(checkGraph(i.graph, p.defs[i.def]).filter(q => q.level === 'error')).toEqual([]);
    const w = new Sim(p); w.step(5); expect(w.warns.concat(w.swarn).filter(q => q.level === 'error').map(q => `${q.inst}: ${q.msg}`)).toEqual([]);
    const f: string[] = []; for (const t of p.tests) { const v = at(p, t.read, t.t); const ok = v !== null && (t.op === '>' ? v > t.v! : t.op === '<' ? v < t.v! : t.op === '~' ? Math.abs(v - t.v!) <= (t.tol ?? 0) : true); if (!ok) f.push(`${t.name}: got ${v}, wanted ${t.op} ${t.v}`); } expect(f).toEqual([]);
  });
  it('has no unexplained overlaps', () => { expect(clashes(x.make()).filter(c => c.kind === 'interference').map(c => c.text ?? JSON.stringify(c))).toEqual([]); });
  it('comes apart in order and goes back together to the same working state', () => {
    const p0 = x.make(); let p = p0; const st: ReturnType<typeof plan>['steps'] = []; for (const id of p0.seq ?? []) { const r = plan(p, { inst: id }, applyNamed); expect(r.end.instances[id].place, id).toBe('tray'); st.push(...r.steps); p = r.end; } expect(st.length).toBeGreaterThanOrEqual(3);
    const ren: Record<string, string> = {}; for (const s of st) if (s.ref.inst && p.instances[s.ref.inst].used) { const b = Object.keys(p.instances); p = apply(p, { c: 'renew', id: s.ref.inst }); ren[s.ref.inst] = Object.keys(p.instances).find(k => !b.includes(k))!; }
    for (const s of [...st].reverse()) { try { if (s.ref.inst) p = apply(p, { c: 'install', id: ren[s.ref.inst] ?? s.ref.inst }); else if (s.ref.plug) p = apply(p, { c: 'plug', id: s.ref.plug }); else p = apply(p, { c: 'engage', id: s.ref.joint!, fresh: true }); } catch (e) { throw new Error(`${JSON.stringify(s.ref)}: ${(e as Error).message}`); } }
    expect(checklist(p).filter(c => !c.ok).map(c => c.text)).toEqual([]); const T = Math.min(200, 1 / p0.sim.dt), a = new Sim(p0), b = new Sim(p); a.step(T); b.step(T); for (const i of Object.values(p0.instances)) for (const k of Object.keys(p0.defs[i.def].sim?.read ?? {})) { const u = a.read(i.id, k), v = b.read(i.id, k); if (u === null || v === null) expect(v, `${i.id}.${k}`).toBe(u); else expect(Math.abs(u - v), `${i.id}.${k}`).toBeLessThanOrEqual(1e-6 * Math.max(1, Math.abs(u))); }
  });
  it('experiments behave as explained and reset cleanly', () => {
    const p = x.make(); for (const e of p.experiments) { if (e.mech === 'blocked') { expect(() => apply(p, e.set), e.id).toThrow(/blocked/); continue; } const base = apply(p, e.pre ?? []), q = apply(base, e.set), a = at(base, e.read, e.t), b = at(q, e.read, e.t), n = `${e.id}: ${a} → ${b}`; const eps = 1e-3 * Math.max(Math.abs(a ?? 0), 1e-9);
      if (e.expect === 'lost') { expect(a, n).not.toBeNull(); expect(b, n).toBeNull(); } else if (e.expect === 'up') expect(b! - a!, n).toBeGreaterThan(eps); else if (e.expect === 'down') expect(a! - b!, n).toBeGreaterThan(eps); else if (e.expect === 'same') expect(b === a || Math.abs(a! - b!) < 0.02 * Math.abs(a!), n).toBe(true);
      if (e.mech === 'interference') expect(clashes(q).filter(c => c.kind === 'interference').some(c => !e.of || JSON.stringify(c).includes(`"${e.of}"`)), e.id).toBe(true); expect(serialize(p)).toBe(serialize(x.make())); }
  });
});
