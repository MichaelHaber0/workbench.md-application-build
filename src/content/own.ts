import type { Cmd, Conn, Project } from '../core/types';
import type { Knob, Dial, Task } from './course';
import type { Mystery } from './learn';
import { apply } from '../core/doc';
import { flatten } from '../core/flat';
import { Sim } from '../sim/engine';
import { candidates } from '../sim/diag';
import { effects, outputs, type Change, type Want } from '../sim/coach';
/** Exercises made from any project: a built-in device, an imported one, or an invention of the user. Nothing here knows a certain device. What counts as "it works" is what the healthy model does. */
const pick = <T>(s: number, l: T[]): T => l[((s % l.length) + l.length) % l.length];
const at = (p: Project, t: number) => { const s = new Sim(p); s.step(1, 1e-6); if (t) s.advance(t, Math.max(p.sim.dt, t / 1500)); return s; };
const clean = (p: Project): Project => ({ ...p, faults: {}, kind: 'preset' }), span = (p: Project) => Math.min(p.sim.dur ?? 1, 2);
const mix = <T>(l: T[], seed: number): T[] => { const a = [...l]; let r = (seed + 1) * 7919; for (let i = a.length - 1; i > 0; i--) { r = (r * 1103515245 + 12345) & 0x7fffffff; const j = r % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nameOf = (p: Project, i: string) => p.instances[i.split('/')[0]]?.name ?? i;
const plain = (l: Change[]) => { const g = l.find(x => x.gone) ?? l[0]; return g.gone ? `${g.name} does nothing any more.` : `${g.name} is not right: ${g.is} instead of ${g.was}.`; };
/** A project can be practised with as soon as its model produces something that can be noticed. */
export const canPractise = (p: Project) => { try { return Object.keys(p.connections).length > 0 && outputs(at(clean(p), span(p))).length > 0; } catch { return false; } };
/** Break one thing that matters and hide it. Tries at most a dozen causes, so it stays quick on big devices. */
export function ownFault(p0: Project, seed: number): { m: Mystery; p: Project } | null {
  const p = clean(p0), t = span(p), ok = at(p, t), out = outputs(ok); if (!out.length) return null;
  for (const f of mix(candidates(p), seed).slice(0, 12)) { const q = apply(p, { c: 'fault', f: { id: 'mystery', on: f.on, fault: f.fault, hidden: true } }); let e: Change[]; try { e = effects(ok, at(q, t)); } catch { continue; } if (!e.length) continue;
    const checks = e.flatMap(x => out.filter(o => o.inst === x.inst)).slice(0, 4).map((o, i) => ({ id: `c${i}`, name: `${nameOf(p, o.inst)} works as before`, read: { inst: o.inst, r: o.r }, t, op: '~' as const, v: o.v, tol: Math.max(1e-9, Math.abs(o.v) * 0.12) }));
    return { p: q, m: { id: 'own', name: `What is wrong with ${p.name}?`, preset: '', story: `${plain(e)} One hidden thing is broken. Find it and repair it.`, t, faults: [{ on: f.on, fault: f.fault }], checks, teaches: 'You found it by measuring, not by guessing. That works on every machine.', free: [`What does ${e[0].name} do now?`] } }; }
  return null;
}
/** Take a few wires off that matter. The task is done when the project does again what it did before, whichever way it is wired. */
export function ownWires(p0: Project, seed: number, level: number): Task | null {
  const p = clean(p0), t = span(p), ok = at(p, t), out = outputs(ok); if (!out.length) return null; const L: Conn[] = [], n = 1 + level; let q = p;
  for (const c of mix(Object.values(p.connections).filter(x => x.on && !x.plug && ['elec', 'data', 'fluid'].includes(x.kind)), seed).slice(0, 14)) { const r = apply(p, { c: 'disconnect', id: c.id }); try { if (!effects(ok, at(r, t)).length) continue; } catch { continue; } L.push(c); q = apply(q, { c: 'disconnect', id: c.id }); if (L.length >= n) break; }
  if (!L.length) return null; const hit = effects(ok, at(q, t)), want: Want[] = hit.flatMap(e => out.filter(o => o.inst === e.inst)).slice(0, 3).map(o => { const d = Math.max(1e-9, Math.abs(o.v) * 0.12); return { say: `${nameOf(p, o.inst)} works as before`, read: { inst: o.inst, r: o.r }, t, lo: Math.abs(o.v) - d, hi: Math.abs(o.v) + d }; });
  const say = (c: Conn) => `${nameOf(p, c.a[0])} and ${nameOf(p, c.b[0])}`;
  return { make: q, todo: { ask: `${L.length === 1 ? 'One wire is' : `${L.length} wires are`} missing. Make everything work again.`, tool: 'wire', want, lit: [], hints: ['Which part does nothing now? Start there.', 'Follow the path from the source to that part, and look for the gap.', `Look between ${say(L[0])}.`], solve: L.map((c): Cmd => ({ c: 'connect', a: c.a, b: c.b, id: c.id, force: true, x: { style: c.style, color: c.color, kind: c.kind, p: c.p } })) } };
}
/** Controls for trying one part where it is built in. Sliders cover a sensible range around the present value. */
export function partBench(p: Project, id: string): { knobs: Knob[]; dials: Dial[]; faults: { id: string; name: string }[] } {
  const d = p.defs[p.instances[id]?.def], f = d ? flatten(p).by.get(id) : null; if (!d || !f) return { knobs: [], dials: [], faults: [] };
  const knobs = (d.params ?? []).filter(q => typeof q.v !== 'object' && !(d.geo?.length && q.dim === 'length')).flatMap((q): Knob[] => { const v = f.p[q.k]; if (typeof v !== 'number') return []; if (q.opts?.length) return q.opts.length <= 4 ? [{ inst: id, k: q.k, label: q.label, opts: q.opts.map(([x, n]) => [n, x] as [string, number]) }] : []; if (q.dim === 'bool') return [{ inst: id, k: q.k, label: q.label, opts: [['No', 0], ['Yes', 1]] }]; if (!(v > 0)) return []; return [{ inst: id, k: q.k, label: q.label, min: Math.max(q.min ?? 0, v / 5), max: Math.min(q.max ?? Infinity, v * 5), log: true }]; }).slice(0, 3);
  const mine: Dial[] = Object.entries(d.sim?.read ?? {}).slice(0, 2).map(([r, x]) => ({ inst: id, r, label: x.label })); let others: Dial[] = []; try { others = outputs(at(p, 0)).filter(o => o.inst !== id && !o.inst.includes('/')).slice(0, 2).map(o => ({ inst: o.inst, r: o.r, label: nameOf(p, o.inst) })); } catch { /* A project that cannot run has no readings. */ }
  return { knobs, dials: [...mine, ...others], faults: (d.faults ?? []).map(x => ({ id: x.id, name: x.label })) };
}
/** Why the part is there and what happens when it fails, found by taking it away and by breaking it in the model. */
export interface Role { need: Change[]; fails: { name: string; e: Change[] }[]; holds: string[]; live: boolean }
export function roleOf(p0: Project, id: string): Role {
  const p = clean(p0), i = p.instances[id], d = p.defs[i?.def], holds = Object.values(p.joints).filter(j => j.base === id).map(j => p.instances[j.part]?.name).filter((x, k, a): x is string => !!x && !/screw/i.test(x) && a.indexOf(x) === k).slice(0, 4), none: Role = { need: [], fails: [], holds, live: false }; if (!d?.sim || i.place !== 'installed') return none;
  try { const t = span(p), ok = at(p, t), gone: Project = { ...p, connections: Object.fromEntries(Object.entries(p.connections).map(([k, c]) => [k, c.a[0].split('/')[0] === id || c.b[0].split('/')[0] === id ? { ...c, on: false } : c])) }; return { holds, live: true, need: effects(ok, at(gone, t), id).slice(0, 3), fails: (d.faults ?? []).slice(0, 4).map(f => ({ name: f.label, e: effects(ok, at({ ...p, faults: { x: { id: 'x', on: { inst: id }, fault: f.id } } }, t), id).slice(0, 2) })) }; } catch { return none; }
}
/** What a change made different, compared with the untouched project. */
export const compare = (a: Project, b: Project): Change[] => effects(at(a, span(a)), at(b, span(a)));
