import type { Cmd, End, Project, Read } from '../core/types';
import type { Val } from '../core/expr';
import { fmt } from '../core/units';
import { apply } from '../core/doc';
import { Sim } from './engine';
import { trace, readOf, type Path } from './diag';

/** One thing a task asks for: a reading inside a range, after `t` seconds, if needed after a change such as opening the switch. `param:x` reads a setting. `meter` asks for a measurement instead. */
export interface Want { say: string; read: Read; lo?: number; hi?: number; t?: number; set?: Cmd[]; low?: string; high?: string; meter?: [End, End] }
/** Kinds of mistake. They are counted, so the app can see which one keeps coming back. */
export type Slip = 'open' | 'short' | 'reversed' | 'limit' | 'low' | 'high' | 'signal' | 'motion' | 'apart' | 'gone' | 'meter';
export const SLIP: Record<Slip, { name: string; lesson: string }> = { open: { name: 'leaving a gap in the path', lesson: 'loop' }, short: { name: 'joining + and − directly', lesson: 'loop' }, reversed: { name: 'mixing up + and −', lesson: 'volts' }, limit: { name: 'giving a part more than it can take', lesson: 'ohm' }, low: { name: 'choosing a value that is too low', lesson: 'ohm' }, high: { name: 'choosing a value that is too high', lesson: 'ohm' }, signal: { name: 'leaving a signal unconnected', lesson: 'driver' }, motion: { name: 'gears that do not meet', lesson: 'gears' }, apart: { name: 'parts that do not touch', lesson: 'heat' }, gone: { name: 'taking away a part that is needed', lesson: 'loop' }, meter: { name: 'measuring at the wrong points', lesson: 'meter' } };
export interface Why { k: Slip; text: string; inst?: string }
export interface Verdict { ok: boolean; wants: { say: string; v: Val; ok: boolean }[]; why: Why[] }
export type Probes = [End, End] | null;

