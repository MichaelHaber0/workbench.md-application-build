/** What the program knows about a real product, and how it knows it. A value without a source cannot be stored. */
import { DIMS, fmt, type Dim } from '../core/units';
export type Status = 'VERIFIED' | 'CORROBORATED' | 'INFERRED' | 'APPROXIMATED' | 'UNKNOWN' | 'CONFLICTING';
export const STATUS: Record<Status, string> = { VERIFIED: 'The maker or an official register says so for this exact product.', CORROBORATED: 'At least two independent sources agree.', INFERRED: 'One credible source says so, or it follows from other known values. Not confirmed by the maker.', APPROXIMATED: 'A stated engineering estimate, not a measurement.', UNKNOWN: 'No evidence was found.', CONFLICTING: 'Sources of equal weight disagree.' };
/** maker and registry are authoritative. catalog, community and user are credible. */
export type Rank = 'maker' | 'registry' | 'catalog' | 'community' | 'user';
export interface Source { id: string; rank: Rank; /** Publisher. Two sources from one publisher count once. */ who: string; title: string; url?: string; file?: string; at: string; lic: string; /** It speaks about this exact product, not only its family. */ exact: boolean; why: string }
export interface Claim { v: number | string; src: string; /** Page, table or field. */ where: string; /** The words that were read. */ quote: string; how?: 'stated' | 'calculated' | 'typical'; rule?: string }
export interface Fact { k: string; claims: Claim[]; /** A source the person chose in a conflict. */ pick?: string }
export type Level = 1 | 2 | 3 | 4 | 5 | 6;
export const LEVEL: Record<Level, string> = { 1: 'Official CAD', 2: 'From documented drawings', 3: 'From an added file or pictures', 4: 'Built from known sizes', 5: 'Approximate shape', 6: 'Placeholder. The shape is unknown' };
export interface Comp { id: string; name: string; role: string; qty: number; parent: string | null; exist: Claim[]; facts: Record<string, Fact>; hazard?: string; /** From a removal step or a parts list, so it is a thing you can hold. */ solid?: boolean }
export type Rel = 'contains' | 'connects to' | 'powers' | 'controls' | 'communicates with' | 'converts' | 'supports' | 'mounts to' | 'transfers heat to' | 'depends on' | 'replaces' | 'compatible with' | 'made by' | 'documented by';
export interface Link { a: string; b: string; rel: Rel; claims: Claim[] }
export interface Step { id: string; title: string; part?: string; guide: string; tools: string[]; screws: { n: number; len?: number }[]; claim: Claim }
export interface Doc { id: string; title: string; url?: string; kind: 'manual' | 'datasheet' | 'leaflet' | 'other'; src?: string; read: 'no' | 'yes' | 'failed'; note?: string; who: string; rank: Rank }
export const STAGES = [['identify', 'Identify the product'], ['specs', 'Read published data'], ['documents', 'Read documents'], ['components', 'List components'], ['verify', 'Compare sources'], ['geometry', 'Build the shape'], ['assembly', 'Work out the assembly'], ['simulation', 'See what can be calculated'], ['check', 'Check the result'], ['finish', 'Save']] as const;
export type StageId = (typeof STAGES)[number][0];
export interface Stage { st: 'done' | 'part' | 'none' | 'fail' | 'run'; msg: string }
export interface Log { at: string; what: string; why?: string }
export interface Tech {
  format: 'workbench-technology'; version: 2; id: string; rev: number; cat: string; title: string; ask: string; made: string; at: string;
  facts: Record<string, Fact>; comps: Comp[]; links: Link[]; steps: Step[]; sources: Source[]; docs: Doc[]; stages: Partial<Record<StageId, Stage>>; log: Log[];
  /** Earlier states, newest first, without their own history. */ past: { rev: number; at: string; why: string; text: string }[];
  /** Official CAD, when the person added one: part of a Workbench mesh asset file. */ cad?: { name: string; src: string; def: string };
}
export const TECH_VERSION = 2;

