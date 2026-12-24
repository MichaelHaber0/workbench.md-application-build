import { qmul, place } from './math3';
import { buildPart, params, type PartGeo } from './geom';
import type { Conn, End, Fault, Instance, PartDef, Project, V3 } from './types';
export interface FI { id: string; top: string; def: PartDef; inst: Instance; p: Record<string, number>; pos: V3; rot: Instance['rot']; mir: boolean; faults: Fault[] }
export interface Flat { parts: FI[]; by: Map<string, FI>; conns: Conn[]; errors: string[]; hiddenEnds: Map<string, End> }
const memo = new WeakMap<Project, Flat>();
/** Expand reusable assemblies into one list. IDs of nested parts are "outer/inner", so nothing is copied or renamed. */
export function flatten(p: Project): Flat {
  const hit = memo.get(p); if (hit) return hit;
  const parts: FI[] = [], conns: Conn[] = [], errors: string[] = [], expose = new Map<string, End>();
  const walk = (insts: Record<string, Instance>, cs: Record<string, Conn>, plugs: Project['plugs'], pre: string, top: string | null, base: { pos: V3; rot: Instance['rot'] } | null, stack: string[]) => {
    for (const i of Object.values(insts)) {
      if (i.place !== 'installed') continue;
      const def = p.defs[i.def]; if (!def) { errors.push(`"${i.name}" uses the part definition ${i.def}, which is missing from this project.`); continue; }
      const id = pre + i.id, w = base ? { pos: place(base, i.pos), rot: qmul(base.rot, i.rot) } : { pos: i.lift ? (i.pos.map((x, k) => x + i.lift![k]) as V3) : i.pos, rot: i.rot };
      const t = top ?? i.id, fs = Object.values(p.faults).filter(f => f.on.inst === id);
      if (def.asm) {
        if (stack.includes(i.def) || stack.length > 7) { errors.push(`"${i.name}" contains itself (${[...stack, i.def].join(' → ')}). A part cannot be inside itself.`); continue; }
        for (const [port, e] of Object.entries(def.asm.expose)) expose.set(`${id}|${port}`, [`${id}/${e[0]}`, e[1]]);
        walk(def.asm.instances, def.asm.connections, def.asm.plugs, id + '/', t, w, [...stack, i.def]);
      } else parts.push({ id, top: t, def, inst: i, p: params(def, i.p), ...w, mir: !!i.mir, faults: fs });
    }
    for (const c of Object.values(cs)) { const id = pre + c.id, broken = Object.values(p.faults).some(f => f.fault === 'open' && (f.on.conn === id || (c.plug && f.on.plug === pre + c.plug))); conns.push({ ...c, id, a: [pre + c.a[0], c.a[1]], b: [pre + c.b[0], c.b[1]], plug: c.plug && pre + c.plug, on: c.on && (!c.plug || plugs[c.plug]?.on !== false) && !broken }); }
  };
  walk(p.instances, p.connections, p.plugs, '', null, null, []);
  const res = (e: End): End => { let x = e; for (let i = 0; i < 9; i++) { const y = expose.get(`${x[0]}|${x[1]}`); if (!y) return x; x = y; } return x; };
  const by = new Map(parts.map(x => [x.id, x])); const cc = conns.map(c => ({ ...c, a: res(c.a), b: res(c.b) })).filter(c => by.has(c.a[0]) && by.has(c.b[0]));
  const f: Flat = { parts, by, conns: cc, errors, hiddenEnds: expose }; memo.set(p, f); return f;
}
export const defOf = (p: Project, id: string): PartDef => { const i = p.instances[id], d = i && p.defs[i.def]; if (!d) throw new Error(`Part "${id}" is not in this project.`); return d; };
export const portsOf = (p: Project, id: string): PartDef['ports'] => { const d = defOf(p, id); if (!d.asm) return d.ports; return Object.entries(d.asm.expose).map(([name, e]) => { const inner = d.asm!.instances[e[0]], x = p.defs[inner?.def]?.ports?.find(q => q.id === e[1]); return { ...(x ?? { kind: 'elec' as const }), id: name, name }; }); };
export type Placed = { id: string; geo: PartGeo; pos: V3; rot: Instance['rot']; mir: boolean };
export const placed = (p: Project, x: FI): Placed => ({ id: x.id, geo: buildPart(x.def, x.p, p.assets), pos: x.pos, rot: x.rot, mir: x.mir });
/** World position of a port, following geometry expressions and nested assemblies. */
export function portAt(p: Project, e: End, f = flatten(p)): V3 | null {
  const q = f.hiddenEnds.get(e.join('|')); if (q) return portAt(p, q, f); const x = f.by.get(e[0]); if (!x) return null; const d = x.def.ports?.find(k => k.id === e[1]); return place(x, evalN3(x.def, x.p, d?.at));
}
import { evalExpr } from './expr';
import { geoEnv } from './geom';
import type { N3 } from './types';
export const evalN3 = (d: PartDef, p: Record<string, number>, n?: N3): V3 => (n ? (n.map(v => evalExpr(v, geoEnv(d, p)) ?? 0) as V3) : [0, 0, 0]);
