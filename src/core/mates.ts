import { add, axisAngle, cross, dot, norm, place, qmul, qnorm, rot, sub, len } from './math3';
import { gauss, rank } from './sketch';
import { evalN3, flatten } from './flat';
import { params } from './geom';
import type { End, Mate, Project, Quat, V3 } from './types';
export interface FrameW { at: V3; z: V3; x: V3 }
export function frameLocal(p: Project, e: End): FrameW {
  const i = p.instances[e[0]], d = p.defs[i?.def]; if (!d) throw new Error('A mated part is missing.'); const f = d.frames?.find(f => f.id === e[1]), q = d.ports?.find(q => q.id === e[1]), pp = params(d, i.p);
  if (!f && !q && e[1] !== 'origin') throw new Error(`${i.name} has no attachment point "${e[1]}".`); const z = norm(f?.dir ?? q?.dir ?? [0, 0, 1]), x = norm(f?.x ?? (Math.abs(z[0]) < 0.9 ? sub([1, 0, 0], [z[0] * z[0], z[0] * z[1], z[0] * z[2]]) : sub([0, 1, 0], [z[1] * z[0], z[1] * z[1], z[1] * z[2]])));
  return { at: evalN3(d, pp, f?.at ?? q?.at), z, x };
}
type Pl = { pos: V3; rot: Quat };
const W = (pl: Pl, f: FrameW): FrameW => ({ at: place(pl, f.at), z: rot(pl.rot, f.z), x: rot(pl.rot, f.x) });
/** Residuals only for the freedoms each mate really removes. Lengths in mm, directions scaled by 20 mm. */
function res(m: Mate, a: FrameW, b: FrameW): number[] {
  const s = 20, d = sub(a.at, b.at), al = (u: V3, v: V3) => { const c = cross(u, v); return [c[0] * s, c[1] * s, c[2] * s]; }, sg = m.flip ? 1 : -1, bz: V3 = [b.z[0] * sg, b.z[1] * sg, b.z[2] * sg], face = () => { const c = sub(a.z, bz); return [c[0] * s, c[1] * s, c[2] * s]; }, off = (): V3 => { const k = dot(d, b.z); return sub(d, [b.z[0] * k, b.z[1] * k, b.z[2] * k]); };
  switch (m.type) {
    case 'coincident': return [dot(d, b.z), ...face()]; case 'concentric': return [...off(), ...al(a.z, b.z)]; case 'distance': return [dot(d, b.z) - (m.v ?? 0), ...al(a.z, b.z)];
    case 'angle': { const c = dot(a.z, b.z); return [(c - Math.cos(m.v ?? 0)) * s]; } case 'hinge': case 'shaft': return [...d, ...al(a.z, b.z)]; case 'slider': return [...off(), ...al(a.z, b.z), ...al(a.x, b.x)]; case 'fixed': { const c = sub(a.x, b.x); return [...d, ...face(), c[0] * s, c[1] * s, c[2] * s]; }
  }
}
export interface MateResult { pose: Pl; ok: boolean; err: number; free: number; redundant: boolean; text: string; travel: Record<string, number> }
export const FREE: Record<string, string> = { fixed: 'nothing', coincident: 'slide in two directions and spin', concentric: 'slide along and spin about the axis', distance: 'slide in two directions and spin', angle: 'move freely at a set tilt', hinge: 'rotate about the hinge axis', shaft: 'rotate about the shaft', slider: 'slide along one axis' };
export function solveMates(p: Project, id: string, extra?: Mate, start?: Pl): MateResult {
  const ms = [...Object.values(p.mates), ...(extra ? [extra] : [])].filter(m => m.a[0] === id || m.b[0] === id), i = p.instances[id]; let pl: Pl = start ?? { pos: i.pos, rot: i.rot };
  const other = (e: End): Pl => p.instances[e[0]], F = (q: Pl) => ms.flatMap(m => (m.a[0] === id ? res(m, W(q, frameLocal(p, m.a)), W(other(m.b), frameLocal(p, m.b))) : res(m, W(other(m.a), frameLocal(p, m.a)), W(q, frameLocal(p, m.b)))));
  const step = (q: Pl, v: number[]): Pl => ({ pos: add(q.pos, v.slice(0, 3) as V3), rot: qnorm(qmul(axisAngle([v[3], v[4], v[5]], Math.hypot(v[3], v[4], v[5]) / 20), q.rot)) }), sse = (r: number[]) => r.reduce((a, b) => a + b * b, 0);
  const jac = (q: Pl, f0: number[]) => { const c = [0, 1, 2, 3, 4, 5].map(k => { const v = [0, 0, 0, 0, 0, 0]; v[k] = 1e-4; return F(step(q, v)); }); return f0.map((_, r) => c.map(f => (f[r] - f0[r]) / 1e-4)); };
  let f = F(pl), lam = 1e-3; if (sse(f) > 1e-12) { // a small nudge leaves exact 180° saddle points
    const n = step(pl, [0, 0, 0, 0.02, 0.013, 0.017]); if (ms.some(m => m.type !== 'angle')) { pl = n; f = F(pl); } }
  for (let it = 0; it < 200 && sse(f) > 1e-14; it++) { const J = jac(pl, f), A = [0, 1, 2, 3, 4, 5].map(a => [0, 1, 2, 3, 4, 5].map(b => J.reduce((q, r) => q + r[a] * r[b], 0) + (a === b ? lam : 0))), g = [0, 1, 2, 3, 4, 5].map(a => -J.reduce((q, r, k) => q + r[a] * f[k], 0)), dx = gauss(A, g); if (!dx) break; const m = Math.max(1, Math.hypot(dx[3], dx[4], dx[5]) / 20); const q = step(pl, dx.map(x => x / m)), f2 = F(q); if (sse(f2) < sse(f)) { pl = q; f = f2; lam = Math.max(1e-10, lam / 5); } else if ((lam *= 8) > 1e9) break; }
  const J = f.length ? jac(pl, f) : [], rk = f.length ? rank(J, 1e-3) : 0, err = Math.sqrt(sse(f)), ok = err < 0.01, sumRank = ms.reduce((a, m) => a + ({ fixed: 6, coincident: 3, concentric: 4, distance: 3, angle: 1, hinge: 5, shaft: 5, slider: 5 } as Record<string, number>)[m.type], 0), travel: Record<string, number> = {}; let lim = '';
  for (const m of ms) { const A = m.a[0] === id ? W(pl, frameLocal(p, m.a)) : W(other(m.a), frameLocal(p, m.a)), B = m.b[0] === id ? W(pl, frameLocal(p, m.b)) : W(other(m.b), frameLocal(p, m.b)); if (m.type === 'slider' || m.type === 'concentric') travel[m.id] = dot(sub(A.at, B.at), B.z); if (m.type === 'hinge' || m.type === 'shaft') travel[m.id] = Math.atan2(dot(cross(B.x, A.x), B.z), dot(A.x, B.x)); if (m.lim && travel[m.id] !== undefined && (travel[m.id] < m.lim[0] - 1e-6 || travel[m.id] > m.lim[1] + 1e-6)) lim = ` It is outside its travel limit (${m.lim.map(x => (m.type === 'hinge' || m.type === 'shaft' ? ((x * 180) / Math.PI).toFixed(0) + '°' : x.toFixed(1) + ' mm')).join(' to ')}).`; }
  const free = 6 - rk, redundant = ok && sumRank > rk; return { pose: pl, ok: ok && !lim, err, free, redundant, travel, text: (ok ? `${free} free movement${free === 1 ? '' : 's'} left${ms.length === 1 ? `: can ${FREE[ms[0].type]}` : ''}.${redundant ? ' Some mates repeat the same constraint (overconstrained but consistent).' : ''}` : `These mates conflict. The best position still misses by ${err.toFixed(2)} mm.`) + lim };
}
/** Move one part along its remaining freedom, respecting limits. */
export function drive(p: Project, mateId: string, v: number): Pl { const m = p.mates[mateId]; if (!m) throw new Error('That mate no longer exists.'); const id = m.a[0], x = m.lim ? Math.max(m.lim[0], Math.min(m.lim[1], v)) : v, cur = solveMates(p, id), B = W(p.instances[m.b[0]], frameLocal(p, m.b)), dv = x - (cur.travel[mateId] ?? 0); if (m.type === 'slider' || m.type === 'concentric') return { pos: add(cur.pose.pos, [B.z[0] * dv, B.z[1] * dv, B.z[2] * dv]), rot: cur.pose.rot }; const q = axisAngle(B.z, dv); return { pos: add(B.at, rot(q, sub(cur.pose.pos, B.at))), rot: qmul(q, cur.pose.rot) }; }
/** How far one mate is from being true right now, in millimetres. */
export function mateGap(p: Project, m: Mate): number { const A = p.instances[m.a[0]], B = p.instances[m.b[0]]; if (!A || !B) return Infinity; try { return Math.hypot(...res(m, W(A, frameLocal(p, m.a)), W(B, frameLocal(p, m.b)))); } catch { return Infinity; } }
export const wireLen = (pts: V3[]) => pts.slice(1).reduce((a, q, i) => a + len(sub(q, pts[i])), 0);
void flatten;
