import type { Num, Sketch, SketchCon, SketchEnt } from './types';
/** Small geometric constraint solver: damped least squares on point coordinates and radii. */
type Vars = { get: (id: string) => [number, number]; r: (id: string) => number };
const lineOf = (s: Sketch, id: string) => { const l = s.ents.find(e => e.id === id); if (!l || l.t !== 'line') throw new Error('This constraint needs a line.'); return l; };
function residual(s: Sketch, c: SketchCon, g: Vars, num: (n: Num) => number): number[] {
  const dirOf = (id: string) => { const l = lineOf(s, id), a = g.get(l.a), b = g.get(l.b); return [b[0] - a[0], b[1] - a[1]]; };
  const two = (): [[number, number], [number, number]] => { if (c.e.length === 1) { const l = lineOf(s, c.e[0]); return [g.get(l.a), g.get(l.b)]; } return [g.get(c.e[0]), g.get(c.e[1])]; };
  const L = (v: number[]) => Math.hypot(v[0], v[1]) || 1e-9;
  switch (c.t) {
    case 'horizontal': { const [a, b] = two(); return [b[1] - a[1]]; }
    case 'vertical': { const [a, b] = two(); return [b[0] - a[0]]; }
    case 'coincident': { const [a, b] = two(); return [b[0] - a[0], b[1] - a[1]]; }
    case 'distance': { const [a, b] = two(); return [Math.hypot(b[0] - a[0], b[1] - a[1]) - num(c.v ?? 0)]; }
    case 'dx': { const [a, b] = two(); return [Math.abs(b[0] - a[0]) - num(c.v ?? 0)]; }
    case 'dy': { const [a, b] = two(); return [Math.abs(b[1] - a[1]) - num(c.v ?? 0)]; }
    case 'radius': return [g.r(c.e[0]) - num(c.v ?? 0)];
    case 'equal': { const e = s.ents.find(x => x.id === c.e[0]); if (e?.t === 'circle') return [g.r(c.e[0]) - g.r(c.e[1])]; return [L(dirOf(c.e[0])) - L(dirOf(c.e[1]))]; }
    case 'parallel': { const u = dirOf(c.e[0]), v = dirOf(c.e[1]); return [((u[0] * v[1] - u[1] * v[0]) / (L(u) * L(v))) * 10]; }
    case 'perpendicular': { const u = dirOf(c.e[0]), v = dirOf(c.e[1]); return [((u[0] * v[0] + u[1] * v[1]) / (L(u) * L(v))) * 10]; }
    case 'angle': { const u = dirOf(c.e[0]), v = dirOf(c.e[1]), t = (num(c.v ?? 0) * Math.PI) / 180, k = L(u) * L(v); const a = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]); return k ? [Math.sin(Math.abs(a) - t) * 10] : [0]; }
  }
}
export interface SketchResult { sketch: Sketch; ok: boolean; err: number; dof: number; bad: string[]; redundant: number }
export function solveSketch(s: Sketch, num: (n: Num) => number = n => Number(n)): SketchResult {
  const circ = s.ents.filter(e => e.t === 'circle'), pi = new Map(s.pts.map((p, i) => [p.id, i])), ci = new Map(circ.map((c, i) => [c.id, i]));
  const x: number[] = []; s.pts.forEach(p => x.push(p.x, p.y)); circ.forEach(c => x.push(c.r));
  const P = s.pts.length * 2, free = x.map((_, i) => i >= P || !s.pts[i >> 1].fixed);
  const vars = (v: number[]): Vars => ({ get: id => { const i = pi.get(id); if (i === undefined) throw new Error('A constrained point was deleted.'); return [v[2 * i], v[2 * i + 1]]; }, r: id => { const i = ci.get(id); if (i === undefined) throw new Error('This constraint needs a circle.'); return v[P + i]; } });
  const arcs = s.ents.filter((e): e is SketchEnt & { t: 'arc' } => e.t === 'arc');
  const F = (v: number[]) => { const g = vars(v); const r = s.cons.flatMap(c => residual(s, c, g, num)); for (const a of arcs) { const c = g.get(a.c), p = g.get(a.a), q = g.get(a.b); r.push(Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1])); } return r; };
  const n = x.length; let f = F(x), lam = 1e-3, J: number[][] = [];
  const jac = (v: number[], f0: number[]) => { const M = f0.map(() => new Array(n).fill(0) as number[]); for (let j = 0; j < n; j++) if (free[j]) { const o = v[j], h = 1e-6 * Math.max(1, Math.abs(o)); v[j] = o + h; const f1 = F(v); v[j] = o; for (let i = 0; i < f0.length; i++) M[i][j] = (f1[i] - f0[i]) / h; } return M; };
  const sse = (r: number[]) => r.reduce((a, b) => a + b * b, 0);
  for (let it = 0; it < 80 && f.length && sse(f) > 1e-20; it++) {
    J = jac(x, f);
    const A = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => J.reduce((q, row) => q + row[a] * row[b], 0) + (a === b ? lam + (free[a] ? 0 : 1) : 0)));
    const g = Array.from({ length: n }, (_, a) => -J.reduce((q, row, i) => q + row[a] * f[i], 0)); const dx = gauss(A, g); if (!dx) break;
    const x2 = x.map((v, i) => v + (free[i] ? dx[i] : 0)), f2 = F(x2);
    if (sse(f2) < sse(f)) { x2.forEach((v, i) => (x[i] = v)); f = f2; lam = Math.max(1e-12, lam / 8); } else { lam *= 10; if (lam > 1e8) break; }
  }
  const rk = f.length ? rank(jac(x, f)) : 0, nf = free.filter(Boolean).length, err = Math.sqrt(sse(f)), g = vars(x);
  const bad = s.cons.filter(c => residual(s, c, g, num).some(r => Math.abs(r) > 1e-3)).map(c => c.id);
  const out: Sketch = { ...s, pts: s.pts.map((p, i) => ({ ...p, x: x[2 * i], y: x[2 * i + 1] })), ents: s.ents.map(e => (e.t === 'circle' ? { ...e, r: Math.max(0.001, x[P + ci.get(e.id)!]) } : e)) };
  return { sketch: bad.length ? s : out, ok: !bad.length, err, dof: nf - rk, bad, redundant: f.length - rk };
}
export function gauss(A: number[][], b: number[]): number[] | null {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-18) return null; [M[c], M[p]] = [M[p], M[c]]; for (let r = c + 1; r < n; r++) { const k = M[r][c] / M[c][c]; if (k) for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j]; } }
  const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let v = M[i][n]; for (let j = i + 1; j < n; j++) v -= M[i][j] * x[j]; x[i] = v / M[i][i]; } return x;
}
export function rank(J: number[][], tol = 1e-6): number {
  const M = J.map(r => [...r]); let rk = 0; const n = M[0]?.length ?? 0;
  for (let c = 0; c < n && rk < M.length; c++) { let p = rk; for (let r = rk + 1; r < M.length; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < tol) continue; [M[rk], M[p]] = [M[p], M[rk]]; for (let r = rk + 1; r < M.length; r++) { const k = M[r][c] / M[rk][c]; for (let j = c; j < n; j++) M[r][j] -= k * M[rk][j]; } rk++; }
  return rk;
}
/** Closed loops as point lists. Open chains are reported, never guessed shut. */
export function loops(s: Sketch, seg = 48): { loops: [number, number][][]; open: string[] } {
  const P = new Map(s.pts.map(p => [p.id, [p.x, p.y] as [number, number]])), out: [number, number][][] = [], open: string[] = [];
  const rep = new Map<string, string>(); const find = (a: string): string => (rep.get(a) && rep.get(a) !== a ? find(rep.get(a)!) : a);
  s.pts.forEach((p, i) => { const q = s.pts.slice(0, i).find(o => Math.hypot(o.x - p.x, o.y - p.y) < 1e-3); rep.set(p.id, q ? find(q.id) : p.id); });
  const arcPts = (c: [number, number], a: [number, number], b: [number, number]) => { const r = Math.hypot(a[0] - c[0], a[1] - c[1]), t0 = Math.atan2(a[1] - c[1], a[0] - c[0]); let t1 = Math.atan2(b[1] - c[1], b[0] - c[0]); if (t1 <= t0 + 1e-9) t1 += 2 * Math.PI; const n = Math.max(2, Math.ceil(((t1 - t0) / (2 * Math.PI)) * seg)); return Array.from({ length: n + 1 }, (_, i) => [c[0] + r * Math.cos(t0 + ((t1 - t0) * i) / n), c[1] + r * Math.sin(t0 + ((t1 - t0) * i) / n)] as [number, number]); };
  type Ed = { id: string; a: string; b: string; pts: [number, number][] }; const ed: Ed[] = [];
  for (const e of s.ents) { if (e.con) continue; if (e.t === 'circle') { const c = P.get(e.c)!; out.push(Array.from({ length: seg }, (_, i) => [c[0] + e.r * Math.cos((2 * Math.PI * i) / seg), c[1] + e.r * Math.sin((2 * Math.PI * i) / seg)])); } else if (e.t === 'line') ed.push({ id: e.id, a: find(e.a), b: find(e.b), pts: [P.get(e.a)!, P.get(e.b)!] }); else ed.push({ id: e.id, a: find(e.a), b: find(e.b), pts: arcPts(P.get(e.c)!, P.get(e.a)!, P.get(e.b)!) }); }
  while (ed.length) {
    const first = ed.shift()!, path = [...first.pts], ids = [first.id]; let end = first.b;
    while (end !== first.a) { const i = ed.findIndex(e => e.a === end || e.b === end); if (i < 0) break; const [e] = ed.splice(i, 1), fwd = e.a === end; path.push(...(fwd ? e.pts : [...e.pts].reverse()).slice(1)); ids.push(e.id); end = fwd ? e.b : e.a; }
    if (end === first.a && path.length > 3) { path.pop(); out.push(path); } else open.push(...ids);
  }
  return { loops: out.map(l => (area(l) < 0 ? [...l].reverse() : l)), open };
}
export const area = (l: [number, number][]) => l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]; return a + (p[0] * q[1] - q[0] * p[1]) / 2; }, 0);
/** Trim a line at its nearest crossings around the clicked position. */
export function trim(s: Sketch, id: string, at: [number, number]): Sketch {
  const l = s.ents.find(e => e.id === id); if (!l || l.t !== 'line') throw new Error('Trim works on straight lines. Delete a circle or arc instead.');
  const p = (i: string) => s.pts.find(q => q.id === i)!, A = p(l.a), B = p(l.b), dx = B.x - A.x, dy = B.y - A.y, L2 = dx * dx + dy * dy, ts: number[] = [];
  for (const e of s.ents) if (e.id !== id) {
    if (e.t === 'line') { const c = p(e.a), d = p(e.b), ex = d.x - c.x, ey = d.y - c.y, k = dx * ey - dy * ex; if (Math.abs(k) < 1e-9) continue; const t = ((c.x - A.x) * ey - (c.y - A.y) * ex) / k, u = ((c.x - A.x) * dy - (c.y - A.y) * dx) / k; if (t > 1e-6 && t < 1 - 1e-6 && u >= -1e-6 && u <= 1 + 1e-6) ts.push(t); }
    else { const c = p(e.c), r = e.t === 'circle' ? e.r : Math.hypot(p(e.a).x - c.x, p(e.a).y - c.y), fx = A.x - c.x, fy = A.y - c.y, b = 2 * (fx * dx + fy * dy), q = b * b - 4 * L2 * (fx * fx + fy * fy - r * r); if (q >= 0) for (const g of [-1, 1]) { const t = (-b + g * Math.sqrt(q)) / (2 * L2); if (t > 1e-6 && t < 1 - 1e-6) ts.push(t); } }
  }
  if (!ts.length) throw new Error('Nothing crosses this line, so there is no place to trim to.');
  const t0 = ((at[0] - A.x) * dx + (at[1] - A.y) * dy) / L2, lo = Math.max(0, ...ts.filter(t => t < t0)), hi = Math.min(1, ...ts.filter(t => t > t0)), pts = [...s.pts], ents = s.ents.filter(e => e.id !== id), nid = (k: string) => `${id}${k}${pts.length}`;
  const mk = (t: number, k: string) => { const q = { id: nid(k), x: A.x + dx * t, y: A.y + dy * t }; pts.push(q); return q.id; };
  if (lo > 1e-6) ents.push({ id: id + 'l', t: 'line', a: l.a, b: mk(lo, 'p') }); if (hi < 1 - 1e-6) ents.push({ id: id + 'r', t: 'line', a: mk(hi, 'q'), b: l.b });
  return { ...s, pts, ents, cons: s.cons.filter(c => !c.e.includes(id)) };
}
