import type { Quat, V3 } from './types';
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a); return l ? mul(a, 1 / l) : [0, 0, 1]; };
export const Q0: Quat = [0, 0, 0, 1];
export const qmul = (a: Quat, b: Quat): Quat => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qinv = (q: Quat): Quat => [-q[0], -q[1], -q[2], q[3]];
export const qnorm = (q: Quat): Quat => { const l = Math.hypot(...q) || 1; return q.map(x => x / l) as Quat; };
export const rot = (q: Quat, v: V3): V3 => { const u: V3 = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, mul(t, q[3])), cross(u, t)); };
export const axisAngle = (ax: V3, rad: number): Quat => { const a = norm(ax), s = Math.sin(rad / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(rad / 2)]; };
export const euler = (x: number, y: number, z: number): Quat => { const k = Math.PI / 180; return qmul(axisAngle([0, 0, 1], z * k), qmul(axisAngle([0, 1, 0], y * k), axisAngle([1, 0, 0], x * k))); };
export function toEuler(q: Quat): V3 {
  const [x, y, z, w] = q, k = 180 / Math.PI, s = Math.max(-1, Math.min(1, 2 * (w * y - z * x)));
  return Math.abs(s) > 0.99999 ? [0, Math.asin(s) * k, -2 * Math.sign(s) * Math.atan2(x, w) * k] : [Math.atan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y)) * k, Math.asin(s) * k, Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z)) * k];
}
export function fromTo(a: V3, b: V3): Quat {
  const u = norm(a), v = norm(b), d = dot(u, v);
  if (d < -0.999999) return axisAngle(Math.abs(u[0]) < 0.9 ? cross(u, [1, 0, 0]) : cross(u, [0, 1, 0]), Math.PI);
  const c = cross(u, v); return qnorm([c[0], c[1], c[2], 1 + d]);
}
/** Column-major 4x4 from a placement. */
export const mat4 = (p: V3, q: Quat, mir = false): number[] => { const x = rot(q, [mir ? -1 : 1, 0, 0]), y = rot(q, [0, 1, 0]), z = rot(q, [0, 0, 1]); return [...x, 0, ...y, 0, ...z, 0, ...p, 1]; };
export const place = (i: { pos: V3; rot: Quat; mir?: boolean }, v: V3): V3 => add(i.pos, rot(i.rot, i.mir ? [-v[0], v[1], v[2]] : v));
export type Box = { min: V3; max: V3 };
export const boxOf = (pts: V3[]): Box => pts.reduce((b, p) => ({ min: p.map((x, i) => Math.min(x, b.min[i])) as V3, max: p.map((x, i) => Math.max(x, b.max[i])) as V3 }), { min: [Infinity, Infinity, Infinity] as V3, max: [-Infinity, -Infinity, -Infinity] as V3 });
export const corners = (b: Box): V3[] => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1 ? b.max[0] : b.min[0], i & 2 ? b.max[1] : b.min[1], i & 4 ? b.max[2] : b.min[2]]);
export const boxHit = (a: Box, b: Box, g = 0) => [0, 1, 2].every(i => a.min[i] < b.max[i] + g && b.min[i] < a.max[i] + g);
export const center = (b: Box): V3 => mul(add(b.min, b.max), 0.5);
