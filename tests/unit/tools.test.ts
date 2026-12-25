import { describe, expect, it } from 'vitest';
import { LIB } from '../../src/content/dsl'; import '../../src/content/presets'; import { apply, newProject } from '../../src/core/doc'; import { compile, evalExpr } from '../../src/core/expr'; import { defDiff, lostWires } from '../../src/core/defdiff'; import { checkPcb, newPcb, pads } from '../../src/core/pcb'; import { candidates, clampAmps, diagnose, faultName, measure, ohms, testMenu, volts } from '../../src/sim/diag'; import { Sim } from '../../src/sim/engine'; import type { Pcb, Project } from '../../src/core/types';
const def = (id: string) => LIB.get(id) ?? [...LIB.values()].find(d => d.id === id)!, put = (p: Project, c: object[]) => c.reduce<Project>((q, x) => apply(q, x as never), p);
const wire = (id: string, a: [string, string], b: [string, string]) => ({ c: 'connect', id, a, b });
/** Two cells, a switch, a resistor and an LED in one loop. */
const loop = () => put(newProject('loop'), [...['b1', 'b2'].map((id, i) => ({ c: 'addPart', def: def('cell-aa'), id, pos: [i * 60, 0, 0] })), { c: 'addPart', def: def('switch'), id: 'sw', pos: [0, 60, 0] }, { c: 'addPart', def: def('resistor'), id: 'r', pos: [60, 60, 0] }, { c: 'addPart', def: def('led'), id: 'd', pos: [120, 60, 0] }, { c: 'setParam', id: 'r', k: 'R', v: 100 }, wire('w1', ['b1', 'n'], ['b2', 'p']), wire('w2', ['b1', 'p'], ['sw', 'a']), wire('w3', ['sw', 'b'], ['r', 'a']), wire('w4', ['r', 'b'], ['d', 'a']), wire('w5', ['d', 'k'], ['b2', 'n'])]);
const ran = (p: Project, t = 0.2) => { const s = new Sim(p); s.advance(t, 0.01); return s; }, broken = (p: Project, on: object, fault: string): Project => ({ ...p, faults: { x: { id: 'x', on, fault, hidden: true } as never } });

describe('finding a fault from measurements', () => {
  it('measures what a meter would show', () => {
    /* By hand: the pack drives 100 Ω, a 10 mΩ switch and a 2 V LED. */ const p = loop(), s = ran(p), v = volts(s, ['b1', 'p'], ['b2', 'n']), i = (v.v! - 2) / 100.01; expect(v.v!).toBeGreaterThan(2.9); expect(v.v!).toBeLessThan(3.3); expect(volts(s, ['b2', 'n'], ['b1', 'p']).v!).toBeCloseTo(-v.v!, 9);
    const c = Object.values(p.connections).find(x => x.a[0] === 'r' || x.b[0] === 'r')!; expect(Math.abs(clampAmps(s, c.id).v!)).toBeCloseTo(i, 4); expect(ohms(s, ['r', 'a'], ['r', 'b']).ok).toBe(false);
  });
  it('leaves only the faults that explain every reading, and the real one is among them', () => {
    const p = loop(), menu = testMenu(p); for (const f of candidates(p)) { const s = ran({ ...p, faults: { x: { ...f, id: 'x' } } }, 1), obs: { test: (typeof menu)[number]; v: number | null }[] = []; let d = diagnose(p, obs, menu), n = 0; while (d.next && n++ < 12) { obs.push({ test: d.next.test, v: measure(s, d.next.test) }); d = diagnose(p, obs, menu); } expect(d.fits.map(x => faultName(p, x)), faultName(p, f)).toContain(faultName(p, f)); expect(d.fits.length).toBeLessThan(d.total); }
  });
  it('does not know the answer: the same readings give the same suspects whatever the hidden fault is called', () => {
    const p = loop(), menu = testMenu(p), a = ran(broken(p, { inst: 'r' }, 'open'), 1), t = menu.find(x => x.k === 'volts' && x.a[0] === 'd')!, one = diagnose(p, [{ test: t, v: measure(a, t) }], menu).fits.map(x => faultName(p, x)); const renamed: Project = { ...p, name: 'Something else', faults: {} }; expect(diagnose(renamed, [{ test: t, v: measure(a, t) }], menu).fits.map(x => faultName(renamed, x))).toEqual(one); expect(one.length).toBeGreaterThan(1);
  });
  it('says that a healthy device fits when nothing is wrong', () => { const p = loop(), menu = testMenu(p), s = ran(p, 1); expect(diagnose(p, menu.slice(0, 6).map(test => ({ test, v: measure(s, test) })), menu).healthyFits).toBe(true); });
});

