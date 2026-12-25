/** Modified nodal analysis. Ideal wires are merged into nets before this point, so no resistance is invented for them.
 *  Reactive parts use backward Euler (first order, L-stable). Diodes, limits, regulators and power loads iterate to a consistent state. */
export type NEl =
  | { k: 'R'; id: string; a: number; b: number; R: number } | { k: 'I'; id: string; a: number; b: number; I: number }
  | { k: 'V'; id: string; a: number; b: number; V: number; R: number; I?: number } | { k: 'C'; id: string; a: number; b: number; C: number; v0: number }
  | { k: 'L'; id: string; a: number; b: number; L: number; R: number; i0: number } | { k: 'D'; id: string; a: number; b: number; vf: number; r: number; exp?: { Is: number; nVt: number } }
  | { k: 'S'; id: string; a: number; b: number; on: boolean; R: number } | { k: 'Q'; id: string; a: number; b: number; g: number; vth: number; R: number }
  | { k: 'P'; id: string; a: number; b: number; P: number; vmin: number } | { k: 'REG'; id: string; a: number; b: number; g: number; V: number; drop: number; I: number; Iq: number; eff: number | null; on: boolean }
  | { k: 'M'; id: string; a: number; b: number; R: number; E: number; I?: number };
export interface Sol { v: (number | null)[]; i: Record<string, number | null>; p: Record<string, number | null>; comp: number[]; ref: number[]; errors: { ids: string[]; msg: string }[]; mode: Record<string, string>; iters: number; kcl: number; balance: number; ok: boolean }
export const GMIN = 1e-9;
const CAP = 120;
/** Voltages count from a ground terminal. With cells in a row that is the minus side at the bottom, not one that is also the next cell's plus side. */
const zero = (nodes: number[], es: NEl[], gnd: Set<number>) => { const V = es.filter(e => e.k === 'V'), up = new Set(V.map(e => e.a)); return nodes.find(x => gnd.has(x) && !up.has(x)) ?? V.find(e => !up.has(e.b))?.b ?? nodes.find(x => gnd.has(x)) ?? nodes[0]; };
export function solve(n: number, els: NEl[], gnd: Set<number>, dt: number | null, mode0: Record<string, string> = {}, names: (id: string) => string = s => s): Sol {
  // Conductive islands. Each gets its own reference, so nodes in different islands have no voltage between them.
  const up = Array.from({ length: n }, (_, i) => i), find = (x: number): number => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; }, un = (a: number, b: number) => { up[find(a)] = find(b); };
  for (const e of els) { if (e.k === 'S' && !e.on) continue; un(e.a, e.b); if (e.k === 'REG') un(e.g, e.a); }
  const sol: Sol = { v: new Array(n).fill(null), i: {}, p: {}, comp: up.map((_, i) => find(i)), ref: [], errors: [], mode: {}, iters: 0, kcl: 0, balance: 0, ok: true };
  const groups = new Map<number, number[]>(); for (let i = 0; i < n; i++) { const r = find(i); (groups.get(r) ?? groups.set(r, []).get(r)!).push(i); }
  const byc = new Map<number, NEl[]>(); for (const e of els) { const r = find(e.a); (byc.get(r) ?? byc.set(r, []).get(r)!).push(e); }
  for (const [r, nodes] of groups) { const es = byc.get(r) ?? []; const ref = zero(nodes, es, gnd); sol.ref.push(ref); if (nodes.length === 1 && !es.some(e => e.a === e.b)) { sol.v[nodes[0]] = es.length || gnd.has(nodes[0]) ? 0 : null; continue; } island(nodes, es, ref, dt, mode0, sol, names); }
  sol.ok = !sol.errors.length; return sol;
}
function island(nodes: number[], es: NEl[], ref: number, dt: number | null, mode0: Record<string, string>, sol: Sol, nm: (s: string) => string) {
  const fail = (ids: string[], msg: string) => { sol.errors.push({ ids, msg }); for (const x of nodes) sol.v[x] = null; for (const e of es) { sol.i[e.id] = null; sol.p[e.id] = null; } };
  const ideal: [NEl, number][] = [];
  for (const e of es) {
    for (const [k, v] of Object.entries(e)) if (typeof v === 'number' && !Number.isFinite(v)) return fail([e.id], `${nm(e.id)} has no usable value for ${k}. The circuit was not solved.`);
    if ((e.k === 'R' || e.k === 'V' || e.k === 'S' || e.k === 'M') && e.R < 0) return fail([e.id], `${nm(e.id)} has a negative resistance.`);
    if (e.k === 'V' && e.a === e.b && e.R === 0 && e.V !== 0 && e.I === undefined) return fail([e.id], `${nm(e.id)} is an ideal source with its terminals shorted together. The current has no finite answer. Add internal resistance or a current limit, or remove the short.`);
    if ((e.k === 'V' && e.R === 0 && e.I === undefined) || (e.k === 'S' && e.on && e.R === 0) || (e.k === 'R' && e.R === 0)) ideal.push([e, e.k === 'V' ? e.V : 0]);
  }
  { // Loops made only of ideal voltages are either contradictory or have no unique current.
    const pot = new Map<number, [number, number]>(), root = (x: number): [number, number] => { const p = pot.get(x); if (!p || p[0] === x) return [x, 0]; const [r, v] = root(p[0]); return [r, v + p[1]]; }, seen: NEl[] = [];
    for (const [e, V] of ideal) { const [ra, va] = root(e.a), [rb, vb] = root(e.b); if (ra === rb) { const has = V !== 0 || seen.some(s => s.k === 'V'); if (e.a === e.b && V === 0) { seen.push(e); continue; } const ids = [e.id, ...seen.filter(s => s.k === 'V' && root(s.a)[0] === ra).map(s => s.id)]; if (Math.abs(va - vb - V) > 1e-9) return fail([...new Set(ids)], `Contradictory ideal sources: ${[...new Set(ids)].map(nm).join(' and ')} force different voltages on the same two nodes. No solution exists.`); if (has && e.k === 'V') return fail(ids, `${ids.map(nm).join(' and ')} are identical ideal sources in parallel. The share of current between them is undefined. Give them internal resistance.`); if (e.k !== 'V') { (e as { R: number }).R = 1e-6; } } else { pot.set(ra, [rb, V - va + vb]); } seen.push(e); }
  }
  const idx = new Map<number, number>(); nodes.forEach(x => { if (x !== ref) idx.set(x, idx.size); }); const nn = idx.size;
  const mode: Record<string, string> = {}, flips: Record<string, number> = {}; for (const e of es) mode[e.id] = mode0[e.id] ?? (e.k === 'D' ? 'off' : e.k === 'P' ? 'on' : e.k === 'REG' ? 'reg' : 'cv');
  // A load that always takes the same power cannot feed itself. If nothing but such loads reaches its terminals, it has no supply and stays off.
  const starved = new Set<string>(); if (es.some(e => e.k === 'P')) { const u = new Map<number, number>(nodes.map(x => [x, x])), f = (x: number): number => { while (u.get(x) !== x) x = u.get(x)!; return x; }; for (const e of es) if (e.k !== 'P' && !(e.k === 'S' && !e.on)) { u.set(f(e.a), f(e.b)); if (e.k === 'REG') u.set(f(e.g), f(e.a)); } for (const e of es) if (e.k === 'P' && f(e.a) !== f(e.b)) { starved.add(e.id); mode[e.id] = 'off'; } }
  const br = new Map<string, number>(); let nb = 0; for (const e of es) if (['V', 'L', 'D', 'REG', 'M'].includes(e.k) || (e.k === 'S' && e.on && e.R === 0) || (e.k === 'R' && e.R === 0)) br.set(e.id, nn + nb++);
  const N = nn + nb; let x: Float64Array = new Float64Array(N), last: Float64Array = new Float64Array(N); const vd: Record<string, number> = {}, ki: Record<string, number> = {};
  for (const e of es) { if (e.k === 'D' && e.exp) vd[e.id] = 0.6; if (e.k === 'P') vd[e.id] = Math.max(e.vmin, 1) * 1.2; if (e.k === 'REG') ki[e.id] = 1; }
  const V = (i: number) => (i === ref ? 0 : x[idx.get(i)!]); const M = Array.from({ length: N }, () => new Float64Array(N + 1)); let ok = false, it = 0;
  for (; it < CAP; it++) {
    for (const r of M) r.fill(0);
    const at = (i: number) => (i === ref ? -1 : idx.get(i)!), G = (a: number, b: number, g: number) => { const i = at(a), j = at(b); if (i >= 0) M[i][i] += g; if (j >= 0) M[j][j] += g; if (i >= 0 && j >= 0) { M[i][j] -= g; M[j][i] -= g; } }, J = (a: number, b: number, c: number) => { const i = at(a), j = at(b); if (i >= 0) M[i][N] -= c; if (j >= 0) M[j][N] += c; };
    /** Branch: va − vb − z·j = E, with j flowing into the element at a. */
    const B = (id: string, a: number, b: number, z: number, E: number) => { const k = br.get(id)!, i = at(a), j = at(b); if (i >= 0) { M[i][k] += 1; M[k][i] += 1; } if (j >= 0) { M[j][k] -= 1; M[k][j] -= 1; } M[k][k] -= z; M[k][N] += E; };
    const F = (id: string, a: number, b: number, c: number) => { const k = br.get(id)!, i = at(a), j = at(b); if (i >= 0) M[i][k] += 1; if (j >= 0) M[j][k] -= 1; M[k][k] = 1; M[k][N] = c; };
    for (const e of es) switch (e.k) {
      case 'R': e.R === 0 ? B(e.id, e.a, e.b, 0, 0) : G(e.a, e.b, 1 / e.R); break; case 'I': J(e.a, e.b, e.I); break;
      case 'V': mode[e.id] === 'cv' ? B(e.id, e.a, e.b, e.R, e.V) : F(e.id, e.a, e.b, mode[e.id] === 'cc' ? -e.I! : e.I!); break;
      case 'M': mode[e.id] === 'cv' ? B(e.id, e.a, e.b, e.R, e.E) : F(e.id, e.a, e.b, mode[e.id] === 'cc' ? e.I! : -e.I!); break;
      case 'C': if (dt) { G(e.a, e.b, e.C / dt); J(e.a, e.b, (-e.C / dt) * e.v0); } else B2(e.id, e, G); break;
      case 'L': dt ? B(e.id, e.a, e.b, e.R + e.L / dt, (-e.L / dt) * e.i0) : B(e.id, e.a, e.b, e.R, 0); break;
      case 'D': if (e.exp) { const v0 = vd[e.id], q = Math.exp(Math.min(80, v0 / e.exp.nVt)), g = Math.max(1e-12, (e.exp.Is * q) / e.exp.nVt), i0 = e.exp.Is * (q - 1); G(e.a, e.b, g); J(e.a, e.b, i0 - g * v0); M[br.get(e.id)!][br.get(e.id)!] = 1; } else if (mode[e.id] === 'on') B(e.id, e.a, e.b, e.r, e.vf); else { G(e.a, e.b, GMIN); M[br.get(e.id)!][br.get(e.id)!] = 1; } break;
      case 'S': if (e.on) e.R === 0 ? B(e.id, e.a, e.b, 0, 0) : G(e.a, e.b, 1 / e.R); break; case 'Q': G(e.a, e.b, mode[e.id] === 'on' ? 1 / Math.max(e.R, 1e-6) : GMIN); break;
      case 'P': if (mode[e.id] === 'on' && e.P > 0) { const v = vd[e.id]; G(e.a, e.b, -e.P / (v * v)); J(e.a, e.b, (2 * e.P) / v); } else G(e.a, e.b, GMIN); break;
      case 'REG': { const k = br.get(e.id)!, o = at(e.b), i = at(e.a), g = at(e.g), m = mode[e.id]; if (o >= 0) M[o][k] += 1; if (m === 'reg') { if (o >= 0) M[k][o] += 1; if (g >= 0) M[k][g] -= 1; M[k][N] = e.V; } else if (m === 'drop') { if (o >= 0) M[k][o] += 1; if (i >= 0) M[k][i] -= 1; M[k][N] = -Math.max(0, e.drop); } else { M[k][k] = 1; M[k][N] = m === 'lim' ? -e.I : 0; }
        const c = m === 'off' ? 0 : e.eff === null || m === 'drop' ? 1 : ki[e.id]; if (i >= 0) M[i][k] -= c; if (g >= 0) M[g][k] += c - 1; J(e.a, e.g, m === 'off' ? 0 : e.Iq); G(e.b, e.g, GMIN); G(e.a, e.g, GMIN); break; }
    }
    const y = lu(M, N); if (!y) return fail(es.filter(e => e.k === 'V').map(e => e.id), `This part of the circuit has no unique solution (${es.length} elements). Look for a loop of ideal sources or a section with no return path.`);
    x = y; let changed = false; const set = (id: string, m: string) => { if (mode[id] !== m) { flips[id] = (flips[id] ?? 0) + 1; mode[id] = m; changed = true; } };
    for (const e of es) {
      const v = V(e.a) - V(e.b), j = br.has(e.id) ? x[br.get(e.id)!] : 0;
      if (e.k === 'D') { if (e.exp) { const o = vd[e.id], { nVt, Is } = e.exp, vc = nVt * Math.log(nVt / (Math.SQRT2 * Is)); let w = v; if (w > vc && Math.abs(w - o) > 2 * nVt) w = o > 0 ? o + nVt * Math.log(Math.max(1e-3, 1 + (w - o) / nVt)) : nVt * Math.log(Math.max(1e-9, w / nVt)); if (Math.abs(w - o) > 1e-9) changed = true; vd[e.id] = w; } else if (mode[e.id] === 'on') { if (j < -1e-12) set(e.id, 'off'); } else if (v > e.vf + 1e-9) set(e.id, 'on'); }
      else if (e.k === 'Q') set(e.id, V(e.g) - V(e.b) >= e.vth ? 'on' : 'off');
      else if (e.k === 'V' && e.I !== undefined) { if (mode[e.id] === 'cv') { if (-j > e.I * (1 + 1e-9)) set(e.id, 'cc'); else if (j > e.I * (1 + 1e-9)) set(e.id, 'cc-'); } else if (mode[e.id] === 'cc' ? v > e.V - e.R * e.I + 1e-9 : v < e.V + e.R * e.I - 1e-9) set(e.id, 'cv'); }
      else if (e.k === 'M' && e.I !== undefined) { if (mode[e.id] === 'cv') { if (j > e.I * (1 + 1e-9)) set(e.id, 'cc'); else if (j < -e.I * (1 + 1e-9)) set(e.id, 'cc-'); } else { const jj = (v - e.E) / Math.max(e.R, 1e-9); if (Math.abs(jj) < e.I) set(e.id, 'cv'); } }
      else if (e.k === 'P') { const lim = Math.max(e.vmin, 1e-3); if (mode[e.id] === 'on') { if (v < lim || (flips[e.id] ?? 0) > 6) { if ((flips[e.id] ?? 0) > 6) { if (mode[e.id] !== 'low') { mode[e.id] = 'low'; changed = true; } } else set(e.id, 'off'); } else { if (Math.abs(v - vd[e.id]) > 1e-9 * Math.max(1, v)) changed = true; vd[e.id] = v; } } else if (mode[e.id] === 'off' && !starved.has(e.id) && v >= lim * 1.0001 && (flips[e.id] ?? 0) <= 6) { vd[e.id] = v; set(e.id, 'on'); } }
      else if (e.k === 'REG') { const vi = V(e.a) - V(e.g), vo = V(e.b) - V(e.g), m = mode[e.id], io = -j, k = e.eff === null ? 1 : Math.max(0, vo) / (e.eff * Math.max(vi, 0.05)); if ((flips[e.id] ?? 0) > 12) { continue; } if (!e.on || vi < 0.3) set(e.id, 'off'); else if (m === 'off') set(e.id, vi >= e.V + e.drop ? 'reg' : 'drop'); else if (m === 'reg') { if (io > e.I * (1 + 1e-9)) set(e.id, 'lim'); else if (vi < e.V + e.drop - 1e-9) set(e.id, e.drop < 0 ? 'off' : 'drop'); } else if (m === 'drop') { if (vi >= e.V + e.drop) set(e.id, 'reg'); else if (io > e.I * (1 + 1e-9)) set(e.id, 'lim'); } else if (m === 'lim' && vo > Math.min(e.V, vi - Math.max(0, e.drop)) + 1e-9) set(e.id, vi >= e.V + e.drop ? 'reg' : 'drop'); if (e.eff !== null && Math.abs(k - ki[e.id]) > 1e-10 * Math.max(1, k)) { changed = true; ki[e.id] = k; } }
    }
    const nonlin = es.some(e => (e.k === 'D' && e.exp) || e.k === 'P' || (e.k === 'REG' && e.eff !== null)); let dx = 0; for (let i = 0; i < N; i++) dx = Math.max(dx, Math.abs(x[i] - last[i])); last = x; if (!changed && (it > 0 || !nonlin) && (!nonlin || dx < 1e-7)) { ok = true; break; }
  }
  sol.iters = Math.max(sol.iters, it + 1); if (!ok) return fail(es.filter(e => ['D', 'P', 'REG', 'V', 'M'].includes(e.k)).map(e => e.id), `The solver did not settle within ${CAP} iterations. No values are shown for this section. Try more source voltage, less load or a smaller time step.`);
  for (const q of nodes) sol.v[q] = V(q); const kcl = new Map<number, number>(), cur = (q: number, c: number) => kcl.set(q, (kcl.get(q) ?? 0) + c); let bal = 0, tot = 0;
  for (const e of es) {
    const v = V(e.a) - V(e.b); let i = 0, p: number; const j = br.has(e.id) ? x[br.get(e.id)!] : 0, md = mode[e.id];
    switch (e.k) { case 'R': i = e.R === 0 ? j : v / e.R; break; case 'I': i = e.I; break; case 'C': i = dt ? (e.C / dt) * (v - e.v0) : v * 1e-12; break; case 'D': i = e.exp ? e.exp.Is * (Math.exp(Math.min(80, v / e.exp.nVt)) - 1) : md === 'on' ? j : v * GMIN; break; case 'S': i = !e.on ? 0 : e.R === 0 ? j : v / e.R; break; case 'Q': i = md === 'on' ? v / Math.max(e.R, 1e-6) : v * GMIN; break; case 'P': i = md === 'on' && e.P > 0 ? e.P / v : v * GMIN; break; default: i = j; }
    p = v * i; if (e.k === 'REG') { const io = -j, vi = V(e.a) - V(e.g), vo = V(e.b) - V(e.g), c = md === 'off' ? 0 : e.eff === null || md === 'drop' ? 1 : ki[e.id], ii = c * io + (md === 'off' ? 0 : e.Iq) + vi * GMIN; p = vi * ii - vo * (io - vo * GMIN); cur(e.a, ii); cur(e.b, j + vo * GMIN); cur(e.g, -ii - j - vo * GMIN); i = io; sol.i[e.id + '.in'] = ii; } else { cur(e.a, i); cur(e.b, -i); }
    sol.i[e.id] = i; sol.p[e.id] = p; sol.mode[e.id] = e.k === 'P' && md === 'off' && v < GMIN ? 'off' : md; bal += p; tot += Math.abs(p);
  }
  const mx = Math.max(1e-6, ...es.map(e => Math.abs(sol.i[e.id] ?? 0))); for (const [, c] of kcl) sol.kcl = Math.max(sol.kcl, Math.abs(c) / mx); sol.balance = Math.max(sol.balance, tot > 1e-12 ? Math.abs(bal) / tot : 0);
}
function B2(_: string, e: { a: number; b: number }, G: (a: number, b: number, g: number) => void) { G(e.a, e.b, 1e-12); }
export function lu(M: Float64Array[], N: number): Float64Array | null {
  for (let c = 0; c < N; c++) { let p = c, best = Math.abs(M[c][c]); for (let r = c + 1; r < N; r++) { const v = Math.abs(M[r][c]); if (v > best) { best = v; p = r; } } if (!(best > 1e-15)) return null; if (p !== c) { const t = M[c]; M[c] = M[p]; M[p] = t; } const R = M[c]; for (let r = c + 1; r < N; r++) { const Q = M[r], f = Q[c] / R[c]; if (f) for (let k = c; k <= N; k++) Q[k] -= f * R[k]; } }
  const x = new Float64Array(N); for (let i = N - 1; i >= 0; i--) { const R = M[i]; let v = R[N]; for (let k = i + 1; k < N; k++) v -= R[k] * x[k]; x[i] = v / R[i]; if (!Number.isFinite(x[i])) return null; } return x;
}
