import { beforeAll, describe, expect, it } from 'vitest';
import '../../src/content/presets';
import { initGeom, buildPart, params, worldBox, thinnest } from '../../src/core/geom';
import { apply, newProject, freshId } from '../../src/core/doc';
import { latest } from '../../src/content/build';
import { contents, encCmds, encOpts, enclosure } from '../../src/core/enclosure';
import { clashes } from '../../src/core/checks';
import { checklist } from '../../src/core/assembly';
import { flatten, placed } from '../../src/core/flat';
import { checkPart } from '../../src/content/validate';
beforeAll(() => initGeom());
const make = () => { let p = newProject('box'); p = apply(p, [{ c: 'addPart', def: latest('pcb'), id: 'b', pos: [10, 5, 20] }, { c: 'addPart', def: latest('display'), id: 'd', pos: [10, 5, 26] }]); const k = contents(p, ['b', 'd']), o = encOpts('box1', k), d = enclosure(k, o), before = p; p = apply(p, encCmds(k, o, d, s => freshId(before.instances, s))); return { p, k, o, d }; };
describe('enclosure around existing parts', () => {
  it('leaves the chosen clearance on every side, has the chosen wall and touches nothing', () => {
    const { p, k, o, d } = make(); expect(k.bosses.length).toBeGreaterThanOrEqual(2); expect(k.openings.some(q => q.from === 'd')).toBe(true);
    for (const x of [d.base, d.lid]) { const r = checkPart(x); expect(r.errors).toEqual([]); }
    const g = buildPart(d.base, params(d.base)), b = g.box; expect(b.max[0] - b.min[0]).toBeCloseTo(k.s[0] + 2 * o.gap + 2 * o.wall, 3); expect(b.min[2]).toBeCloseTo(-(k.s[2] / 2 + o.gap + o.under + o.wall), 3); expect(thinnest(g)!).toBeGreaterThan(0.9);
    expect(clashes(p).filter(c => c.kind === 'interference')).toEqual([]); expect(checklist(p).filter(c => c.kind === 'mount')).toEqual([]);
  });
  it('regenerates both halves from one changed size and keeps the posts under the board', () => {
    const { p, o } = make(), b = Object.keys(p.instances).find(i => p.instances[i].def.startsWith('box1-base'))!, l = Object.keys(p.instances).find(i => p.instances[i].def.startsWith('box1-lid'))!, q = apply(p, [{ c: 'setParam', id: b, k: 'wall', v: 0.004 }, { c: 'setParam', id: l, k: 'gap', v: 0.003 }]);
    const w = (id: string) => worldBox(placed(q, flatten(q).parts.find(x => x.top === id)!)), B = w(b), L = w(l); expect(L.max[0]).toBeCloseTo(B.max[0], 3); expect(q.instances[b].p!.gap).toBe(0.003); expect(q.instances[l].p!.wall).toBe(0.004); void o;
    expect(clashes(q).filter(c => c.kind === 'interference')).toEqual([]); expect(checklist(q).filter(c => c.kind === 'mount')).toEqual([]);
  });
  it('flags a mount that came loose after the board was moved or resized', () => { const { p } = make(), q = apply(p, { c: 'setParam', id: 'b', k: 'L', v: 0.07 }); expect(checklist(q).some(c => c.kind === 'mount')).toBe(true); });
  it('explains a wall that is too thin', () => { const { k, o } = make(); expect(() => enclosure(k, { ...o, wall: 0.2 })).toThrow(/0\.6 mm/); });
});