describe('the board editor', () => {
  const base = () => { const p = loop(), b: Pcb = { ...newPcb(60, 40), fp: { r: [-12, 0, 0], d: [12, 0, 0] } }; return { p, b, P: pads(p, b, 'r').concat(pads(p, b, 'd')) }; };
  it('counts a net as done only when copper joins it', () => {
    const { p, b, P } = base(), a = P.find(q => q.inst === 'r' && q.port === 'b')!, c = P.find(q => q.inst === 'd' && q.port === 'a')!; expect(a.net).toBe(c.net); const r0 = checkPcb(p, b); expect([r0.done, r0.total, r0.unrouted.length]).toEqual([0, 1, 1]);
    const r1 = checkPcb(p, { ...b, tr: [{ id: 't', layer: 0, w: 0.4, pts: [[a.x, a.y], [c.x, c.y]] }] }); expect([r1.done, r1.total, r1.unrouted.length, r1.shorts.length]).toEqual([1, 1, 0, 0]); const half = checkPcb(p, { ...b, tr: [{ id: 't', layer: 0, w: 0.4, pts: [[a.x, a.y], [0, 5]] }] }); expect(half.done).toBe(0);
  });
  it('joins two layers only through a via', () => { const { p, b, P } = base(), a = P.find(q => q.inst === 'r' && q.port === 'b')!, c = P.find(q => q.inst === 'd' && q.port === 'a')!, tr = [{ id: 't', layer: 0 as const, w: 0.4, pts: [[a.x, a.y], [0, 6]] as [number, number][] }, { id: 'u', layer: 1 as const, w: 0.4, pts: [[0, 6], [c.x, c.y]] as [number, number][] }]; expect(checkPcb(p, { ...b, tr }).done).toBe(0); expect(checkPcb(p, { ...b, tr, via: [[0, 6]] }).done).toBe(1); });
  it('finds a short, a track that is too close and a part off the board', () => {
    const { p, b, P } = base(), a = P.find(q => q.inst === 'r' && q.port === 'a')!, c = P.find(q => q.inst === 'd' && q.port === 'a')!; expect(checkPcb(p, { ...b, tr: [{ id: 't', layer: 0, w: 0.4, pts: [[a.x, a.y], [0, 9], [c.x, c.y]] }] }).shorts.length).toBeGreaterThan(0);
    const near = checkPcb(p, { ...b, tr: [{ id: 't', layer: 0, w: 0.4, pts: [[-20, 12], [20, 12]] }, { id: 'u', layer: 0, w: 0.4, pts: [[-20, 12.5], [20, 12.5]] }] }); expect(near.close).toHaveLength(1); expect(near.close[0].gap).toBeCloseTo(0.1, 6); expect(checkPcb(p, { ...b, fp: { ...b.fp, d: [40, 0, 0] } }).outside).toContain(p.instances.d.name);
  });
  it('turns a footprint with its pads', () => { const { p, b } = base(), q = pads(p, { ...b, fp: { r: [5, 5, 90] } }, 'r'); expect(q[0].x).toBeCloseTo(5); expect(Math.abs(q[0].y - q[1].y)).toBeCloseTo(7.62); });
});

describe('changing parts', () => {
  it('swaps the two ends of a part and stops an LED that is the wrong way round', () => { const p = loop(), i = ran(p).read('d', 'I')!; expect(i).toBeGreaterThan(5e-3); const q = apply(p, { c: 'swapEnds', id: 'd' }); expect(Math.abs(ran(q).read('d', 'I') ?? 0)).toBeLessThan(1e-5); expect(ran(apply(q, { c: 'swapEnds', id: 'd' })).read('d', 'I')).toBeCloseTo(i, 9); const three = [...LIB.values()].find(d => (d.ports ?? []).filter(q => q.kind === 'elec').length === 3)!; expect(() => apply(newWith(three.id), { c: 'swapEnds', id: 'u' })).toThrow(/two electrical ends/); });
  const newWith = (d: string) => put(newProject('n'), [{ c: 'addPart', def: def(d), id: 'u', pos: [0, 0, 0] }]);
  it('lists what a new revision changes, and the wires that would be lost', () => {
    const a = def('resistor'), b = { ...a, name: 'Resistor B', params: a.params!.map(q => (q.k === 'R' ? { ...q, v: 470 } : q)), ports: a.ports!.filter(q => q.id !== 'b') }, d = defDiff(a, b).map(x => `${x.k}: ${x.t}`).join('\n'); expect(d).toMatch(/Name: .*Resistor B/); expect(d).toMatch(/470 Ω instead of 330 Ω/); expect(d).toMatch(/Port: Gone/); expect(defDiff(a, a)).toEqual([]); const p = loop(), l = lostWires(p, p.instances.r.def, b); expect(l).toHaveLength(1);
  });
});

describe('formulas typed by a person', () => {
  it('are calculated, not run as program code', () => { expect(evalExpr('2 + 3 * 4 ^ 2', {})).toBe(50); expect(evalExpr('max(a, 2) - min(a, 2)', { a: 5 })).toBe(3); for (const bad of ['process.exit(1)', 'constructor', 'a.b', 'this', '`x`', 'a = 3', '(() => 1)()', 'globalThis', 'x[0]', '__proto__']) { let v: unknown = 'thrown'; try { v = evalExpr(bad, { a: 1 }); } catch { /* refused */ } expect(v === 'thrown' || v === null, bad).toBe(true); } });
  it('an unknown value stays unknown', () => { expect(evalExpr('a * 2', { a: null })).toBeNull(); expect(() => compile('2 +')).toThrow(); });
});
