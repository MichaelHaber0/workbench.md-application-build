import type { Conn, Project, V3 } from './types';
import { add, len, mul, sub, norm } from './math3';
import { flatten, portAt, portsOf, type Flat } from './flat';
import { rot } from './math3';
/** Centre line of a wire: port, a short straight stub, waypoints, stub, port. `off` holds display offsets, for example while exploded. */
export function wirePath(p: Project, c: Conn, f: Flat = flatten(p), off?: Map<string, V3>, raw = false): V3[] | null {
  const A = portAt(p, c.a, f), B = portAt(p, c.b, f); if (!A || !B) return null; const oa = off?.get(c.a[0]) ?? [0, 0, 0], ob = off?.get(c.b[0]) ?? [0, 0, 0], a = add(A, oa as V3), b = add(B, ob as V3);
  const stub = (e: Conn['a'], q: V3): V3 | null => { const d = portsOf(p, e[0])?.find(x => x.id === e[1])?.dir, i = p.instances[e[0]]; return d && i ? add(q, mul(rot(i.rot, norm(d)), 4)) : null; };
  const n = c.route?.length ?? 0, mid = (c.route ?? []).map((q, k) => { const t = (k + 1) / (n + 1); return add(q, add(mul(oa as V3, 1 - t), mul(ob as V3, t))); }), sa = stub(c.a, a), sb = stub(c.b, b), pts: V3[] = [a, ...(sa ? [sa] : []), ...mid, ...(sb ? [sb] : []), b];
  if (!raw && !n && c.style !== 'flex' && c.style !== 'none') { const L = len(sub(b, a)); if (L > 14) { const m = mul(add(a, b), 0.5); pts.splice(sa ? 2 : 1, 0, add(m, [0, 0, -Math.min(9, L * 0.08)])); } } return pts;
}
export const pathLen = (l: V3[]) => l.slice(1).reduce((s, q, i) => s + len(sub(q, l[i])), 0);
/** Smooth the path into many points for drawing. */
export function smooth(l: V3[], per = 6): V3[] { if (l.length < 3) return l; const g = (i: number) => l[Math.max(0, Math.min(l.length - 1, i))], out: V3[] = []; for (let i = 0; i < l.length - 1; i++) { const [p0, p1, p2, p3] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; for (let k = 0; k < per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map(j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3)) as V3); } } out.push(l[l.length - 1]); return out; }
