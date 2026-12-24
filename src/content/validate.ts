import { buildPart, params } from '../core/geom';
import { validateDef, newProject, apply } from '../core/doc';
import { evalN3 } from '../core/flat';
import { Sim } from '../sim/engine';
import { MATERIALS } from './materials';
import type { MeshAsset, PartDef } from '../core/types';
export interface PartReport { id: string; name: string; fam: string; cap: string; errors: string[]; warn: string[]; tris: number; vol: number; behaves: boolean }
/** Loads one definition for real: schema, geometry, port positions, and a short simulation. */
export function checkPart(d: PartDef, defs: Record<string, PartDef> = {}, assets: Record<string, MeshAsset> = {}, mats: Set<string> = new Set(Object.keys(MATERIALS))): PartReport {
  const r: PartReport = { id: `${d.id}@${d.rev}`, name: d.name, fam: d.fam, cap: d.cap, errors: validateDef(d, defs, assets), warn: [], tris: 0, vol: 0, behaves: false }; if (r.errors.length) return r;
  if (!d.lic) r.errors.push(`Part "${d.id}": it has no license field.`); for (const b of d.geo) if (!mats.has(b.mat)) r.errors.push(`Part "${d.id}": unknown material "${b.mat}".`);
  if (!d.asm) { const p = params(d), g = buildPart(d, p, assets); for (const e of g.errors) r.errors.push(`Part "${d.id}", body ${e.body + 1}, feature ${e.feature + 1}: ${e.msg}`); r.tris = g.tris; r.vol = g.vol; if (!(g.vol > 0) && !g.open) r.errors.push(`Part "${d.id}": its geometry is empty.`); const s = Math.max(...[0, 1, 2].map(i => g.box.max[i] - g.box.min[i])); if (!(s > 0.05 && s < 20000)) r.errors.push(`Part "${d.id}": size ${s} mm is not believable.`);
    for (const q of d.ports ?? []) if (q.at) { const a = evalN3(d, p, q.at), m = 0.35 * s + 4; if (a.some((v, i) => v < g.box.min[i] - m || v > g.box.max[i] + m)) r.errors.push(`Part "${d.id}": port "${q.id}" floats away from the body.`); } }
  const run = (over?: Record<string, number>) => { const pr = apply({ ...newProject(), defs: { ...defs } }, { c: 'addPart', def: d, id: 'x', ...(over ? { p: over } : {}) }), s = new Sim(pr); s.step(4); const sn = s.snapshot(); for (const [k, v] of Object.entries(sn.reads.x ?? {})) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`reading "${k}" is not finite`); return sn; };
  try { run(); if (d.params?.length) { run(Object.fromEntries(d.params.filter(q => q.min !== undefined).map(q => [q.k, q.min!]))); } r.behaves = !!d.asm || !!(d.sim && (d.sim.el?.length || d.sim.out || d.sim.st || d.sim.shaft || d.sim.th || d.sim.fl || d.sim.net || d.sim.read)); } catch (e) { r.errors.push(`Part "${d.id}": ${(e as Error).message}`); }
  return r;
}
