import Module from 'manifold-3d';
import type { Manifold, CrossSection, ManifoldToplevel } from 'manifold-3d';
import { evalExpr, type Val } from './expr';
import { loops } from './sketch';
import { euler, rot, mat4, corners, boxOf, boxHit, place, type Box } from './math3';
import type { Body, Feature, MeshAsset, N3, Num, PartDef, Quat, V3 } from './types';
import { MATERIALS } from '../content/materials';

let K: ManifoldToplevel;
export async function initGeom(wasmUrl?: string) { if (!K) { K = await Module(wasmUrl ? { locateFile: () => wasmUrl } : undefined); K.setup(); } return K; }
export const kernel = () => K;
export interface MeshOut { mat: string; pos: Float32Array; nor: Float32Array; vol: number; body: number }
export interface PartGeo { key: string; meshes: MeshOut[]; box: Box; vol: number; com: V3; errors: { body: number; feature: number; msg: string }[]; solids: Manifold[]; tris: number; open: boolean }

/** Geometry expressions see lengths in mm and angles in degrees. Everything else is SI. */
export const geoEnv = (def: PartDef, p: Record<string, number>): Record<string, Val> => Object.fromEntries((def.params ?? []).map(d => [d.k, d.dim === 'length' ? p[d.k] * 1000 : d.dim === 'angle' ? (p[d.k] * 180) / Math.PI : p[d.k]]));
export const params = (def: PartDef, over?: Record<string, Num>): Record<string, number> => Object.fromEntries((def.params ?? []).map(d => [d.k, typeof over?.[d.k] === 'number' ? (over[d.k] as number) : d.v]));
const seg = (d: number, q: number) => ({ segments: Math.max(8, Math.min(96, Math.round((14 + Math.sqrt(Math.max(0, d)) * 9) * q))) });

export function gearProfile(z: number, m: number, pa = 20): [number, number][] {
  const rp = (m * z) / 2, rb = rp * Math.cos((pa * Math.PI) / 180), ra = rp + m, rf = Math.max(rp - 1.25 * m, rp * 0.3), inv = (r: number) => { const a = Math.acos(Math.min(1, rb / r)); return Math.tan(a) - a; };
  const half = Math.PI / (2 * z) - 0.02 / z + inv(rp), pts: [number, number][] = [], N = 5;
  for (let i = 0; i < z; i++) { const c = (2 * Math.PI * i) / z, P = (r: number, a: number) => pts.push([r * Math.cos(c + a), r * Math.sin(c + a)]); const r0 = Math.max(rb, rf), tip = Math.max(0.0005, half - inv(ra)); P(rf, -Math.min(half + 0.01, Math.PI / z * 0.98)); for (let k = 0; k <= N; k++) { const r = r0 + ((ra - r0) * k) / N; P(r, -(half - inv(r)) - (k === N ? 0 : 0)); } for (let k = N; k >= 0; k--) { const r = r0 + ((ra - r0) * k) / N; P(r, k === N ? tip : half - inv(r)); } P(rf, Math.min(half + 0.01, Math.PI / z * 0.98)); }
  return pts;
}
type Ctx = { env: Record<string, Val>; q: number; t: { delete(): void }[]; assets: Record<string, MeshAsset> };
function num(c: Ctx, n: Num | undefined, dflt = 0): number { if (n === undefined) return dflt; const v = evalExpr(n, c.env); if (v === null) throw new Error(`"${n}" has no value.`); return v; }
const n3 = (c: Ctx, n: N3 | undefined): V3 => (n ? [num(c, n[0]), num(c, n[1]), num(c, n[2])] : [0, 0, 0]);
const keep = <T extends { delete(): void }>(c: Ctx, m: T): T => { c.t.push(m); return m; };
const rrect = (c: Ctx, w: number, h: number, r: number): CrossSection => { r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3); if (r <= 0.001) return keep(c, K.CrossSection.square([w, h], true)); const s = keep(c, K.CrossSection.square([w - 2 * r, h - 2 * r], true)); return keep(c, s.offset(r, 'Round', 2, seg(r * 2, c.q))); };
function layered(c: Ctx, at: (inset: number) => CrossSection, h: number, e: number, ch = false): Manifold {
  if (e <= 0.001) return keep(c, keep(c, at(0).extrude(h)).translate([0, 0, -h / 2]));
  e = Math.min(e, h / 2 - 1e-3); const N = ch ? 1 : c.q < 0.8 ? 2 : 4, pts: V3[] = [];
  for (let k = 0; k <= N; k++) { const a = (k / N) * (Math.PI / 2), ins = ch ? e * (1 - k) : e * (1 - Math.sin(a)), z = ch ? h / 2 - e * k : h / 2 - e * (1 - Math.cos(a)); for (const l of at(ins).toPolygons()) for (const p of l) pts.push([p[0], p[1], z], [p[0], p[1], -z]); }
  return keep(c, K.Manifold.hull(pts));
}
const poly = (c: Ctx, p: [Num, Num][]) => p.map(q => [num(c, q[0]), num(c, q[1])] as [number, number]);
const pos = (v: number, what: string) => { if (!(v > 0)) throw new Error(`${what} must be larger than zero (it is ${v}).`); return v; };

