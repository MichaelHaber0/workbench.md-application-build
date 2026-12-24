import { apply, newProject } from '../core/doc';
import { euler } from '../core/math3';
import { parseQuantity } from '../core/units';
import type { Cmd, Conn, End, Experiment, Goal, Instance, Joint, JointType, PartDef, Project, Ref, TestCase, Tool, V3, View } from '../core/types';
import { LIB } from './dsl';
export const E = (s: string): End => { const i = s.lastIndexOf('.'); return [s.slice(0, i), s.slice(i + 1)]; };
/** Ref shorthand: "id" part, "p:id" connector, "j:id" joint. */
export const RF = (s: string): Ref => (s.startsWith('p:') ? { plug: s.slice(2) } : s.startsWith('j:') ? { joint: s.slice(2) } : { inst: s });
export type P0 = Record<string, number | string>;
export const latest = (id: string): PartDef => { let b: PartDef | undefined; for (const d of LIB.values()) if (d.id === id && (!b || d.rev > b.rev)) b = d; if (!b) throw new Error(`No library part "${id}"`); return b; };
export const pval = (d: PartDef, p: P0) => Object.fromEntries(Object.entries(p).map(([k, v]) => { const q = d.params?.find(x => x.k === k); if (!q) throw new Error(`${d.id} has no parameter ${k}`); return [k, typeof v === 'number' ? v : parseQuantity(v, q.dim, q.unit).si]; }));
export interface AddO { r?: V3; p?: P0; name?: string; dir?: V3; group?: string; explode?: V3; x?: Partial<Instance>; lock?: boolean }
/** Presets are written with the same commands the editor sends. Nothing here is available only to presets. */
export class Bld {
  p: Project; constructor(id: string, name: string, desc: string, scope: string) { this.p = { ...newProject(name), id, kind: 'preset', desc, scope, prov: { author: 'Workbench', origin: 'Original Workbench example', created: '2026-12-22', lic: 'CC0-1.0' } }; }
  run(...c: Cmd[]) { this.p = apply(this.p, c); return this; }
  add(id: string, def: string, pos: V3, o: AddO = {}) { const d = latest(def), deps: Record<string, PartDef> = {}; const walk = (x: PartDef) => { for (const i of Object.values(x.asm?.instances ?? {})) { deps[i.def] = LIB.get(i.def)!; walk(deps[i.def]); } }; walk(d); this.run({ c: 'addPart', def: d, deps, id, pos, name: o.name ?? d.name, ...(o.r ? { rot: euler(...o.r) } : {}), ...(o.p ? { p: pval(d, o.p) } : {}) }); const x = { ...(o.dir ? { dir: o.dir } : {}), ...(o.explode ? { explode: o.explode } : {}), ...(o.group ? { group: o.group } : {}), ...(o.x ?? {}) }; if (Object.keys(x).length) this.run({ c: 'setInst', id, x }); return this; }
  /** Connect ports. Pairs share one style; `plug` bundles them into one connector. */
  wire(l: [string, string][], o: { style?: Conn['style']; color?: string; plug?: [id: string, name: string, slack?: number, tool?: Tool]; name?: string; p?: Record<string, number>; force?: boolean; route?: V3[]; slack?: number } = {}) {
    const ids: string[] = []; for (const [a, b] of l) { const id = `${a}-${b}`.replace(/[^\w.-]/g, '_'); ids.push(id); this.run({ c: 'connect', a: E(a), b: E(b), id, force: o.force, x: { style: o.style ?? 'wire', ...(o.color ? { color: o.color } : {}), ...(o.name ? { name: o.name } : {}), ...(o.p ? { p: o.p } : {}), ...(o.route ? { route: o.route } : {}), ...(o.slack ? { slack: o.slack } : {}) } }); }
    if (o.plug) { const [id, name, slack, tool] = o.plug; this.run({ c: 'addPlug', plug: { id, name, a: E(l[0][0])[0], b: E(l[0][1])[0], on: true, slack: slack ?? 40, ...(tool ? { tool } : {}) }, conns: ids }); } return this;
  }
  pw(src: string, l: string[], o: { p?: string; n?: string; color?: string } = {}) { const [sp, sn] = [o.p ?? 'p', o.n ?? 'n']; for (const x of l) this.wire([[`${src}.${sp}`, `${x}.p`]], { color: '#b5483c' }).wire([[`${src}.${sn}`, `${x}.n`]], { color: '#2d3036' }); return this; }
  data(l: [string, string][], color = '#4f8fb0') { return this.wire(l, { color }); }
  shaft(...l: [string, string][]) { return this.wire(l, { style: 'none' }); }
  heat(l: [string, string, number][]) { for (const [a, b, R] of l) this.wire([[a, b]], { style: 'none', p: { R } }); return this; }
  light(...l: [string, string][]) { return this.wire(l, { style: 'none' }); }
  joint(id: string, type: JointType, part: string, base: string, o: Partial<Joint> = {}) { return this.run({ c: 'joint', j: { id, type, part, base, on: true, ...o } }); }
  seat(base: string, ...parts: string[]) { for (const x of parts) this.joint(`seat-${x}`, 'seat', x, base); return this; }
  /** Add fasteners that hold `part` to `base`. */
  screws(part: string, base: string, l: [id: string, pos: V3][], o: { def?: string; p?: P0; r?: V3; name?: string; dir?: V3; tool?: Tool } = {}) { l.forEach(([id, pos], k) => { this.add(id, o.def ?? 'screw', pos, { r: o.r, p: o.p, dir: o.dir, name: o.name ? (l.length > 1 ? `${o.name} ${k + 1}` : o.name) : undefined }); this.joint(`fix-${id}`, 'screw', part, base, { by: id, ...(o.tool ? { tool: o.tool } : {}) }); }); return this; }
  svc(type: 'covers' | 'order', first: string, then: string, why: string, src?: string) { return this.run({ c: 'service', s: { id: `${type}-${first}-${then}`.replace(/:/g, '_'), first: RF(first), then: RF(then), type, why, ...(src ? { src } : {}) } }); }
  set(x: { env?: Partial<Project['env']>; sim?: Partial<Project['sim']>; settings?: Partial<Project['settings']> }) { if (x.env) this.run({ c: 'env', x: x.env }); if (x.sim) this.run({ c: 'simset', x: x.sim }); if (x.settings) this.run({ c: 'settings', x: x.settings }); return this; }
  graph(id: string, g: Instance['graph']) { return this.run({ c: 'setInst', id, x: { graph: g } }); }
  done(o: { views?: View[]; exp?: Experiment[]; tests?: TestCase[]; goals?: Goal[]; seq?: string[]; notes?: string }) { return this.run({ c: 'meta', x: { views: o.views ?? [], experiments: o.exp ?? [], tests: o.tests ?? [], goals: o.goals ?? [], ...(o.seq ? { seq: o.seq } : {}), notes: o.notes ?? '' } }).p; }
}
export const view = (id: string, name: string, pos: V3, target: V3 = [0, 0, 0], o: Partial<View> = {}): View => ({ id, name, pos, target, ...o });
export const setP = (id: string, k: string, v: number): Cmd => ({ c: 'setParam', id, k, v });
