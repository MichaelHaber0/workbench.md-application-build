import type { End, Project } from '../core/types';
import type { Val } from '../core/expr';
import { Sim, type Snap } from '../sim/engine';
import { trace, volts, clampAmps, ohms, measure, type Path, type Reading, type Test } from '../sim/diag';
export interface Pin { inst: string; r: string }
import { compare, ownFault, ownWires, roleOf } from '../content/own';
import { judge, val, type Probes, type Want } from '../sim/coach';
export type Req = { t: 'load'; p: Project; rev: number; keep: boolean } | { t: 'run'; speed: number } | { t: 'pause' } | { t: 'step'; n: number } | { t: 'reset' } | { t: 'pins'; pins: Pin[] } | { t: 'until'; at: number | null } | { t: 'break'; b: Break | null } | { t: 'q'; id: number; q: Query };
export interface Break { inst: string; r: string; op: '>' | '<'; v: number }
export type Query = { k: 'trace'; inst: string; port?: string } | { k: 'volts' | 'ohms'; a: End; b: End } | { k: 'amps'; conn: string } | { k: 'measure'; test: Test } | { k: 'scope'; chs: Chan[]; span: number; trig?: { ch: number; v: number; rise: boolean } } | { k: 'save' } | { k: 'judge'; p: Project; wants: Want[]; probes: Probes } | { k: 'role'; p: Project; id: string } | { k: 'effects'; a: Project; b: Project } | { k: 'fault'; p: Project; seed: number } | { k: 'wires'; p: Project; seed: number; level: number } | { k: 'look'; l: { inst: string; r: string }[] };
export interface Chan { a: End; b?: End; r?: string }
export interface Wave { t: number[]; v: Val[][]; note: string[] }
export type Msg = { t: 'snap'; rev: number; run: number; snap: Snap; amps: Record<string, Val>; rec: [number, Val[]][]; state: 'edit' | 'run' | 'pause'; slow: boolean } | { t: 'a'; id: number; r: unknown } | { t: 'err'; rev: number; msg: string };
let s: Sim | null = null, p: Project | null = null, rev = 0, state: 'edit' | 'run' | 'pause' = 'edit', speed = 1, pins: Pin[] = [], rec: [number, Val[]][] = [], debt = 0, last = 0, slow = false, stopAt: number | null = null, timer = 0, brk: Break | null = null; const out = (m: Msg) => postMessage(m);
const send = () => { if (!s) return; out({ t: 'snap', rev, run: s.run, snap: s.snapshot(), amps: Object.fromEntries(s.wireCurrents()), rec, state, slow }); rec = []; };
const note = () => { if (s && pins.length) rec.push([s.t, pins.map(q => s!.read(q.inst, q.r))]); };
const settle = () => { if (!s) return; if (state === 'edit') s.step(1, 1e-6); send(); };
/** Wall time only decides how many fixed steps to take. The numbers depend on simulated time alone. */
function tick() {
  if (state !== 'run' || !s || !p) return; const now = performance.now(), wall = Math.min(0.12, (now - last) / 1000); last = now; debt += wall * speed; const dt = p.sim.dt, every = Math.max(1, Math.round((speed * 0.03) / dt)); let n = 0; slow = false;
  while (debt >= dt) { let k = brk ? 1 : Math.min(every, Math.floor(debt / dt + 1e-9)); const b0 = brk ? s.read(brk.inst, brk.r) : null; if (stopAt !== null) k = Math.min(k, Math.max(1, Math.ceil((stopAt - s.t) / dt - 1e-6))); s.step(k, dt); debt -= k * dt; n += k; note(); if (brk && b0 !== null) { const b1 = s.read(brk.inst, brk.r); if (b1 !== null && (brk.op === '>' ? b0 <= brk.v && b1 > brk.v : b0 >= brk.v && b1 < brk.v)) { state = 'pause'; break; } } if (stopAt !== null && s.t >= stopAt - 1e-9) { stopAt = null; state = 'pause'; break; } if (performance.now() - now > 45) { slow = debt > dt * 4; debt = 0; break; } } if (n || state !== 'run') send();
}
onmessage = (e: MessageEvent<Req>) => {
  const m = e.data; try {
    switch (m.t) {
      case 'load': { const keep = m.keep && s && state !== 'edit'; p = m.p; rev = m.rev; s = new Sim(p, keep ? s : null); if (!keep) { state = 'edit'; debt = 0; rec = []; } settle(); break; }
      case 'run': if (!s) return; if (state === 'edit') { s = new Sim(p!); rec = []; note(); } state = 'run'; speed = m.speed; last = performance.now(); debt = 0; if (!timer) timer = setInterval(tick, 33) as unknown as number; send(); break;
      case 'pause': if (state === 'run') state = 'pause'; send(); break;
      case 'step': if (!s || !p) return; if (state === 'edit') { s = new Sim(p); note(); } state = 'pause'; for (let i = 0; i < m.n; i++) { s.step(1, p.sim.dt); note(); } send(); break;
      case 'reset': if (!p) return; s = new Sim(p); state = 'edit'; debt = 0; rec = []; stopAt = null; settle(); break;
      case 'pins': pins = m.pins; rec = []; note(); break; case 'until': stopAt = m.at; break; case 'break': brk = m.b; break;
      case 'q': { if (!s) return; let r: unknown = null; const q = m.q; if (q.k === 'trace') r = trace(s, q.inst, q.port) satisfies Path[]; else if (q.k === 'volts') r = volts(s, q.a, q.b) satisfies Reading; else if (q.k === 'ohms') r = ohms(s, q.a, q.b); else if (q.k === 'amps') r = clampAmps(s, q.conn); else if (q.k === 'measure') r = measure(s, q.test); else if (q.k === 'save') r = s.save(); else if (q.k === 'judge') r = judge(q.p, q.wants, q.probes); else if (q.k === 'role') r = roleOf(q.p, q.id); else if (q.k === 'effects') r = compare(q.a, q.b); else if (q.k === 'fault') r = ownFault(q.p, q.seed); else if (q.k === 'wires') r = ownWires(q.p, q.seed, q.level); else if (q.k === 'look') { const S = s; r = { t: S.t, v: q.l.map(x => val(S, x)) }; } else if (q.k === 'scope') r = scope(q.chs, q.span, q.trig); out({ t: 'a', id: m.id, r }); break; }
    }
  } catch (x) { if (m.t === 'q') out({ t: 'a', id: m.id, r: { error: (x as Error).message } }); else out({ t: 'err', rev, msg: (x as Error).message }); }
};
/** Looks ahead on a copy of the run. The live run does not move, so an instrument never disturbs what it shows. Audio ports carry an amplitude, so their wave is drawn from it. */
function scope(chs: Chan[], span: number, trig?: { ch: number; v: number; rise: boolean }): Wave {
  const f = new Sim(p!); f.restore(s!.save()); const N = 480, dt = Math.min(span / N, p!.sim.dt), per = Math.max(1, Math.round(span / N / dt)), h = dt === span / N ? dt : span / N / per, w: Wave = { t: [], v: chs.map(() => []), note: chs.map(() => '') }; const syn = chs.map((c, i) => { const r = f.by.get(c.a[0]), q = c.r ? undefined : r?.f.def.sim?.scope?.[c.a[1]]; if (!r || !q) return null; w.note[i] = 'Drawn from the solved level and frequency.'; return () => { const a = f.evn(r, q.peak), z = f.evn(r, q.f), k = q.clip === undefined ? null : f.evn(r, q.clip); return a === null || z === null ? null : (t: number) => { const y = a * Math.sin(2 * Math.PI * z * t); return k === null ? y : Math.max(-k, Math.min(k, y)); }; }; });
  const val = (c: Chan, i: number, t: number): Val => { if (syn[i]) { const g = syn[i]!(); return g ? g(t) : null; } if (c.r) return f.read(c.a[0], c.r); const v = f.read(c.a[0], 'v:' + c.a[1]); if (v === null && !f.net.has(c.a.join('|'))) return f.read(c.a[0], 'd:' + c.a[1]); if (!c.b) return v; const b = f.read(c.b[0], 'v:' + c.b[1]); return v === null || b === null ? null : v - b; }; const at = (k: number) => k * (span / N);
  let pre = 0; if (trig && chs[trig.ch]) { let a = val(chs[trig.ch], trig.ch, 0); for (; pre < N * 2; pre++) { if (!syn[trig.ch]) f.step(per, h); const b = val(chs[trig.ch], trig.ch, at(pre + 1)); if (a !== null && b !== null && (trig.rise ? a < trig.v && b >= trig.v : a > trig.v && b <= trig.v)) break; a = b; } if (pre >= N * 2) { w.note.push('No trigger found. Showing a free run.'); pre = 0; } }
  for (let k = 0; k <= N; k++) { w.t.push(at(k)); chs.forEach((c, i) => w.v[i].push(val(c, i, at(k + (syn[trig?.ch ?? -1] ? pre : 0))))); if (k < N && !syn.every(Boolean)) f.step(per, h); } return w;
}