const the = (n: string) => (/\d$/.test(n) ? n : `the ${low1(n)}`), The = (n: string) => { const t = the(n); return t[0].toUpperCase() + t.slice(1); };
const nameOf = (s: Sim, i: string) => s.p.instances[i]?.name ?? s.by.get(i)?.f.inst.name ?? i, low1 = (t: string) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
const touches = (p: Project, inst: string, port: string) => Object.values(p.connections).filter(c => c.on && !(c.plug && p.plugs[c.plug]?.on === false) && ((c.a[0] === inst && c.a[1] === port) || (c.b[0] === inst && c.b[1] === port)));
/** Which way round something turns or flows is not judged, only how much. */
const SIZE = new Set(['angularSpeed', 'voltage', 'current', 'speed']);
export const val = (s: Sim, r: Read): Val => { if (r.r.startsWith('param:')) return s.by.get(r.inst)?.p[r.r.slice(6)] ?? null; const v = readOf(s, r), d = s.by.get(r.inst)?.f.def.sim?.read?.[r.r]?.dim; return v !== null && ((d && SIZE.has(d)) || /^[vi]:/.test(r.r)) ? Math.abs(v) : v; };
const inside = (v: Val, w: Want) => v !== null && (w.lo === undefined || v >= w.lo - 1e-12) && (w.hi === undefined || v <= w.hi + 1e-12);
/** Runs the real model for every situation the task names. Nothing here knows a "right" wiring: any build that behaves as asked passes. */
export function judge(p: Project, wants: Want[], probes: Probes = null): Verdict {
  const out: Verdict = { ok: true, wants: [], why: [] }, groups = new Map<string, Want[]>(); for (const w of wants) { const k = JSON.stringify(w.set ?? []); groups.set(k, [...(groups.get(k) ?? []), w]); }
  for (const G of groups.values()) {
    let s: Sim; try { s = new Sim(G[0].set ? apply(p, G[0].set) : p); } catch { out.ok = false; for (const w of G) out.wants.push({ say: w.say, v: null, ok: false }); out.why.push({ k: 'gone', text: 'A part this task needs is no longer on the bench. Use “Start over” or undo.' }); continue; }
    let bad: Want | null = null; s.step(1, 1e-6); const secret = Object.values(p.faults).some(f => f.hidden);
    for (const w of [...G].sort((a, b) => (a.t ?? 0) - (b.t ?? 0))) {
      if (w.meter) { const ok = !!probes && [probes, [probes[1], probes[0]]].some(q => w.meter!.every((e, i) => s.net.get(e.join('|')) !== undefined && s.net.get(e.join('|')) === s.net.get(q[i].join('|')))); out.wants.push({ say: w.say, v: null, ok }); if (!ok) { out.ok = false; out.why.push({ k: 'meter', text: w.low ?? 'The two probes are not on the points this task asks for.' }); } continue; }
      const t = w.t ?? 0; if (t > s.t + 1e-6) s.advance(t - s.t, Math.max(p.sim.dt, t / 4000)); const v = val(s, w.read), ok = inside(v, w); out.wants.push({ say: w.say, v, ok }); if (!ok) { out.ok = false; if (!bad) { bad = w; out.why.push(...(secret ? [{ k: 'low' as Slip, text: w.low ?? 'It still does not work.' }] : explain(s, w, v))); } }
    }
    if (!bad) { const e = strain(s); if (e.length) { out.ok = false; out.why.push(...e); } }
  }
  const seen = new Set<string>(); out.why = out.why.filter(w => !seen.has(w.text) && seen.add(w.text)); return out;
}
/** Anything that would harm a real part, or a source that is shorted. */
function strain(s: Sim): Why[] {
  const out: Why[] = [];
  for (const r of s.parts) { const P = r.f.def.ports ?? [], a = P.find(q => q.kind === 'elec' && q.role === 'pos' && q.io === 'out'), b = P.find(q => q.kind === 'elec' && q.role === 'gnd' && q.io === 'out'); if (!a || !b || r.f.def.sim?.pwr) continue; const n = nameOf(s, r.id), A = s.net.get(`${r.id}|${a.id}`), B = s.net.get(`${r.id}|${b.id}`), V = Number(r.p.Vn ?? r.p.Vs ?? 0), v = s.read(r.id, 'V'), I = s.read(r.id, 'I'), soc = s.read(r.id, 'soc');
    if ((A !== undefined && A === B) || (V > 0 && v !== null && I !== null && Math.abs(v) < 0.3 * V && I > 0.5 && (soc === null || soc > 0.05))) out.push({ k: 'short', inst: r.id, text: `The current runs straight from + to − of ${the(n)}, without doing any work on the way. That is a short circuit. A real one gets hot at once. Every path from + to − must pass through a part that uses the energy.` }); }
  for (const w of s.warnings()) { if (out.some(x => x.k === 'short')) break; const back = /backwards/i.test(w.msg); if (w.level === 'error' || back) out.push({ k: back ? 'reversed' : /mesh/.test(w.msg) ? 'motion' : /overflow/.test(w.msg) ? 'high' : 'limit', inst: w.inst || undefined, text: w.msg }); }
  return out;
}
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
/** Says why a reading is not as asked, from the state of the circuit itself. The most basic cause comes first. */
export function explain(s: Sim, w: Want, v: Val): Why[] {
  const id = w.read.inst, r = s.by.get(id); if (!r) return [{ k: 'gone', text: 'That part is no longer on the bench. Use “Start over” or undo.' }]; const n = the(nameOf(s, id)), out = strain(s); if (out.length) return out;
  const loose = (i: string): Why | null => { const q = s.by.get(i); if (!q) return null; const P = (q.f.def.ports ?? []).filter(x => x.kind === 'elec' && (q.f.def.sim?.pwr ? x.role === 'pos' || x.role === 'gnd' : true)); const L = P.filter(x => !touches(s.p, i, x.id).length); if (!P.length || !L.length) return null; const m = The(nameOf(s, i)); return { k: 'open', inst: i, text: L.length === P.length ? `${m} is not connected to anything yet. ${P.length > 1 ? 'Current needs a way in and a way out.' : ''}`.trim() : `${m} needs a way in and a way out. ${plural(L.length, `Its “${L[0].name ?? L[0].id}” contact`, `${L.length} of its contacts`)} ${plural(L.length, 'has', 'have')} no wire yet.` }; };
  const deaf = (i: string): Why | null => { const q = s.by.get(i), x = q?.f.def.ports?.find(y => y.kind === 'data' && y.io === 'in' && !touches(s.p, i, y.id).length); return q?.f.def.sim?.el?.length && x && (q.f.def.ports ?? []).filter(y => y.kind === 'data' && y.io === 'in').length === 1 ? { k: 'signal', inst: i, text: `${The(nameOf(s, i))} waits for a message, but nothing is connected to its “${x.name ?? x.id}” input.` } : null; };
  const hi = v !== null && w.hi !== undefined && v > w.hi, me = loose(id); if (!hi && me) return [me];
  const isT = w.read.r === 'T'; if (isT && r.f.def.sim?.th && !s.p.connections[Object.keys(s.p.connections).find(k => { const c = s.p.connections[k]; return c.kind === 'thermal' && c.on && (c.a[0] === id || c.b[0] === id); }) ?? '']) return [{ k: 'apart', inst: id, text: `Nothing touches ${n}, so its heat can only leak slowly into the air.` }];
  if (hi && deaf(id)) return [{ ...deaf(id)!, text: `Nobody tells ${n} what to do, so it simply stays on. Connect a signal to its input.` }];
  if (hi && isT) for (const q of s.parts) if (q.f.def.ports?.some(x => x.kind === 'air' && x.io === 'out') && Math.abs(s.read(q.id, 'w') ?? 1) < 1) { const f = explain(s, { say: '', read: { inst: q.id, r: 'w' }, lo: 1 }, 0)[0]; if (f && f.k !== 'low') return [f]; }
  if (!hi) {
    for (const q of r.f.def.ports ?? []) if ((q.kind === 'fluid' ? !(Number(r.p.qi) > 0) : q.kind === 'data' && q.req) && q.io === 'in' && !touches(s.p, id, q.id).length) return [{ k: q.kind === 'fluid' ? 'open' : 'signal', inst: id, text: q.kind === 'fluid' ? `No water arrives: no hose leads into ${n}${r.p.qi === 0 ? ', and the tap is shut' : ''}.` : `${n[0].toUpperCase() + n.slice(1)} is not told what to do. Its “${q.name ?? q.id}” input has no signal wire.` }];
    const S = s.parts.filter(q => q.f.def.sim?.el?.some(e => e.k === 'V') && (q.f.def.ports ?? []).some(x => x.role === 'pos' && x.io === 'out')); if (S.length > 1 && v !== null && w.lo !== undefined && Math.abs(v) < 0.45 * w.lo) { const neg = S.filter(q => (s.read(q.id, 'I') ?? 0) < -1e-6), dead = S.every(q => Math.abs(s.read(q.id, 'I') ?? 0) < 1e-6); if (neg.length || dead) { const joined = S.filter(q => S.some(o => o !== q && ['p', 'n'].some(k => s.net.get(`${q.id}|${k}`) !== undefined && s.net.get(`${q.id}|${k}`) === s.net.get(`${o.id}|${k}`)))); if (joined.length > 1) return [{ k: 'reversed', inst: neg[0]?.id ?? joined[0].id, text: `Two sources push against each other, because ${s.net.get(`${joined[0].id}|p`) === s.net.get(`${joined[1].id}|p`) ? '+ meets +' : '− meets −'}. In a row, the + of one must meet the − of the next.` }]; } }
    let P: Path[] = []; try { P = trace(s, id); } catch { /* no path to describe */ }
    for (const q of P) { if (q.ok || !q.broken || q.kind === 'heat') continue; const b = q.broken, up = b.inst && b.inst !== id ? loose(b.inst) ?? deaf(b.inst) : null; if (up) return [up]; const at = low1(b.label), note = b.note ? ` ${b.note}` : '';
      if (q.kind === 'motion') return [{ k: 'motion', inst: b.inst || id, text: `The turning stops on its way to ${n}.${note}` }];
      if (q.kind === 'data') return [{ k: 'signal', inst: b.inst || id, text: `The signal gets lost on its way to ${n}, at “${at}”.${note}` }];
      return [{ k: 'open', inst: b.inst || id, text: b.inst === id ? `The path is not complete. From ${n} there is no way ${q.kind === 'power' ? 'to the + side' : 'back to the − side'} of the source yet.` : `Follow the ${q.kind === 'power' ? 'way from + to' : 'way back to − from'} ${n}: it stops at “${at}”.${note}` }]; }
    for (const q of s.parts) if (q.f.def.sim?.pwr && (r.f.def.ports ?? []).some(x => x.io === 'in' && touches(s.p, id, x.id).some(c => c.a[0] === q.id || c.b[0] === q.id))) { const l = loose(q.id); if (l) return [l]; }
  }
  const d = r.f.def.sim?.read?.[w.read.r], num = v === null || d?.dim === 'bool' ? null : w.read.r === 'T' ? fmt(v, 'temperature', '°C', 3) : d ? fmt(v, d.dim, d.dim === 'time' ? 'h' : d.unit, 3) : null, is = num ? `Measured at ${n}: ${num}. ` : '';
  if (hi) return [{ k: 'high', inst: id, text: is + (w.high ?? 'That is more than asked.') }]; return [{ k: 'low', inst: id, text: is + (w.low ?? 'That is less than asked.') }];
}
/** The first step of a worked solution that is not there yet. Wires count as there when both ends already meet electrically. */
export function nextFix(p: Project, solve: Cmd[], ref?: Project): Cmd | null {
  // A wire that is neither in the task nor in the solution goes first. Otherwise a right wire next to a wrong one could make a short circuit.
  const same = (k: { a: End; b: End }, a: End, b: End) => (k.a.join('|') === a.join('|') && k.b.join('|') === b.join('|')) || (k.a.join('|') === b.join('|') && k.b.join('|') === a.join('|')); if (ref) { const x = Object.values(p.connections).find(k => k.on && !Object.values(ref.connections).some(r => same(r, k.a, k.b)) && !solve.some(c => c.c === 'connect' && same(k, c.a as End, c.b as End))); if (x) return { c: 'disconnect', id: x.id }; }
  const s = new Sim(p); for (const c of solve) {
    if (c.c === 'connect') { const a = (c.a as End).join('|'), b = (c.b as End).join('|'); if (Object.values(p.connections).some(k => k.on && ((k.a.join('|') === a && k.b.join('|') === b) || (k.a.join('|') === b && k.b.join('|') === a)))) continue; const A = s.net.get(a); if (A !== undefined && A === s.net.get(b)) continue; return c; }
    if (c.c === 'disconnect') { if (p.connections[c.id as string]) return c; continue; }
    if (c.c === 'setConn') { if (p.connections[c.id as string] && p.connections[c.id as string].on !== c.on) return c; continue; }
    if (c.c === 'setParam') { const i = p.instances[c.id as string]; if (!i) return null; if (s.by.get(c.id as string)?.p[c.k as string] !== c.v) return c; continue; }
    if (c.c === 'setInst') { const i = p.instances[c.id as string] as unknown as Record<string, unknown> | undefined; if (i && Object.entries(c.x as object).some(([k, v]) => JSON.stringify(i[k]) !== JSON.stringify(v))) return c; continue; }
    if (c.c === 'repair') { const on = c.on as { inst?: string; conn?: string }; if (Object.values(p.faults).some(f => (on.inst && f.on.inst === on.inst) || (on.conn && f.on.conn === on.conn))) return c; continue; }
    if (c.c === 'env') { if (Object.entries(c.x as object).some(([k, v]) => (p.env as Record<string, number>)[k] !== v)) return c; continue; }
    return c;
  } return null;
}

