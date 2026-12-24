import { flatten, portsOf } from './flat';
import { fmt } from './units';
import type { End, PortDef, Project } from './types';
import { evalExpr } from './expr';
import { params } from './geom';
export interface Compat { fit: boolean; level: 'ok' | 'warn' | 'bad'; reasons: string[] }
type RP = PortDef & { vmin?: number; vmax?: number };
export const port = (p: Project, e: End): RP => { const x = portsOf(p, e[0])?.find(q => q.id === e[1]); if (!x) throw new Error(`${p.instances[e[0]]?.name ?? e[0]} has no port "${e[1]}".`); const i = p.instances[e[0]], q = params(p.defs[i.def], i.p), n = (v?: number | string) => (v === undefined ? undefined : evalExpr(v, q) ?? undefined); const o = x.conn?.keyOf ? p.defs[i.def].params?.find(z => z.k === x.conn!.keyOf)?.opts?.find(z => z[0] === q[x.conn!.keyOf!]) : undefined; return { ...x, vmin: n(x.vmin), vmax: n(x.vmax), ...(o ? { conn: { ...x.conn, key: o[1].split(' ')[0] } } : {}) } as RP; };
const rng = (p: RP) => (p.vmin !== undefined && p.vmax !== undefined && p.vmin === p.vmax ? fmt(p.vmin, 'voltage') : `${+(p.vmin ?? 0).toPrecision(4)}–${p.vmax === undefined ? '?' : +p.vmax.toPrecision(4)} V`);
/** Voltage already added by the sources wired in series below this one: its return joined to another output, and so on down. */
function under(p: Project, a: End, seen = new Set<string>()): { lo: number; hi: number; n: number } {
  seen.add(a[0]); for (const g of portsOf(p, a[0]) ?? []) if (g.role === 'gnd' && g.kind === 'elec') for (const c of Object.values(p.connections)) {
    const o = c.a[0] === a[0] && c.a[1] === g.id ? c.b : c.b[0] === a[0] && c.b[1] === g.id ? c.a : null; if (!o || seen.has(o[0]) || !p.instances[o[0]]) continue; const q = port(p, o); if (q.role !== 'pos' || q.io !== 'out') continue; const d = under(p, o, seen); return { lo: (q.vmin ?? q.vmax ?? 0) + d.lo, hi: (q.vmax ?? q.vmin ?? 0) + d.hi, n: d.n + 1 };
  } return { lo: 0, hi: 0, n: 0 };
}
/** Two separate questions: does it physically mate, and will it work electrically or as a signal? */
export function compat(p: Project, a: End, b: End): Compat {
  let A = port(p, a), B = port(p, b); const nm = (e: End, q: PortDef) => `${p.instances[e[0]].name} ${q.name ?? q.id}`, r: string[] = []; let fit = true, level: Compat['level'] = 'ok'; const bad = (s: string) => { level = 'bad'; r.push(s); }, warn = (s: string) => { if (level === 'ok') level = 'warn'; r.push(s); };
  if (a[0] === b[0] && a[1] === b[1]) return { fit: false, level: 'bad', reasons: ['A port cannot connect to itself.'] };
  const mech = new Set(['shaft', 'gear', 'belt']);
  if (A.kind !== B.kind && !(mech.has(A.kind) && mech.has(B.kind) && A.kind === B.kind)) return { fit: false, level: 'bad', reasons: [`${nm(a, A)} is a ${KIND[A.kind]} port and ${nm(b, B)} is a ${KIND[B.kind]} port. They do not mate.`] };
  if (A.conn && B.conn) {
    if (A.conn.fam !== B.conn.fam) { fit = false; bad(`${nm(a, A)} uses the ${A.conn.fam} connector family. ${nm(b, B)} uses ${B.conn.fam}.`); }
    else { if (A.conn.g && A.conn.g === B.conn.g) { fit = false; bad(`Both sides are ${A.conn.g === 'm' ? 'plugs' : 'sockets'}. One plug and one socket are needed.`); } if ((A.conn.key ?? '') !== (B.conn.key ?? '')) { fit = false; bad(`The keys differ: ${A.conn.key ?? 'none'} on ${nm(a, A)}, ${B.conn.key ?? 'none'} on ${nm(b, B)}. The plug will not seat.`); }
      // A keyed connector goes in one way round, so its + contact can only meet the other + contact.
      else if (A.conn.key && A.conn.g && B.conn.g && A.conn.g !== B.conn.g && ((A.role === 'pos' && B.role === 'gnd') || (A.role === 'gnd' && B.role === 'pos'))) { fit = false; bad(`Polarity: ${nm(a, A)} and ${nm(b, B)} would meet only with the plug the wrong way round. Its key stops that. Join + to +.`); } }
  }
  if (A.kind === 'elec') {
    if ((A.role === 'pos' && B.role === 'gnd') || (A.role === 'gnd' && B.role === 'pos')) warn(`Polarity: this joins a positive terminal to a return terminal. Right for cells in series, a short circuit otherwise.`);
    if (B.io === 'out' && A.io !== 'out') [A, B, a, b] = [B, A, b, a];
    if (A.io === 'out' && B.io === 'out' && A.role === 'pos' && B.role === 'pos' && A.vmin !== undefined && B.vmin !== undefined && Math.abs(A.vmin - B.vmin) > 0.05) bad(`Two sources with different voltages (${rng(A)} and ${rng(B)}) would fight each other.`);
    if (A.io === 'out' && B.io === 'in' && A.role === 'pos' && B.role === 'pos') {
      // Sources stacked in series below this one add to what it supplies.
      const st = under(p, a), hi = (A.vmax ?? A.vmin ?? 0) + st.hi, S = st.n ? { ...A, vmin: (A.vmin ?? A.vmax ?? 0) + st.lo, vmax: A.vmax === undefined ? undefined : hi } : A, who = st.n ? `${nm(a, A)}, with ${st.n} more in series,` : nm(a, A);
      if (B.vmax !== undefined && hi > B.vmax * 1.0001) bad(`${who} supplies ${rng(S)}. ${nm(b, B)} accepts ${rng(B)}. The part would be over its voltage limit.`); else if (B.vmin !== undefined && (S.vmax ?? Infinity) < B.vmin) bad(`${who} supplies only ${rng(S)}. ${nm(b, B)} needs ${rng(B)}.`);
    }
  }
  if (A.kind === 'data') {
    if (A.io === 'out' && B.io === 'out') bad('Both ports are outputs. An output must feed an input.'); if (A.io === 'in' && B.io === 'in') bad('Both ports are inputs. Something must drive this signal.');
    if (A.proto && B.proto && A.proto !== B.proto) bad(`Different protocols: ${A.proto} and ${B.proto}. The plug may fit, but the signal means nothing to the receiver.`); if (A.dim && B.dim && A.dim !== B.dim && ![A.dim, B.dim].includes('none')) bad(`This connects ${A.dim} data to a ${B.dim} input. Add a converter or a controller.`);
    const inp = A.io === 'in' ? a : B.io === 'in' ? b : null; if (inp && Object.values(p.connections).some(c => c.on && c.kind === 'data' && [c.a, c.b].some(e => e[0] === inp[0] && e[1] === inp[1]) && ![c.a, c.b].some(e => e[0] === (inp === a ? b : a)[0] && e[1] === (inp === a ? b : a)[1]))) warn('Another output already drives this input. Two drivers can conflict.');
  }
  if (A.kind === 'fluid' && A.io && A.io === B.io && A.io !== 'bi') bad(`Both fluid ports are ${A.io === 'in' ? 'inlets' : 'outlets'}.`); if (A.kind === 'optical' && A.io && A.io === B.io && A.io !== 'bi') warn('Light would travel the wrong way through one of these parts.');
  if (Object.values(p.connections).some(c => (same(c.a, a) && same(c.b, b)) || (same(c.a, b) && same(c.b, a)))) { fit = false; bad('These two ports are already connected.'); }
  if (!r.length) r.push(A.kind === 'elec' ? 'Terminals can be joined.' : 'These ports are compatible.'); return { fit, level, reasons: r };
}
const same = (a: End, b: End) => a[0] === b[0] && a[1] === b[1];
export const KIND: Record<string, string> = { elec: 'electrical', data: 'data', shaft: 'shaft', gear: 'gear mesh', belt: 'belt', thermal: 'thermal', fluid: 'fluid', optical: 'light path', rf: 'radio', net: 'network', air: 'air path', mount: 'mounting' };
void flatten;