function prim(c: Ctx, f: Feature, grow = 0): Manifold {
  const M = K.Manifold, g = grow; let m: Manifold;
  switch (f.t) {
    case 'box': { const s = n3(c, f.s).map((x, i) => pos(x + 2 * g, 'Box size ' + 'xyz'[i])), r = Math.max(0, num(c, f.r) + g), e = Math.max(0, num(c, f.e)); m = layered(c, i => rrect(c, s[0] - 2 * i, s[1] - 2 * i, r - i), s[2], e, f.ch); break; }
    case 'cyl': { const d = pos(num(c, f.d) + 2 * g, 'Diameter'), h = pos(num(c, f.h) + 2 * g, 'Height'), e = num(c, f.e), d2 = f.d2 === undefined ? d : num(c, f.d2) + 2 * g, s = f.n ? { segments: num(c, f.n) } : seg(Math.max(d, d2), c.q); m = e > 0 ? layered(c, i => keep(c, K.CrossSection.circle(d / 2 - i, s)), h, Math.min(e, d / 2 - 0.01), f.ch) : keep(c, M.cylinder(h, d / 2, Math.max(0, d2 / 2), s, true)); break; }
    case 'sph': m = keep(c, M.sphere(pos(num(c, f.d) / 2 + g, 'Radius'), seg(num(c, f.d), c.q))); break;
    case 'tube': { const d = num(c, f.d), di = num(c, f.d2), h = num(c, f.h), e = num(c, f.e); if (di >= d) throw new Error('The inner diameter must be smaller than the outer diameter.'); const x = Math.min(e, (d - di) / 4); m = keep(c, M.revolve([[[di / 2, -h / 2], [d / 2 - x, -h / 2], [d / 2, -h / 2 + x], [d / 2, h / 2 - x], [d / 2 - x, h / 2], [di / 2, h / 2]] as [number, number][]].map(l => (x > 0 ? l : [l[0], [d / 2, -h / 2], [d / 2, h / 2], l[5]] as [number, number][])), seg(d, c.q))); break; }
    case 'tor': { const R = num(c, f.d) / 2, w = num(c, f.w) / 2, n = c.q < 0.8 ? 8 : 14; m = keep(c, M.revolve([Array.from({ length: n }, (_, i) => [R + w * Math.cos((2 * Math.PI * i) / n), w * Math.sin((2 * Math.PI * i) / n)] as [number, number])], seg(R * 2, c.q))); break; }
    case 'ext': { const p = poly(c, f.p ?? []); if (p.length < 3) throw new Error('A profile needs at least three points.'); if (p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) < 0) p.reverse(); const cs = keep(c, new K.CrossSection([p])); if (cs.isEmpty()) throw new Error('The profile has no area. Check that it does not cross itself.'); const h = pos(num(c, f.h) + 2 * g, 'Height'), o = (i: number) => keep(c, cs.offset(g - i, 'Round')); const e = num(c, f.e); if (e > 0) { let acc = keep(c, keep(c, o(0).extrude(h - 2 * e)).translate([0, 0, -h / 2 + e])); for (let k = 1; k <= 3; k++) { const i = e * (1 - Math.cos((k / 3) * (Math.PI / 2)) ), z = h / 2 - e + e * Math.sin((k / 3) * (Math.PI / 2)); acc = keep(c, acc.add(keep(c, keep(c, o(i).extrude(2 * z)).translate([0, 0, -z])))); } m = acc; } else m = keep(c, keep(c, (g ? o(0) : cs).extrude(h)).translate([0, 0, -h / 2])); break; }
    case 'rev': m = keep(c, M.revolve([poly(c, f.p ?? [])], f.n ? { segments: num(c, f.n) } : seg(Math.max(...poly(c, f.p ?? []).map(p => p[0])) * 2, c.q), f.deg === undefined ? 360 : num(c, f.deg))); break;
    case 'sketch': {
      if (!f.sk) throw new Error('This feature has no sketch.'); const L = loops(f.sk); if (L.open.length) throw new Error(`The sketch has ${L.open.length} open edge(s). Close the outline before using it.`); if (!L.loops.length) throw new Error('Draw a closed outline first.');
      const cs = keep(c, K.CrossSection.evenOdd(L.loops)); m = f.rev ? keep(c, cs.revolve(seg(60, c.q), f.deg === undefined ? 360 : num(c, f.deg))) : keep(c, cs.extrude(pos(num(c, f.h), 'Height')));
      if (m.isEmpty()) throw new Error(f.rev ? 'Nothing to revolve. The outline must be to the right of the vertical axis.' : 'The outline has no area.');
      if (f.sk.plane === 'xz') m = keep(c, m.rotate([90, 0, 0])); else if (f.sk.plane === 'yz') m = keep(c, keep(c, m.rotate([90, 0, 0])).rotate([0, 0, 90])); break;
    }
    case 'gear': case 'pulley': { const z = Math.round(num(c, f.z, 20)), md = num(c, f.m, 1), w = num(c, f.w, 5), bore = num(c, f.d); if (f.t === 'gear' && z < 6) throw new Error('A gear needs at least 6 teeth in this generator.'); if (f.t === 'gear') m = keep(c, K.CrossSection.nonZero([gearProfile(z, md)]).extrude(w)).translate([0, 0, -w / 2]); else { const R = num(c, f.r); m = M.revolve([[[0, -w / 2], [R + 1.5, -w / 2], [R + 1.5, -w / 2 + 1], [R, -w / 2 + 1.4], [R, w / 2 - 1.4], [R + 1.5, w / 2 - 1], [R + 1.5, w / 2], [0, w / 2]]], seg(R * 2, c.q)); } keep(c, m); if (bore > 0) m = keep(c, m.subtract(keep(c, M.cylinder(w + 2, bore / 2, bore / 2, seg(bore, c.q), true)))); break; }
    case 'bevel': { const z = Math.round(num(c, f.z, 20)), md = num(c, f.m, 1), w = num(c, f.w, 5), bore = num(c, f.d), k = Math.max(0.3, 1 - w / ((md * z) / 2)); m = keep(c, keep(c, K.CrossSection.nonZero([gearProfile(z, md)]).extrude(w, 0, 0, k)).translate([0, 0, -w / 2])); if (bore > 0) m = keep(c, m.subtract(keep(c, M.cylinder(w + 2, bore / 2, bore / 2, seg(bore, c.q), true)))); break; }
    case 'rack': { const z = Math.round(num(c, f.z, 10)), md = num(c, f.m, 1), w = num(c, f.w, 5), pt = Math.PI * md, L = z * pt, t = Math.tan(Math.PI / 9), p: [number, number][] = [[-L / 2, -4 * md], [L / 2, -4 * md], [L / 2, -1.25 * md]]; for (let i = z - 1; i >= 0; i--) { const x = -L / 2 + (i + 0.5) * pt, a = pt / 4; p.push([x + a + 1.25 * md * t, -1.25 * md], [x + a - md * t, md], [x - a + md * t, md], [x - a - 1.25 * md * t, -1.25 * md]); } p.push([-L / 2, -1.25 * md]); m = keep(c, keep(c, K.CrossSection.nonZero([p]).extrude(w)).translate([0, 0, -w / 2])); break; }
    case 'spring': m = keep(c, sweep(Array.from({ length: Math.round(num(c, f.n, 6) * 16) + 1 }, (_, i) => { const a = (i / 16) * 2 * Math.PI, R = num(c, f.d) / 2; return [R * Math.cos(a), R * Math.sin(a), (i / (num(c, f.n, 6) * 16) - 0.5) * num(c, f.h)] as V3; }), num(c, f.w, 1) / 2, 7)); break;
    case 'thread': { const d = num(c, f.d), h = num(c, f.h), p = num(c, f.w, 0.5), k = Math.min(60, Math.max(1, Math.floor(h / p))), l: [number, number][] = [[0, -h / 2]]; for (let i = 0; i < k; i++) { const y = -h / 2 + (i * h) / k; l.push([d / 2 - p * 0.55, y], [d / 2, y + h / k / 2]); } l.push([d / 2 - p * 0.55, h / 2], [0, h / 2]); m = keep(c, M.revolve([l], seg(d, c.q * 0.8))); break; }
    case 'mesh': { const a = c.assets[f.asset ?? '']; if (!a) throw new Error(`The mesh "${f.asset}" is missing from this file. Re-import it or replace this feature.`); if (!a.closed) throw new Error('OPEN'); const w = decodeMesh(a); m = keep(c, new M(new K.Mesh({ numProp: 3, vertProperties: w.pos, triVerts: w.idx }))); break; }
    default: throw new Error(`Unknown feature "${(f as Feature).t}".`);
  }
  return m;
}
export function sweep(path: V3[], r: number, n = 8): Manifold {
  const v: number[] = [], t: number[] = []; let up: V3 = [0, 0, 1];
  path.forEach((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, l = Math.hypot(...d) || 1; d.forEach((x, j) => (d[j] = x / l)); if (Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.95) up = [1, 0, 0]; const s: V3 = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]], sl = Math.hypot(...s); s.forEach((x, j) => (s[j] = x / sl)); const u: V3 = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]]; up = u; for (let k = 0; k < n; k++) { const c = Math.cos((2 * Math.PI * k) / n) * r, q = Math.sin((2 * Math.PI * k) / n) * r; v.push(p[0] + s[0] * c + u[0] * q, p[1] + s[1] * c + u[1] * q, p[2] + s[2] * c + u[2] * q); } });
  for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + ((k + 1) % n); t.push(a, b, a + n, b, b + n, a + n); }
  for (let k = 1; k < n - 1; k++) { const e = (path.length - 1) * n; t.push(0, k + 1, k, e, e + k, e + k + 1); }
  let m = new K.Manifold(new K.Mesh({ numProp: 3, vertProperties: new Float32Array(v), triVerts: new Uint32Array(t) })); if (m.volume() < 0) { m.delete(); for (let i = 0; i < t.length; i += 3) [t[i], t[i + 1]] = [t[i + 1], t[i]]; m = new K.Manifold(new K.Mesh({ numProp: 3, vertProperties: new Float32Array(v), triVerts: new Uint32Array(t) })); } return m;
}
function xf(c: Ctx, m: Manifold, f: Feature): Manifold {
  if (f.ax === 'x') m = keep(c, m.rotate([0, 90, 0])); else if (f.ax === 'y') m = keep(c, m.rotate([-90, 0, 0]));
  if (f.rot) m = keep(c, m.rotate(n3(c, f.rot))); const at = n3(c, f.at); if (at.some(Boolean)) m = keep(c, m.translate(at));
  if (f.rep) { const n = Math.min(400, Math.round(num(c, f.rep.n))), n2 = Math.min(400, Math.round(num(c, f.rep.n2, 1))), out: Manifold[] = [], ring = f.rep.ring === undefined ? null : num(c, f.rep.ring), d = n3(c, f.rep.d), d2 = n3(c, f.rep.d2); if (n * n2 > 1000) throw new Error('A pattern can hold at most 1000 copies.'); for (let j = 0; j < n2; j++) for (let i = 0; i < n; i++) { if (ring !== null) out.push(keep(c, keep(c, m.translate([ring, 0, 0])).rotate([0, 0, (360 * i) / n]))); else { const a = i - (n - 1) / 2, b = j - (n2 - 1) / 2; out.push(keep(c, m.translate([d[0] * a + d2[0] * b, d[1] * a + d2[1] * b, d[2] * a + d2[2] * b]))); } } m = keep(c, K.Manifold.union(out)); }
  return m;
}
function evalBody(c: Ctx, b: Body, bi: number, errors: PartGeo['errors']): Manifold | null {
  let acc: Manifold | null = null, last: Feature | null = null;
  b.f.forEach((f, fi) => {
    if (f.off) return;
    try {
      if (f.if !== undefined && !num(c, f.if)) return; const op = f.op ?? 'add'; let m: Manifold;
      if (f.t === 'shell') {
        if (!acc || !last) throw new Error('Add a solid before hollowing it.'); const w = pos(num(c, f.wall, 1), 'Wall thickness'), open = f.open ?? '+z', bb = acc.boundingBox(), size = [0, 1, 2].map(i => bb.max[i] - bb.min[i]);
        if (w * 2 >= Math.min(size[0], size[1]) || w >= size[2]) throw new Error(`A ${w} mm wall does not fit in this ${size.map(x => x.toFixed(1)).join(' × ')} mm solid.`);
        let inner: Manifold;
        if (['box', 'cyl', 'ext'].includes(last.t) && !last.rep && (!last.ax || last.ax === 'z')) inner = xf(c, prim(c, { ...last, e: 0 }, -w), last);
        else { if (acc.numTri() > 3000) throw new Error('This shape is too detailed to hollow automatically. Cut a pocket with another solid instead.'); inner = keep(c, acc.minkowskiDifference(keep(c, K.Manifold.sphere(w, { segments: 8 })))); }
        if (open !== 'none') { const ib = inner.boundingBox(), top = open === '+z', slab = keep(c, inner.slice(top ? ib.max[2] - 0.01 : ib.min[2] + 0.01).extrude(w + 1.02)); inner = keep(c, inner.add(keep(c, slab.translate([0, 0, top ? ib.max[2] - 0.02 : ib.min[2] - w - 1])))); }
        m = inner; acc = keep(c, acc.subtract(m)); if (acc.isEmpty()) throw new Error('Hollowing removed the whole part.'); return;
      }
      m = xf(c, prim(c, f), f); if (op === 'add') last = f;
      const next: Manifold = !acc ? m : op === 'cut' ? keep(c, acc.subtract(m)) : op === 'and' ? keep(c, acc.intersect(m)) : keep(c, acc.add(m));
      if (next.isEmpty()) throw new Error(op === 'cut' ? 'This cut would remove everything.' : 'This step leaves nothing.'); acc = next;
    } catch (e) { errors.push({ body: bi, feature: fi, msg: e instanceof Error ? e.message : String(e) }); }
  });
  return acc;
}
export const CREASE = Math.cos((38 * Math.PI) / 180);
/** Triangles that lie in one plane count as one face, whatever their number. A flat face then has exactly one direction, also at its rounded rim, so thin triangles cannot sparkle. */
function faces(v: ArrayLike<number>, np: number, t: ArrayLike<number>, fn: Float32Array): { of: Int32Array; sum: Float64Array } {
  const n = t.length / 3, up = new Int32Array(n).map((_, i) => i), f = (x: number) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; }, V = v.length / np, sum = new Float64Array(n * 3); if (n < 3e5) {
    const thin = new Uint8Array(n), len = new Float32Array(n), long = new Uint8Array(n); for (let i = 0; i < n; i++) { let e = 0; for (let k = 0; k < 3; k++) { const a = t[3 * i + k] * np, b = t[3 * i + ((k + 1) % 3)] * np, d = Math.hypot(v[a] - v[b], v[a + 1] - v[b + 1], v[a + 2] - v[b + 2]); if (d > e) { e = d; long[i] = k; } } len[i] = Math.hypot(fn[3 * i], fn[3 * i + 1], fn[3 * i + 2]); thin[i] = len[i] < 2e-3 * e ? 1 : 0; }
    const seen = new Map<number, number>(); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = t[3 * i + k], b = t[3 * i + ((k + 1) % 3)], key = Math.min(a, b) * V + Math.max(a, b), o = seen.get(key); if (o === undefined) { seen.set(key, 3 * i + k); continue; } const j = (o / 3) | 0; if (thin[i] || thin[j]) { if ((thin[i] && long[i] === k) || (thin[j] && long[j] === o % 3)) up[f(i)] = f(j); } else if (fn[3 * i] * fn[3 * j] + fn[3 * i + 1] * fn[3 * j + 1] + fn[3 * i + 2] * fn[3 * j + 2] > 0.999999 * len[i] * len[j]) up[f(i)] = f(j); } }
  const of = new Int32Array(n); for (let i = 0; i < n; i++) { const r = (of[i] = f(i)); for (let k = 0; k < 3; k++) sum[3 * r + k] += fn[3 * i + k]; } return { of, sum };
}
export function creased(v: ArrayLike<number>, np: number, t: ArrayLike<number>): { pos: Float32Array; nor: Float32Array } {
  const n = t.length / 3, fn = new Float32Array(n * 3), inc: number[][] = Array.from({ length: v.length / np }, () => []), P = new Float32Array(n * 9), N = new Float32Array(n * 9);
  for (let i = 0; i < n; i++) { const [a, b, c] = [t[3 * i] * np, t[3 * i + 1] * np, t[3 * i + 2] * np], ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2]; fn[3 * i] = uy * wz - uz * wy; fn[3 * i + 1] = uz * wx - ux * wz; fn[3 * i + 2] = ux * wy - uy * wx; }
  const { of, sum } = faces(v, np, t, fn), L = new Float64Array(n); for (let i = 0; i < n; i++) L[i] = Math.hypot(sum[3 * i], sum[3 * i + 1], sum[3 * i + 2]) || 1; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const q = inc[t[3 * i + k]]; if (!q.includes(of[i])) q.push(of[i]); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const id = t[3 * i + k], o = 9 * i + 3 * k, r = of[i]; let x = 0, y = 0, z = 0, w = 0, top = r; for (const j of inc[id]) if (sum[3 * r] * sum[3 * j] + sum[3 * r + 1] * sum[3 * j + 1] + sum[3 * r + 2] * sum[3 * j + 2] >= CREASE * L[r] * L[j]) { x += sum[3 * j]; y += sum[3 * j + 1]; z += sum[3 * j + 2]; w += L[j]; if (L[j] > L[top]) top = j; } if (L[top] > 0.9 * w) { x = sum[3 * top]; y = sum[3 * top + 1]; z = sum[3 * top + 2]; } const l = Math.hypot(x, y, z) || 1; N[o] = x / l; N[o + 1] = y / l; N[o + 2] = z / l; P[o] = v[id * np]; P[o + 1] = v[id * np + 1]; P[o + 2] = v[id * np + 2]; }
  return { pos: P, nor: N };
}
const toMesh = (m: Manifold, mat: string, body: number): MeshOut => { const g = m.getMesh(), r = creased(g.vertProperties, g.numProp, g.triVerts); return { mat, body, vol: m.volume(), ...r }; };
export const b64 = (a: ArrayBufferView): string => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const unb = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const meshCache = new WeakMap<MeshAsset, { pos: Float32Array; idx: Uint32Array }>();
export const decodeMesh = (a: MeshAsset) => { let r = meshCache.get(a); if (!r) meshCache.set(a, (r = { pos: new Float32Array(unb(a.pos).buffer), idx: new Uint32Array(unb(a.idx).buffer) })); return r; };
const cache = new Map<string, PartGeo>();
const shapes = new WeakMap<object, string>();
/** A short fingerprint of the drawing itself, so an edited part can never show the solid of an earlier edit. */
const shapeOf = (def: PartDef): string => { let h = shapes.get(def.geo); if (!h) { const s = JSON.stringify(def.geo); let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b + c, 0x85ebca6b) ^ (b >>> 13); } shapes.set(def.geo, (h = (a >>> 0).toString(36) + (b >>> 0).toString(36))); } return h; };
export const geoKey = (def: PartDef, p: Record<string, number>, q = 1) => `${def.id}@${def.rev}|${q}|${shapeOf(def)}|${Object.values(p).join(',')}`;
/** Build a part once per definition revision, parameter set and detail level. */
export function buildPart(def: PartDef, p: Record<string, number>, assets: Record<string, MeshAsset> = {}, q = 1): PartGeo {
  const key = geoKey(def, p, q), hit = cache.get(key); if (hit) return hit;
  const c: Ctx = { env: geoEnv(def, p), q, t: [], assets }, errors: PartGeo['errors'] = [], meshes: MeshOut[] = [], solids: Manifold[] = []; let open = false;
  def.geo.forEach((b, i) => {
    const e0 = errors.length, m = evalBody(c, b, i, errors);
    const o = errors.slice(e0).findIndex(e => e.msg === 'OPEN'); if (o >= 0) { errors.splice(e0 + o, 1); open = true; const f = b.f.find(x => x.t === 'mesh')!, w = decodeMesh(assets[f.asset!]), r = creased(w.pos, 3, w.idx); meshes.push({ mat: b.mat, body: i, vol: 0, ...r }); }
    if (m) { solids.push(m); meshes.push(toMesh(m, b.mat, i)); }
  });
  for (const t of new Set(c.t)) if (!solids.includes(t as Manifold)) t.delete();
  let box: Box = boxOf([]), vol = 0; const com: V3 = [0, 0, 0];
  for (const m of meshes) { const P = m.pos; for (let i = 0; i < P.length; i += 9) { const d = (P[i] * (P[i + 4] * P[i + 8] - P[i + 5] * P[i + 7]) - P[i + 1] * (P[i + 3] * P[i + 8] - P[i + 5] * P[i + 6]) + P[i + 2] * (P[i + 3] * P[i + 7] - P[i + 4] * P[i + 6])) / 6; if (m.vol) { vol += d; for (let k = 0; k < 3; k++) com[k] += (d * (P[i + k] + P[i + 3 + k] + P[i + 6 + k])) / 4; } } for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { if (P[i + k] < box.min[k]) box.min[k] = P[i + k]; if (P[i + k] > box.max[k]) box.max[k] = P[i + k]; } }
  if (!meshes.length) box = { min: [-1, -1, -1], max: [1, 1, 1] }; if (vol) com.forEach((x, i) => (com[i] = x / vol));
  const g: PartGeo = { key, meshes, box, vol, com, errors, solids, tris: meshes.reduce((a, m) => a + m.pos.length / 9, 0), open };
  if (cache.size > 900) { const [k, v] = cache.entries().next().value!; v.solids.forEach(s => s.delete()); cache.delete(k); }
  cache.set(key, g); return g;
}
/** Take geometry that a worker built. Exact solids are made on first use, since only checks and section cuts need them. */
export function seedGeo(def: PartDef, p: Record<string, number>, assets: Record<string, MeshAsset>, q: number, g: Omit<PartGeo, 'solids'>): void {
  if (cache.has(g.key)) return; let S: Manifold[] | null = null;
  cache.set(g.key, Object.defineProperty({ ...g } as PartGeo, 'solids', { enumerable: true, get: () => { if (!S) { const c: Ctx = { env: geoEnv(def, p), q, t: [], assets }; S = []; def.geo.forEach((b, i) => { const m = evalBody(c, b, i, []); if (m) S!.push(m); }); for (const t of new Set(c.t)) if (!S.includes(t as Manifold)) t.delete(); } return S; } }));
}
/** The shape if it was already built at any quality. Never builds one. */
export const knownGeo = (def: PartDef, p: Record<string, number>): PartGeo | null => cache.get(geoKey(def, p, 1)) ?? cache.get(geoKey(def, p, 0.6)) ?? null;
export const hasGeo = (def: PartDef, p: Record<string, number>, q = 1) => cache.has(geoKey(def, p, q));
/** After a definition is edited in place under the same revision, its old shapes must not be reused. */
export const dropGeo = (id: string, rev: number) => { for (const k of [...cache.keys()]) if (k.startsWith(`${id}@${rev}|`)) cache.delete(k); };
export const cacheInfo = () => ({ parts: cache.size, tris: [...cache.values()].reduce((a, g) => a + g.tris, 0) });
export const matMass = (def: PartDef, g: PartGeo, p: Record<string, number>): number | null => {
  if (def.mass) { const v = evalExpr(def.mass.kg, p); return v; }
  if (g.open) return null; return g.meshes.reduce((a, m) => a + m.vol * 1e-9 * (def.rho ?? MATERIALS[m.mat]?.rho ?? 1000), 0);
};
type Placed = { geo: PartGeo; pos: V3; rot: Quat; mir?: boolean };
export const worldBox = (a: Placed): Box => boxOf(corners(a.geo.box).map(v => place(a, v)));
/** Precise surface test when both parts are closed solids. Falls back to boxes and says so. */
export function interference(a: Placed, b: Placed): { vol: number; method: 'solid' | 'box'; box: Box; pair?: [number, number] } | null {
  const A = worldBox(a), B = worldBox(b); if (!boxHit(A, B, -1e-3)) return null;
  const o: Box = { min: A.min.map((x, i) => Math.max(x, B.min[i])) as V3, max: A.max.map((x, i) => Math.min(x, B.max[i])) as V3 };
  if (a.geo.open || b.geo.open) return { vol: (o.max[0] - o.min[0]) * (o.max[1] - o.min[1]) * (o.max[2] - o.min[2]), method: 'box', box: o };
  let v = 0, hit = o; const ma = mat4(a.pos, a.rot, a.mir), mb = mat4(b.pos, b.rot, b.mir), sa = a.geo.solids.map(s => s.transform(ma as never)), sb = b.geo.solids.map(s => s.transform(mb as never));
  let pair: [number, number] = [0, 0], top = 0; sa.forEach((x, i) => sb.forEach((y, j) => { const m = x.intersect(y), k = m.volume(); if (k > 1e-6) { v += k; if (k > top) { top = k; pair = [i, j]; hit = m.boundingBox() as Box; } } m.delete(); })); [...sa, ...sb].forEach(m => m.delete());
  return v > 1e-3 ? { vol: v, method: 'solid', box: hit, pair } : null;
}
export function clearance(a: Placed, b: Placed, max = 200): number | null { if (a.geo.open || b.geo.open) return null; let best = max; const ma = mat4(a.pos, a.rot, a.mir), mb = mat4(b.pos, b.rot, b.mir), sa = a.geo.solids.map(s => s.transform(ma as never)), sb = b.geo.solids.map(s => s.transform(mb as never)); for (const x of sa) for (const y of sb) best = Math.min(best, x.minGap(y, best)); [...sa, ...sb].forEach(m => m.delete()); return best; }
/** Cut one part by a plane in its own coordinates, with true cut faces. Null means entirely removed. */
export function cutPart(g: PartGeo, n: V3, off: number): MeshOut[] {
  return g.meshes.flatMap((m, i) => { const s = g.solids[i]; if (!s || g.open) return [m]; const c = s.trimByPlane(n, off); try { return c.isEmpty() ? [] : [toMesh(c, m.mat, m.body)]; } finally { c.delete(); } });
}
/** Does anything sit in the way when a part slides `dist` along `dir`? Uses rays from the part's own surface against closed solids. */
export function sweepHits(a: Placed, others: (Placed & { id: string })[], dir: V3, dist: number): string[] {
  const A = worldBox(a), S: Box = { min: A.min.map((x, i) => x + Math.min(0, dir[i] * dist)) as V3, max: A.max.map((x, i) => x + Math.max(0, dir[i] * dist)) as V3 }, cand = others.filter(o => boxHit(S, worldBox(o), -0.05)); if (!cand.length) return [];
  const pts: V3[] = []; for (const m of a.geo.meshes) { const st = Math.max(1, Math.floor(m.pos.length / 9 / 70)); for (let i = 0; i < m.pos.length / 9; i += st) { const o = i * 9, nx: V3 = [m.nor[o], m.nor[o + 1], m.nor[o + 2]], w = rot(a.rot, nx); if (w[0] * dir[0] + w[1] * dir[1] + w[2] * dir[2] < 0.2) continue; for (const [u, v] of [[1 / 3, 1 / 3], [0.1, 0.1], [0.8, 0.1], [0.1, 0.8]]) pts.push(place(a, [0, 1, 2].map(k => m.pos[o + k] * (1 - u - v) + m.pos[o + 3 + k] * u + m.pos[o + 6 + k] * v) as V3)); } }
  return cand.filter(o => { const mt = mat4(o.pos, o.rot, o.mir); return o.geo.solids.some(s => { const m = s.transform(mt as never); try { return pts.some(p => m.rayCast([p[0] + dir[0] * 0.05, p[1] + dir[1] * 0.05, p[2] + dir[2] * 0.05], [p[0] + dir[0] * dist, p[1] + dir[1] * dist, p[2] + dir[2] * dist]).length > 0); } finally { m.delete(); } }); }).map(o => o.id);
}
/** Thinnest wall found along a direction set, measured on the exact solid. */
export function thinnest(g: PartGeo): number | null { let best = Infinity; g.meshes.forEach((m, i) => { const s = g.solids[i]; if (!s) return; const st = Math.max(1, Math.floor(m.pos.length / 9 / 220)); for (let t = 0; t < m.pos.length / 9; t += st) { const o = t * 9, c = [0, 1, 2].map(k => (m.pos[o + k] + m.pos[o + 3 + k] + m.pos[o + 6 + k]) / 3), n = [0, 1, 2].map(k => -m.nor[o + k]), h = s.rayCast([c[0] + n[0] * 0.002, c[1] + n[1] * 0.002, c[2] + n[2] * 0.002], [c[0] + n[0] * 500, c[1] + n[1] * 500, c[2] + n[2] * 500]); if (h.length) best = Math.min(best, h[0].distance * (h[0].distance <= 1 ? 500 : 1) + 0.002); } }); return Number.isFinite(best) ? best : null; }
export type { Box };