const eq = (a: number | string, b: number | string, k: string) => { if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= Math.max(Math.abs(a), Math.abs(b)) * tolOf(k) + 1e-12; if (k === 'vin' || k === 'fin') { const R = (x: number | string) => { const l = (String(x).match(/\d+(?:\.\d+)?/g) ?? []).map(Number); return l.length ? [Math.min(...l), Math.max(...l)] : null; }, p = R(a), q = R(b); if (p && q) return (p[0] >= q[0] && p[1] <= q[1]) || (q[0] >= p[0] && q[1] <= p[1]); } const n = (x: number | string) => String(x).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''), x = n(a), y = n(b); return x === y || (x.length > 2 && y.length > 2 && (x.includes(y) || y.includes(x))); };
/** Published values are rounded differently. Counts must match exactly. A supply range that lies inside another one does not contradict it. */
const tolOf = (k: string) => (/^n_|^px|cores|threads/.test(k) ? 0 : 0.012);
export interface View { v: number | string | null; status: Status; why: string; by: Claim[]; odd: Claim[] }
const STRONG = (s?: Source) => !!s && s.exact && (s.rank === 'maker' || s.rank === 'registry');
/** The status of a value follows from its evidence alone. Nothing else can set it. */
export function look(f: Fact | undefined, S: Record<string, Source>): View {
  const C = f?.claims.filter(c => S[c.src]) ?? []; if (!f || !C.length) return { v: null, status: 'UNKNOWN', why: 'No source gave this value.', by: [], odd: [] };
  const said = C.filter(c => !c.how || c.how === 'stated'); if (!said.length) { const c = C.find(x => x.how === 'calculated') ?? C[0]; return { v: c.v, status: c.how === 'typical' ? 'APPROXIMATED' : 'INFERRED', why: c.rule ?? 'Follows from other values.', by: [c], odd: C.filter(x => x !== c && !eq(x.v, c.v, f.k)) }; }
  const G: Claim[][] = []; for (const c of said) { const g = G.find(x => eq(x[0].v, c.v, f.k)); if (g) g.push(c); else G.push([c]); }
  const strong = (g: Claim[]) => g.some(c => STRONG(S[c.src])), whos = (g: Claim[]) => new Set(g.filter(c => S[c.src].exact).map(c => S[c.src].who)).size, name = (g: Claim[]) => [...new Set(g.map(c => S[c.src].who))].join(' and ');
  if (f.pick) { const g = G.find(x => x.some(c => c.src === f.pick)); if (g) { const c = g.find(x => x.src === f.pick)!; return { v: c.v, status: G.length > 1 ? 'CONFLICTING' : strong(g) ? 'VERIFIED' : whos(g) > 1 ? 'CORROBORATED' : 'INFERRED', why: G.length > 1 ? `Sources disagree. You chose ${S[c.src].who}.` : 'You chose this source.', by: g, odd: said.filter(x => !g.includes(x)) }; } }
  const best = (g: Claim[]) => g.find(c => STRONG(S[c.src])) ?? g.find(c => S[c.src].exact) ?? g[0], st = G.filter(strong);
  if (st.length > 1) { const g = st[0]; return { v: best(g).v, status: 'CONFLICTING', why: `${st.map(name).join(' and ')} give different values.`, by: g, odd: said.filter(c => !g.includes(c)) }; }
  if (st.length === 1) { const g = st[0], o = said.filter(c => !g.includes(c)); return { v: best(g).v, status: 'VERIFIED', why: `${name(g.filter(c => STRONG(S[c.src])))} states it for this product.${o.length ? ` ${name(o)} says something else.` : ''}`, by: g, odd: o }; }
  const two = G.filter(g => whos(g) > 1); if (two.length === 1) { const g = two[0], o = said.filter(c => !g.includes(c)); return { v: best(g).v, status: 'CORROBORATED', why: `${name(g)} agree.${o.length ? ` ${name(o)} says something else.` : ''}`, by: g, odd: o }; }
  const ex = G.filter(g => g.some(c => S[c.src].exact)), pool = ex.length ? ex : G; if (pool.length > 1) return { v: best(pool[0]).v, status: 'CONFLICTING', why: `${pool.map(name).join(' and ')} give different values.`, by: pool[0], odd: said.filter(c => !pool[0].includes(c)) };
  const g = pool[0], c = best(g); return { v: c.v, status: 'INFERRED', why: S[c.src].exact ? `Only ${S[c.src].who} says so.` : `${S[c.src].who} says so about the product family, not this exact model.`, by: g, odd: said.filter(x => !g.includes(x)) };
}
export const srcMap = (t: Tech) => Object.fromEntries(t.sources.map(s => [s.id, s]));
export const see = (t: Tech, k: string, c?: Comp) => look((c ? c.facts : t.facts)[k], srcMap(t));
export const val = (t: Tech, k: string): number | null => { const x = see(t, k).v; return typeof x === 'number' ? x : null; };
export const str = (t: Tech, k: string): string => { const x = see(t, k).v; return x === null ? '' : String(x); };
export const exists = (c: Comp, S: Record<string, Source>): View => look({ k: 'exists', claims: c.exist.map(x => ({ ...x, v: 'yes' })) }, S);
export const show = (v: number | string | null, dim?: Dim, unit?: string) => (v === null ? 'unknown' : typeof v === 'number' ? (dim && dim !== 'count' && dim !== 'none' ? fmt(v, dim, unit) : `${+v.toPrecision(6)}${unit ? ` ${unit}` : ''}`) : v);

