import { add, dot, len, mul, norm, rot, type Box } from './math3';
import { worldBox, sweepHits } from './geom';
import { flatten, placed, defOf } from './flat';
import { mateGap } from './mates';
import type { Joint, Project, Ref, Tool, V3 } from './types';

export const TOOLS: Record<Tool, string> = { hand: 'Fingers', tri: 'Tri-point driver (Micro Stix)', cross: 'Cross driver (JCIS)', penta: 'Security driver (five-lobe)', standoff: 'Super-screw driver', hex: 'Hex key', phillips: 'Phillips driver', spudger: 'Nylon probe', heat: 'Heat and adhesive cutter', tweezers: 'ESD-safe tweezers', solder: 'Soldering iron', wrench: 'Wrench' };
export interface Blocker { kind: 'cover' | 'joint' | 'fastener' | 'plug' | 'wire' | 'carries' | 'order' | 'obstruction'; ref: Ref; name: string; why: string; act: string; tool?: Tool }
export class Blocked extends Error { constructor(msg: string, public blockers: Blocker[]) { super(msg); } }
export const refKey = (r: Ref) => (r.inst ? 'i:' + r.inst : r.plug ? 'p:' + r.plug : 'j:' + r.joint);
/** What a wire is called when a message speaks of it. */
export const wireName = (p: Project, id: string): string => { const c = p.connections[id]; return c ? c.name ?? `the wire from ${p.instances[c.a[0]]?.name ?? c.a[0]} to ${p.instances[c.b[0]]?.name ?? c.b[0]}` : id; };
export const refName = (p: Project, r: Ref) => (r.inst ? p.instances[r.inst]?.name ?? r.inst : r.plug ? (r.plug.startsWith('#') ? wireName(p, r.plug.slice(1)) : p.plugs[r.plug]?.name ?? r.plug) : jointName(p, p.joints[r.joint!]));
const JT: Record<Joint['type'], string> = { screw: 'threaded joint', clip: 'clip', adhesive: 'adhesive', press: 'press fit', solder: 'solder joint', seat: 'seat', hook: 'hook' };
export const jointName = (p: Project, j?: Joint) => (j ? j.name ?? `${p.instances[j.part]?.name ?? j.part} ${JT[j.type]}` : 'removed joint');
export const done = (p: Project, r: Ref) => (r.inst ? !p.instances[r.inst] || p.instances[r.inst].place === 'tray' : r.plug ? !p.plugs[r.plug]?.on : !p.joints[r.joint!]?.on);
export function removalDir(p: Project, id: string): V3 { const i = p.instances[id], d = defOf(p, id); return i.dir ? norm(i.dir) : norm(rot(i.rot, d.rem?.dir ?? [0, 0, 1])); }
const AUTO = new Set(['seat', 'press', 'hook']);
const sweepMemo = new WeakMap<Project, Map<string, string[]>>();
export function obstructions(p: Project, id: string): string[] {
  let m = sweepMemo.get(p); if (!m) sweepMemo.set(p, (m = new Map())); const h = m.get(id); if (h) return h;
  const f = flatten(p), me = f.parts.filter(x => x.top === id), dir = removalDir(p, id), out = new Set<string>();
  const others = f.parts.filter(x => x.top !== id).map(x => placed(p, x)), base = new Set(Object.values(p.joints).filter(j => j.part === id || j.by === id).flatMap(j => (j.by === id ? [j.base, j.part] : [j.base])));
  for (const x of me) { const a = placed(p, x), b = worldBox(a), size = Math.abs(dot([b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]], dir)) || 5, dist = defOf(p, id).rem?.dist ?? Math.max(40, size * 1.5); for (const h of sweepHits(a, others, dir, dist)) out.add(f.by.get(h)!.top); }
  const holds = new Set(Object.values(p.joints).filter(j => j.part === id && j.by).map(j => j.by!)), r = [...out].filter(o => !holds.has(o) && !base.has(o) && !(defOf(p, o).cat === 'Connections')); m.set(id, r); return r;
}
/** Everything that physically stops this part from leaving, worked out from the assembly graph and geometry. */
export function blockers(p: Project, id: string, o: { tether?: boolean } = {}): Blocker[] {
  const i = p.instances[id]; if (!i || i.place === 'tray') return []; const out: Blocker[] = [], seen = new Set<string>();
  const push = (b: Blocker) => { const k = refKey(b.ref); if (!seen.has(k)) { seen.add(k); out.push(b); } };
  for (const s of Object.values(p.service)) if (s.then.inst === id && !done(p, s.first)) push({ kind: s.type === 'covers' ? 'cover' : 'order', ref: s.first, name: refName(p, s.first), why: s.why, act: s.first.plug ? 'Disconnect it first' : s.first.joint ? 'Release it first' : 'Remove it first' });
  for (const j of Object.values(p.joints)) {
    if (!j.on) continue;
    if (j.part === id) { if (j.by && p.instances[j.by]) push({ kind: 'fastener', ref: { inst: j.by }, name: p.instances[j.by].name, why: j.why ?? `It fastens ${i.name} to ${p.instances[j.base]?.name ?? 'its base'}.`, act: 'Unscrew it', tool: defOf(p, j.by).rem?.tool }); else if (!AUTO.has(j.type)) push({ kind: 'joint', ref: { joint: j.id }, name: jointName(p, j), why: j.why ?? `A ${JT[j.type]} still holds ${i.name}.`, act: j.type === 'adhesive' ? 'Release the adhesive' : j.type === 'solder' ? 'Desolder it' : 'Release it', tool: j.tool }); }
    else if (j.base === id && j.part !== id && p.instances[j.part]?.place === 'installed' && !(j.by === undefined && AUTO.has(j.type) && false)) push({ kind: 'carries', ref: { inst: j.part }, name: p.instances[j.part].name, why: `${p.instances[j.part].name} is still attached to ${i.name}.`, act: 'Remove it first' });
  }
  if (o.tether !== false) {
    for (const g of Object.values(p.plugs)) if (g.on && (g.a === id || g.b === id)) push({ kind: 'plug', ref: { plug: g.id }, name: g.name, why: g.why ?? `This connector still tethers ${i.name} to ${p.instances[g.a === id ? g.b : g.a]?.name ?? 'the device'}.`, act: 'Disconnect it', tool: g.tool });
    for (const c of Object.values(p.connections)) if (c.on && !c.plug && c.style !== 'none' && ['elec', 'data', 'fluid', 'net', 'rf'].includes(c.kind) && (c.a[0] === id || c.b[0] === id) && c.a[0] !== c.b[0]) push({ kind: 'wire', ref: { plug: '#' + c.id }, name: c.name ?? `Wire to ${p.instances[c.a[0] === id ? c.b[0] : c.a[0]]?.name}`, why: 'This wire is still attached.', act: 'Disconnect it' });
  }
  if (p.settings.sweep) for (const h of obstructions(p, id)) push({ kind: 'obstruction', ref: { inst: h }, name: p.instances[h].name, why: `It is in the way when ${i.name} slides out.`, act: 'Move or remove it' });
  return out;
}
export const plugBlockers = (p: Project, ref: Ref): Blocker[] => Object.values(p.service).filter(s => refKey(s.then) === refKey(ref) && !done(p, s.first)).map(s => ({ kind: s.type === 'covers' ? 'cover' : 'order', ref: s.first, name: refName(p, s.first), why: s.why, act: s.first.plug ? 'Disconnect it first' : 'Remove it first' }));
export const blockersOf = (p: Project, r: Ref) => (r.inst ? blockers(p, r.inst) : plugBlockers(p, r));
/** Follow blockers down to the first thing that can actually be done now. */
export function firstBlocker(p: Project, r: Ref): { b: Blocker; chain: string[] } | { cycle: string[] } | null {
  const walk = (x: Ref, path: string[], via: Blocker | null): { b: Blocker; chain: string[] } | { cycle: string[] } | null => {
    if (path.includes(refKey(x))) return { cycle: [...path.slice(path.indexOf(refKey(x))), refKey(x)] };
    if (x.plug?.startsWith('#')) return via && { b: via, chain: path }; const bs = blockersOf(p, x); if (!bs.length) return via && { b: via, chain: path }; let cyc: { cycle: string[] } | null = null;
    for (const b of bs) { const r2 = walk(b.ref, [...path, refKey(x)], b); if (r2 && 'b' in r2) return r2; if (r2) cyc = r2; } return cyc;
  };
  return walk(r, [], null);
}
export interface Step { act: 'remove' | 'unplug' | 'release'; ref: Ref; name: string; why: string; tool?: Tool }
export type Apply = (p: Project, c: string, a: Record<string, unknown>) => Project;
/** A full ordered removal plan. Throws a specific explanation when the dependencies can never be satisfied. */
export function plan(p0: Project, target: Ref, apply: Apply): { steps: Step[]; end: Project } {
  let p = p0; const steps: Step[] = [], free = { ...p0, settings: { ...p0.settings, guided: false } }; p = free;
  const visit = (r: Ref, stack: string[], why: string, tool?: Tool) => {
    const k = refKey(r); if (r.plug?.startsWith('#')) { const id = r.plug.slice(1); if (!p.connections[id]?.on) return; p = apply(p, 'setConn', { id, on: false }); steps.push({ act: 'unplug', ref: r, name: p.connections[id].name ?? 'Wire', why }); return; }
    if (done(p, r)) return; if (stack.includes(k)) throw new Error(`These steps wait on each other and can never finish: ${[...stack.slice(stack.indexOf(k)), k].map(s => refName(p, s[0] === 'i' ? { inst: s.slice(2) } : s[0] === 'p' ? { plug: s.slice(2) } : { joint: s.slice(2) })).join(' → ')}.`);
    for (let n = 0; n < 80; n++) { const b = blockersOf(p, r); if (!b.length) break; visit(b[0].ref, [...stack, k], b[0].why, b[0].tool); }
    if (done(p, r)) return; const name = refName(p, r);
    if (r.inst) { p = apply(p, 'remove', { id: r.inst }); steps.push({ act: 'remove', ref: r, name, why, tool: tool ?? defOf(p, r.inst).rem?.tool }); } else if (r.plug) { p = apply(p, 'unplug', { id: r.plug }); steps.push({ act: 'unplug', ref: r, name, why, tool }); } else { p = apply(p, 'release', { id: r.joint }); steps.push({ act: 'release', ref: r, name, why, tool: tool ?? p.joints[r.joint!].tool }); }
  };
  visit(target, [], 'This is the part you asked for.'); return { steps, end: { ...p, settings: p0.settings } };
}
export function status(p: Project, id: string): string[] {
  const i = p.instances[id]; if (!i) return []; if (i.place === 'tray') return [i.retired ? 'replaced' : 'in tray', ...(i.used ? ['used fastener'] : [])];
  const b = blockers(p, id), t: string[] = [], has = (k: string) => b.some(x => x.kind === k); t.push('installed'); const deep = () => { const seen = new Set<string>(), q: Blocker[] = [...b]; while (q.length && seen.size < 400) { const x = q.pop()!; if (x.kind === 'cover' || x.kind === 'obstruction') return true; const k = refKey(x.ref); if (seen.has(k) || x.kind === 'plug' || x.kind === 'wire' || x.ref.plug?.startsWith('#')) continue; seen.add(k); q.push(...blockersOf(p, x.ref)); } return false; }; if (deep()) t.push('covered'); else t.push('accessible'); if (has('fastener') || has('joint')) t.push('secured'); if (has('plug') || has('wire')) t.push(b.every(x => x.kind === 'plug' || x.kind === 'wire') ? 'tethered' : 'plugged in'); if (!b.length) t.push('released'); if (i.lift && len(i.lift) > 0) t.push('lifted'); if (i.replaces) t.push('replacement'); return t;
}
/** Largest distance a released part can move before its shortest attached cable goes tight. */
export function tether(p: Project, id: string): { max: number; by: string } | null { let r: { max: number; by: string } | null = null; for (const g of Object.values(p.plugs)) if (g.on && (g.a === id || g.b === id) && (!r || g.slack < r.max)) r = { max: g.slack, by: g.name }; for (const c of Object.values(p.connections)) if (c.on && !c.plug && c.style !== 'none' && (c.a[0] === id || c.b[0] === id) && c.slack !== undefined && (!r || c.slack < r.max)) r = { max: c.slack, by: c.name ?? 'wire' }; return r; }
export interface Check { ok: boolean; kind: 'loose' | 'mount' | 'fastener' | 'seal' | 'replace' | 'calibration' | 'missing' | 'fault'; text: string; ref?: Ref }
export function checklist(p: Project): Check[] {
  const out: Check[] = [], tray = Object.values(p.instances).filter(i => i.place === 'tray');
  for (const i of tray) if (!i.retired) out.push({ ok: false, kind: defOf(p, i.id).rem?.kind === 'screw' ? 'fastener' : 'missing', text: `${i.name} is still in the tray.`, ref: { inst: i.id } });
  for (const g of Object.values(p.plugs)) if (!g.on && p.instances[g.a]?.place === 'installed' && p.instances[g.b]?.place === 'installed') out.push({ ok: false, kind: 'loose', text: `${g.name} is not connected.`, ref: { plug: g.id } });
  for (const c of Object.values(p.connections)) if (!c.on && !c.plug) out.push({ ok: false, kind: 'loose', text: `${c.name ?? 'A wire'} from ${p.instances[c.a[0]]?.name} is open.`, ref: { inst: c.a[0] } });
  for (const j of Object.values(p.joints)) if (!j.on && p.instances[j.part]?.place === 'installed' && !j.by) out.push({ ok: false, kind: j.type === 'adhesive' ? 'seal' : 'loose', text: j.spent ? `${jointName(p, j)} was used up. Fit fresh adhesive.` : `${jointName(p, j)} is not engaged.`, ref: { joint: j.id } });
  for (const i of Object.values(p.instances)) if (i.place === 'installed') { if (i.used) out.push({ ok: false, kind: 'replace', text: `${i.name} is a used single-use fastener. Install a new one.`, ref: { inst: i.id } }); if (i.calib === 'needed' || i.calib === 'recommended') out.push({ ok: i.calib !== 'needed', kind: 'calibration', text: `${i.name}: finishing in Repair Assistant is ${i.calib === 'needed' ? 'required' : 'recommended'} on the real device. This app cannot do it or confirm it.`, ref: { inst: i.id } }); }
  for (const m of Object.values(p.mates)) if (p.instances[m.a[0]]?.place === 'installed' && p.instances[m.b[0]]?.place === 'installed') { const g = mateGap(p, m); if (g > 0.05) out.push({ ok: false, kind: 'mount', text: `${p.instances[m.a[0]].name} no longer sits on ${p.instances[m.b[0]].name}. ${Number.isFinite(g) ? `The mount is off by about ${g.toFixed(1)} mm.` : 'The mounting point is gone.'}`, ref: { inst: m.a[0] } }); }
  if (Object.keys(p.faults).some(f => !p.faults[f].hidden)) out.push({ ok: false, kind: 'fault', text: 'An injected practice fault is still active.' });
  return out;
}
/** Deterministic, collision-aware explosion. Display only. Never touches the document. */
export function explode(p: Project, amount: number, only?: Set<string>): Map<string, V3> {
  const out = new Map<string, V3>(); if (amount <= 0) return out; const f = flatten(p), boxes = new Map<string, Box>();
  for (const x of f.parts) { const b = worldBox(placed(p, x)), o = boxes.get(x.top); boxes.set(x.top, o ? { min: o.min.map((v, i) => Math.min(v, b.min[i])) as V3, max: o.max.map((v, i) => Math.max(v, b.max[i])) as V3 } : b); }
  const bases = new Set(Object.values(p.joints).map(j => j.base)), parts = new Set(Object.values(p.joints).flatMap(j => [j.part, ...(j.by ? [j.by] : [])]));
  const all = [...boxes.keys()].filter(i => p.instances[i]), roots = all.filter(i => bases.has(i) && !parts.has(i)), root = new Set(roots.length ? roots : [all[0]]);
  const ext = all.map(id => { const d = removalDir(p, id), b = boxes.get(id)!, proj = (v: V3) => dot(v, d), c = [b.min, b.max].map(proj); return { id, d, b, lo: Math.min(...[0, 1, 2].map(() => c[0]), c[1]), hi: Math.max(c[0], c[1]) }; });
  const seen: { d: V3; b: Box; hi: number; off: number; id: string }[] = []; const span = Math.max(...all.map(i => { const b = boxes.get(i)!; return Math.max(...b.max.map((v, k) => v - b.min[k])); }), 10), gap = Math.max(1.5, span * 0.045);
  for (const e of ext.sort((a, b) => a.lo - b.lo || (a.id < b.id ? -1 : 1))) {
    if (p.instances[e.id].explode) { out.set(e.id, mul(p.instances[e.id].explode!, amount)); continue; }
    if (root.has(e.id)) { seen.push({ d: e.d, b: e.b, hi: -Infinity, off: 0, id: e.id }); continue; }
    let off = gap; const k = e.d.map(Math.abs).indexOf(Math.max(...e.d.map(Math.abs))), ax = [0, 1, 2].filter(i => i !== k);
    for (const s of seen) if (dot(s.d, e.d) > 0.9 && s.hi > -Infinity && ax.every(i => e.b.min[i] < s.b.max[i] && s.b.min[i] < e.b.max[i])) off = Math.max(off, s.off + Math.max(0, s.hi - e.lo) + gap * 0.6);
    seen.push({ d: e.d, b: e.b, hi: e.hi, off, id: e.id }); if (!only || only.has(e.id)) out.set(e.id, mul(e.d, off * amount));
  }
  return out;
}
/** Tray layout: siblings from the same parent part sit together. */
export function trayLayout(p: Project): Map<string, { slot: number; from: string }> { const t = Object.values(p.instances).filter(i => i.place === 'tray').sort((a, b) => (a.tray ?? 0) - (b.tray ?? 0)); return new Map(t.map((i, k) => [i.id, { slot: k, from: Object.values(p.joints).filter(j => j.by === i.id || j.part === i.id).map(j => (j.by === i.id ? p.instances[j.part]?.name : p.instances[j.base]?.name))[0] ?? 'the bench' }])); }
export const liftClamp = (p: Project, id: string, v: V3): { v: V3; tight: string | null } => { const t = tether(p, id), l = len(v); return t && l > t.max ? { v: mul(v, t.max / l), tight: t.by } : { v, tight: null }; };
export const seatOf = (p: Project, id: string): V3 => add(p.instances[id].pos, [0, 0, 0]);
