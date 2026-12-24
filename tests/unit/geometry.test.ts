import { beforeAll, describe, expect, it } from 'vitest';
import { buildPart, geoKey, initGeom, matMass, params } from '../../src/core/geom'; import type { Feature, PartDef } from '../../src/core/types';
const def = (f: Feature[]): PartDef => ({ id: 'same-id', rev: 1, name: 'Drum', cat: 'My parts', fam: 'My parts', what: '', params: [{ k: 'D', label: 'Diameter', dim: 'length', v: 0.09 }, { k: 'H', label: 'Height', dim: 'length', v: 0.034 }], geo: [{ mat: 'absBlue', f }] }) as unknown as PartDef;
const cyl = { t: 'cyl', name: 'Cylinder', d: 'D', h: 'H' } as Feature, shell = { t: 'shell', name: 'Hollow', wall: 1.5, open: '+z' } as unknown as Feature, vol = (d: number, h: number) => (Math.PI / 4) * d * d * h;
beforeAll(async () => { await initGeom(); });
describe('a part that keeps its number while it is edited', () => {
  it('is rebuilt when the drawing changes, so its mass is never that of the old solid', () => {
    const a = def([cyl]), b = def([cyl, shell]), pa = params(a), ga = buildPart(a, pa), gb = buildPart(b, pa); expect(geoKey(a, pa)).not.toBe(geoKey(b, pa)); const va = ga.meshes[0].vol, vb = gb.meshes[0].vol;
    expect(Math.abs(va / vol(90, 34) - 1)).toBeLessThan(0.01); expect(Math.abs(vb / (vol(90, 34) - vol(87, 32.5)) - 1)).toBeLessThan(0.03); expect(matMass(b, gb, pa)! / matMass(a, ga, pa)!).toBeCloseTo(vb / va, 6);
  });
});
