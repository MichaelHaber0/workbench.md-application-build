import { beforeAll, expect, it, describe } from 'vitest';
import { initGeom } from '../../src/core/geom';
import { runFixtures, type Row } from '../fixtures';
let rows: Row[] = [];
beforeAll(async () => { await initGeom(); rows = runFixtures(); });
describe('fourteen numerical fixture groups', () => {
  for (let g = 1; g <= 14; g++) it(`group ${String(g).padStart(2, '0')}`, () => { const r = rows.filter(x => x.g === String(g).padStart(2, '0')); expect(r.length).toBeGreaterThan(1); expect(r.filter(x => !x.ok).map(x => `${x.name}: expected ${x.exp}, got ${x.got}`)).toEqual([]); });
});
import { solve as solveNet } from '../../src/sim/mna';
describe('a constant-power load with no supply', () => {
  const V = { k: 'V', id: 's', a: 1, b: 0, V: 5, R: 0.1 } as never, P = (id: string, a: number, b = 0) => ({ k: 'P', id, a, b, P: 1, vmin: 3 }) as never, S = (on: boolean) => ({ k: 'S', id: 'q', a: 1, b: 2, on, R: 0.05 }) as never;
  it('is off behind an open switch, and the rest of the circuit still solves', () => { const r = solveNet(3, [V, S(false), P('x', 2), P('y', 1)], new Set([0]), null); expect(r.ok).toBe(true); expect(Math.abs(r.i.x!)).toBeLessThan(1e-9); expect(r.v[1]).toBeCloseTo((5 + Math.sqrt(25 - 0.4)) / 2, 6); });
  it('runs when the switch closes', () => { const r = solveNet(3, [V, S(true), P('x', 2)], new Set([0]), null); expect(r.ok).toBe(true); expect(r.v[2]! * r.i.x!).toBeCloseTo(1, 6); });
  it('stays off when only a bleed resistor reaches it', () => { const r = solveNet(3, [V, S(false), P('x', 2), { k: 'R', id: 'b', a: 2, b: 0, R: 1e4 } as never], new Set([0]), null); expect(r.ok).toBe(true); expect(Math.abs(r.i.x!)).toBeLessThan(1e-9); });
});