// ---------- what a part does here, found by breaking it in the model ----------
export interface Change { inst: string; name: string; was: string; is: string; gone: boolean }
const SHOW = ['P', 'w', 'lm', 'I', 'q', 'V', 'T', 'on', 'pic', 'boot', 'code', 'v'];
/** The readings a person would notice: light, motion, heat, flow. Used to describe effects and to build practice from any project. */
/** Parts that only pass something on. What they pass on is a poorer clue than the light, the motor or the screen at the end. */
const PASSIVE = /resistor|fuse|switch|button|knob|diode|pipe|valve|bearing|shaft|sensor|controller|regulator|buck|bms|protect/, rank = (s: Sim, i: string) => { const d = s.by.get(i)?.f.def; return !d || PASSIVE.test(d.id) ? 2 : ['lm', 'w', 'pic', 'on', 'boot'].some(k => d.sim?.read?.[k]) ? 0 : 1; };
export function outputs(s: Sim): { inst: string; r: string; v: number }[] { const out: { inst: string; r: string; v: number }[] = []; for (const r of s.parts) { const R = r.f.def.sim?.read; if (!R || r.f.def.ports?.some(q => q.kind === 'elec' && q.io === 'out')) continue; const k = SHOW.find(x => R[x]); if (!k || !r.f.def.sim?.el?.length && !['w', 'q', 'T', 'v', 'on', 'pic'].includes(k)) continue; const v = s.read(r.id, k); if (v !== null && Math.abs(v) > 1e-9 && !(k === 'T' && Math.abs(v - s.p.env.amb) < 0.5)) out.push({ inst: r.id, r: k, v }); } return out; }
const show = (s: Sim, i: string, k: string, v: Val) => { const d = s.by.get(i)?.f.def.sim?.read?.[k]; return v === null ? 'nothing' : d ? fmt(v, d.dim, d.unit, 3) : String(v); };
/** Compares a healthy run with a broken one and lists what would be noticed. */
export function effects(ok: Sim, bad: Sim, skip?: string): Change[] { return outputs(ok).filter(o => o.inst !== skip).map(o => ({ ...o, b: bad.read(o.inst, o.r) })).filter(o => o.b === null || Math.abs(o.b - o.v) > Math.max(1e-9, Math.abs(o.r === 'T' ? o.v - ok.p.env.amb : o.v) * 0.15)).map(o => ({ inst: o.inst, name: nameOf(ok, o.inst), was: show(ok, o.inst, o.r, o.v), is: show(ok, o.inst, o.r, o.b), gone: o.b === null || Math.abs(o.b) < Math.abs(o.v) * 0.02 })).sort((a, b) => Number(b.gone) - Number(a.gone) || rank(ok, a.inst) - rank(ok, b.inst)); }
const at = (p: Project, t: number) => { const s = new Sim(p); s.step(1, 1e-6); if (t) s.advance(t, Math.max(p.sim.dt, t / 1500)); return s; };
export const without = (p: Project, inst: string, fault: string, t: number): Change[] => { const q = { ...p, faults: {} }; return effects(at(q, t), at({ ...q, faults: { x: { id: 'x', on: { inst }, fault } } }, t), inst); };