const rec = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x), S0 = (x: unknown, n = 300) => typeof x === 'string' && x.length <= n, HTTPS = (x: unknown) => x === undefined || (typeof x === 'string' && /^https:\/\//.test(x) && x.length <= 2000);
/** Older files are lifted step by step. A file from a newer program is refused, not guessed at. */
export function openTech(text: string): Tech {
  let j: unknown; try { j = JSON.parse(text, (k, v) => (k === '__proto__' || k === 'constructor' || k === 'prototype' ? undefined : v)); } catch { throw new Error('This product file is damaged.'); } if (!rec(j) || j.format !== 'workbench-technology') throw new Error('This is not a product file.');
  if (typeof j.version !== 'number' || j.version > TECH_VERSION) throw new Error('This product file comes from a newer version of Workbench.'); if (j.version < 1) throw new Error('This product file is damaged.');
  // Version 1 had no document list and kept steps as plain titles.
  if (j.version === 1) { j.docs ??= []; j.steps = ((j.steps as unknown[]) ?? []).map((s, i) => (typeof s === 'string' ? { id: `s${i + 1}`, title: s, guide: '', tools: [], screws: [], claim: { v: s, src: ((j as { sources?: { id: string }[] }).sources ?? [])[0]?.id ?? '', where: 'step', quote: s } } : s)); j.past ??= []; j.version = 2; }
  const e = checkTech(j); if (e.length) throw new Error(`This product file is damaged. ${e[0]}`); return j as unknown as Tech;
}
export function checkTech(j: Record<string, unknown>): string[] {
  const e: string[] = [], t = j as unknown as Tech; if (!S0(t.id, 64) || !/^[a-z0-9-]+$/.test(t.id)) e.push('The id is not valid.'); for (const k of ['cat', 'title', 'ask', 'made', 'at'] as const) if (!S0(t[k], 400)) e.push(`"${k}" is missing.`); for (const k of ['comps', 'links', 'steps', 'sources', 'docs', 'log', 'past'] as const) if (!Array.isArray(t[k])) e.push(`"${k}" is missing.`); if (!rec(t.facts)) e.push('"facts" is missing.'); if (!rec(t.stages)) e.push('"stages" is missing.'); if (e.length) return e;
  const ids = new Set(t.sources.map(s => s.id)), comp = new Set(t.comps.map(c => c.id)), claim = (c: Claim, at: string) => { if (!rec(c) || !ids.has(c.src)) e.push(`${at} has a value without a source.`); else if (!(typeof c.v === 'string' ? c.v.length <= 600 : Number.isFinite(c.v))) e.push(`${at} has a value that cannot be read.`); };
  for (const s of t.sources) if (!S0(s.title, 400) || !HTTPS(s.url) || !['maker', 'registry', 'catalog', 'community', 'user'].includes(s.rank)) e.push(`Source ${String(s.id).slice(0, 40)} is not valid.`); for (const [k, f] of Object.entries(t.facts)) { if (!Array.isArray(f?.claims)) e.push(`${k} is not valid.`); else for (const c of f.claims) claim(c, k); }
  for (const c of t.comps) { if (!S0(c.id, 80) || !S0(c.name, 200) || !Array.isArray(c.exist) || !c.exist.length) { e.push(`Component ${String(c?.name).slice(0, 40)} has no evidence.`); continue; } c.exist.forEach(x => claim(x, c.name)); if (c.parent && !comp.has(c.parent)) e.push(`${c.name} belongs to a part that is not listed.`); for (const f of Object.values(c.facts ?? {})) f.claims.forEach(x => claim(x, c.name)); }
  const loop = t.comps.some(c => { const seen = new Set<string>(); for (let x: string | null = c.id; x; x = t.comps.find(y => y.id === x)?.parent ?? null) { if (seen.has(x)) return true; seen.add(x); } return false; }); if (loop) e.push('A component contains itself.'); for (const l of t.links) { if ((l.a !== 'product' && !comp.has(l.a)) || !Array.isArray(l.claims)) e.push('A link points at a missing part.'); else l.claims.forEach(c => claim(c, 'A link')); } for (const s of t.steps) claim(s.claim, s.title); for (const d of t.docs) if (!HTTPS(d.url)) e.push('A document address is not valid.'); return e.slice(0, 20);
}
export const isDim = (d: string): d is Dim => d in DIMS;
