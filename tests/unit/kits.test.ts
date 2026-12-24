import { beforeAll, describe, expect, it } from 'vitest';
import { KITS } from '../../src/content/kits';
import '../../src/content/presets';
import { initGeom } from '../../src/core/geom';
import { apply, newProject } from '../../src/core/doc';
import { checkPart } from '../../src/content/validate';
import type { PartDef, Cmd } from '../../src/core/types';
import { Sim } from '../../src/sim/engine';
beforeAll(() => initGeom());
const make = (id: string): PartDef => { const m = KITS.find(k => k.id === id)!.make(); return { id: `my-${id}`, rev: 1, name: id, cat: 'My parts', fam: 'My parts', what: 'test', cap: 'functional', geo: [{ mat: 'abs', f: [{ t: 'box', s: [30, 20, 12] }] }], ...m, ev: [{ f: 'geometry', k: 'teaching', note: 'x' }], lic: 'User content' }; };
const run = (parts: [string, PartDef][], wires: [string, string, string, string][], x: Cmd[] = [], t = 1) => { const p = apply(newProject('k'), [...parts.map(([id, def]) => ({ c: 'addPart', def, id })), ...wires.map(([a, b, c, d]) => ({ c: 'connect', a: [a, b], b: [c, d] })), ...x]), s = new Sim(p); s.step(Math.round(t / p.sim.dt)); return s.snapshot(); };
describe('ready-made behaviours for parts you design', () => {
  it.each(KITS.map(k => k.id))('%s is a valid part that runs', id => { const r = checkPart(make(id)); expect(r.errors).toEqual([]); expect(r.behaves).toBe(true); });
  it('source and resistor follow Ohm’s law with inner resistance', () => { const s = run([['s', make('v')], ['r', make('r')]], [['s', 'p', 'r', 'a'], ['r', 'b', 's', 'n']]); expect(s.reads.r.i).toBeCloseTo(5 / 100.1, 6); expect(s.reads.r.p).toBeCloseTo((5 / 100.1) ** 2 * 100, 5); expect(s.reads.s.i).toBeCloseTo(5 / 100.1, 6); });
  it('a driver powers a device from its supply, and the signal alone powers nothing', () => {
    const c = make('logic'); c.id = 'my-ctl'; c.sim!.graph = { ts: 0.02, nodes: [{ id: 'k', op: 'const', in: [], dim: 'bool', p: { v: 1 } }, { id: 'o', op: 'out', in: ['k'], port: 'out1' }] }; const w: [string, string, string, string][] = [['s', 'p', 'd', 'vin'], ['s', 'n', 'd', 'n'], ['d', 'out', 'x', 'p'], ['x', 'n', 's', 'n'], ['s', 'p', 'c', 'p'], ['c', 'n', 's', 'n'], ['c', 'out1', 'd', 'ctl']], P: [string, PartDef][] = [['s', make('v')], ['d', make('drv')], ['x', make('p')], ['c', c]];
    const on = run(P, w);expect(on.d['x|on']).toBe(1); expect(on.reads.d.i).toBeCloseTo(on.reads.x.i as number, 4); const cut = run(P, w.filter(q => q[2] !== 'd' || q[3] !== 'vin')); expect(cut.d['x|on'] ?? 0).toBe(0); expect(cut.meta.ok).toBe(true);
  });
  it('a warm body settles at power times resistance above the air', () => { const h = make('heat'); const s = run([['h', h]], [], [{ c: 'setParam', id: 'h', k: 'Pin', v: 2 }, { c: 'simset', x: { dt: 1 } }], 4000); expect(s.T.h! - 298.15).toBeCloseTo(40, 1); });
});
