import type { Cmd, Project, Ref } from './types';
import { apply, removalPlan } from './doc';
import { blockersOf, refName, status } from './assembly';
export interface Put { cmds: Cmd[]; ref: Ref; text: string; fresh: boolean }
const done = (p: Project, r: Ref) => (r.inst ? p.instances[r.inst]?.place !== 'tray' : r.plug ? (r.plug.startsWith('#') ? p.connections[r.plug.slice(1)]?.on !== false : p.plugs[r.plug]?.on !== false) : p.joints[r.joint!]?.on !== false);
/** The next thing that can go back. Connectors and bonds within reach come first, then the part that came out last. What must stay clear for something still missing waits its turn.
 *  Used-up fasteners and adhesive are replaced, never reused. */
export function nextPut(p: Project): Put | null {
  const S = Object.values(p.service), early = (r: Ref) => S.some(s => (r.inst ? s.first.inst === r.inst : r.plug ? s.first.plug === r.plug : s.first.joint === r.joint) && !done(p, s.then)), seated = (i: string) => p.instances[i]?.place === 'installed';
  const c: Put[] = [];
  for (const g of Object.values(p.plugs)) if (!g.on && seated(g.a) && seated(g.b)) c.push({ cmds: [{ c: 'plug', id: g.id }], ref: { plug: g.id }, text: `Connected ${g.name}`, fresh: false });
  for (const w of Object.values(p.connections)) if (!w.on && !w.plug && seated(w.a[0]) && seated(w.b[0])) c.push({ cmds: [{ c: 'plug', id: '#' + w.id }], ref: { plug: '#' + w.id }, text: `Connected ${refName(p, { plug: '#' + w.id })}`, fresh: false });
  for (const j of Object.values(p.joints)) if (!j.on && !j.by && seated(j.part) && seated(j.base)) c.push({ cmds: [{ c: 'engage', id: j.id, ...(j.spent ? { fresh: true } : {}) }], ref: { joint: j.id }, text: `${j.spent ? 'Fitted fresh material for' : 'Fastened'} ${refName(p, { joint: j.id })}`, fresh: !!j.spent });
  for (const i of Object.values(p.instances).filter(x => x.place === 'tray' && !x.retired).sort((a, b) => (b.tray ?? 0) - (a.tray ?? 0))) { const n = i.used && p.settings.policy === 'single-use-screws'; c.push({ cmds: n ? [{ c: 'renew', id: i.id }] : [{ c: 'install', id: i.id }], ref: { inst: i.id }, text: n ? `Fitted a new ${i.name}` : `Put back ${i.name}`, fresh: !!n }); }
  for (const strict of [true, false]) for (const x of c) { if (strict && early(x.ref)) continue; try { let q = apply(p, x.cmds[0]); if (x.fresh && x.ref.inst) { const n = Object.values(q.instances).find(i => i.replaces === x.ref.inst && !p.instances[i.id]); if (!n) continue; const next: Cmd = { c: 'install', id: n.id }; q = apply(q, next); return { ...x, cmds: [x.cmds[0], next], ref: { inst: n.id } }; } return x; } catch { /* not yet */ } }
  return null;
}
/** The part to take out next, for someone who just presses one button: on the way to what the device names first, then whatever is free, and the part that carries others last. Null when only one part is left. */
export function nextOut(p: Project): Ref | null {
  const L = Object.values(p.instances).filter(i => i.place === 'installed'), J = Object.values(p.joints), screw = new Set(J.map(j => j.by)); if (L.length < 2) return null;
  /* What stands in the way comes first, one part for each press: the first one that can be seen from outside. Screws and hidden parts come out as steps of the part they belong to. */
  const first = (id: string): Ref | null => { try { const L = removalPlan(p, { inst: id }).steps.filter(x => x.act === 'remove' && x.ref.inst && (x.ref.inst === id || !screw.has(x.ref.inst))).map(x => x.ref.inst!), i = L.find(x => !status(p, x).includes('covered')) ?? L[0]; return i ? { inst: i } : null; } catch { return null; } };
  for (const id of p.seq ?? []) if (p.instances[id]?.place === 'installed') { const r = first(id); if (r) return r; }
  const load = (id: string) => J.filter(j => j.on && j.base === id).length, rest = L.map(i => ({ id: i.id, s: screw.has(i.id) ? 1 : 0, w: load(i.id), n: blockersOf(p, { inst: i.id }).length })).sort((a, b) => a.s - b.s || a.w - b.w || a.n - b.n); for (const x of rest) { const r = first(x.id); if (r) return r; } return null;
}
