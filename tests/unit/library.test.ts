import { beforeAll, expect, it } from 'vitest';
import { initGeom } from '../../src/core/geom';
import { LIB } from '../../src/content/dsl'; import '../../src/content/lib1'; import '../../src/content/lib2'; import '../../src/content/lib3';
import { checkPart } from '../../src/content/validate';
beforeAll(async () => { await initGeom(); });
it('every definition loads, builds and runs', () => { const defs = Object.fromEntries(LIB); const all = [...LIB.values()].map(d => checkPart(d, defs)); expect(all.flatMap(r => r.errors)).toEqual([]); console.log(all.length, 'parts', new Set(all.map(r => r.fam)).size, 'families', all.filter(r => r.behaves).length, 'with behavior', all.reduce((a, r) => a + r.tris, 0), 'tris; heavy:', all.filter(r => r.tris > 6000).map(r => r.id + ':' + r.tris).join(' ')); });
