import type { Cmd, Project } from '../core/types';
import type { Dial, Knob, Task, Todo } from '../content/course';
import type { Slip, Verdict, Why } from '../sim/coach';
import { SLIP, nextFix } from '../sim/coach';
import { courseOf } from '../content/course';
import { grade, isAlone, nextUp, seen, skillOf, slip as addSlip } from '../content/mind';
import { emptyProgress, runProbe } from '../content/learn';
import { partBench } from '../content/own'; import type { Mystery } from '../content/learn';
import { apply } from '../core/doc';
import { portsOf } from '../core/flat';
import { app, nameOf } from './store';
/** One lesson is always the same seven steps, whatever it teaches. Lessons are data. This file runs them. */
export const STEPS = ['Understand', 'Observe', 'Predict', 'Experiment', 'Solve', 'Correct', 'Master'];
export interface Study {
  /** `course` is a lesson, `task` an exercise made from a project, `part` free play with one part. */
  kind: 'course' | 'task' | 'part'; id: string; name: string; step: number; sub: number; far: number; seed: number; level: number; hints: number; misses: number; slips: Slip[]; mine: string[];
  todo: Todo | null; v: Verdict | null; ok: boolean; busy: boolean; why: boolean; wrong: boolean; pick: number | null; ans: number | null; end: 'alone' | 'help' | null; wire: boolean; /** Kinds of contacts this task needs. Only these get a dot. */ dots: string[]; lit?: string[]; speed: number;
  /** Where the learner came from. Leaving goes back there. */ back: { p: Project; home: boolean }; dials: Dial[]; knobs: Knob[]; faults?: { id: string; name: string }[]; fault?: string; base: Project; /** The bench of the task as it was given, without anybody’s mistakes. */ ref?: Project;
}
const now = () => Date.now(), cur = () => app.s.study, put = (x: Partial<Study>) => { const s = cur(); if (s) app.set({ study: { ...s, ...x } }); };
let turn = 0, timer = 0;
const blank = { hints: 0, misses: 0, v: null, ok: false, busy: false, why: false, wrong: false, pick: null, ans: null, end: null, todo: null, wire: false, dots: [], lit: undefined, fault: undefined } satisfies Partial<Study>;
const parts = (l: (string | undefined)[]) => [...new Set(l.filter((x): x is string => !!x))];
async function show(p: Project, x: Study, keepView = false) { const n = ++turn; app.set({ probe: null }); await app.load({ ...p, kind: 'preset' }, { study: { ...x, base: p }, keepView }); if (n !== turn || !cur()) return; if (!keepView) app.view?.frame(undefined, 1.42); app.set({ speed: x.speed, status: '' }); app.play(); }
const backNow = () => cur()?.back ?? { p: app.s.p, home: app.s.home };
const taskOf = (id: string, step: number, seed: number, level: number): Task => { const c = courseOf(id); return step === 6 ? c.master(seed, level) : c.solve(seed, level); };
/** Prepares the bench of one step. Every step starts from a fresh one, so nothing can be broken for good. */
async function enter(step: number, sub = 0, o: Partial<Study> = {}) {
  const s = cur() ?? (o as Study), c = courseOf(o.id ?? s.id), seed = o.seed ?? s.seed, level = o.level ?? s.level, x: Study = { ...s, ...blank, ...o, step, sub, far: Math.max(o.far ?? s.far ?? 0, step), dials: [c.dial], knobs: [], speed: c.speed ?? 1 }; let p: Project, keep = false;
  if (step <= 1) { p = apply(c.make(), c.watch[0].set); x.lit = step ? [c.dial.inst] : undefined; keep = step === 1 && cur()?.step === 0; }
  else if (step === 2) { p = apply(c.make(), c.guess.pre ?? []); }
  else if (step === 3) { p = c.playOn?.() ?? c.make(); for (let i = 0; i < sub; i++) p = apply(p, c.play[i].solve); x.ref = p; use(x, c.play[sub], p, c.dial); }
  else { const t = taskOf(c.id, step === 5 ? 4 : step, step === 5 && !c.slip.length ? seed + 1 : seed, level); p = t.make; x.ref = t.make; if (step === 5 && c.slip.length) p = apply(apply(p, t.todo.solve), c.slip); use(x, t.todo, p, step === 6 ? undefined : c.dial); if (step === 5) { x.lit = undefined; x.wire = t.todo.tool !== 'swap'; } }
  const pr = app.s.progress; if (x.kind === 'course') app.setProgress({ ...pr, at: { id: c.id, step } }); await show(p, x, keep); if (step === 5) void test();
}
function use(x: Study, t: Todo, p: Project, d?: Dial) { x.todo = t; x.wire = t.tool === 'wire'; const K = new Set<string>(t.solve.filter(c => c.c === 'connect').map(c => { const [i, q] = c.a as [string, string]; return portsOf(p, i)?.find(y => y.id === q)?.kind ?? 'elec'; })); if (K.has('data')) K.add('elec'); x.dots = K.size ? [...K] : ['elec', 'data', 'fluid', 'thermal']; x.lit = t.lit ?? parts([...t.want.map(w => w.read.inst), ...(t.knobs ?? []).filter(k => !k.env).map(k => k.inst)]); x.knobs = t.knobs ?? []; x.dials = t.dials ?? t.want.filter((w, i, l) => !w.read.r.startsWith('param:') && l.findIndex(y => y.read.inst === w.read.inst && y.read.r === w.read.r) === i).slice(0, 2).map(w => (d && d.inst === w.read.inst && d.r === w.read.r ? d : { inst: w.read.inst, r: w.read.r, label: '' })); }
export async function openCourse(id: string, step = 0) { const c = courseOf(id); if (!c) return; const back = backNow(); if (!cur()) await app.flush(); const k = skillOf(app.s.progress, id); await enter(step, 0, { kind: 'course', id, name: c.name, seed: k.seed, level: k.lv, far: step, slips: [], mine: [], back } as Partial<Study> as Study); }
/** The big button: carry on with an open lesson, a due review or the next new idea. */
export function startLearning() { const pr = app.s.progress, n = nextUp(pr, now()); if (pr.at && courseOf(pr.at.id) && !(n?.why === 'review')) void openCourse(pr.at.id, pr.at.step); else if (!n) app.set({ left: 'learn', home: false }); else void (n.why === 'next' ? openCourse(n.id) : openReview(n.id)); }
/** Straight to a new problem, without the lesson. For reviews and for people who know it already. */
export const openReview = (id: string) => openCourse(id, 6);
export async function openWires() { const p = app.s.p, back = backNow(), src = cur()?.kind === 'task' ? back.p : p, seed = Math.floor(Math.random() * 1e6), t = await app.ask<Task | null>({ k: 'wires', p: { ...src, assets: {} }, seed, level: Math.min(2, app.s.progress.tally?.alone ?? 0) }).catch(() => null); if (!t) { app.toast('Nothing here can be practised yet. The project needs a source, a working part and wires between them.'); return; } if (!cur()) await app.flush(); const x = { ...blank, kind: 'task', id: 'own', name: `Rewire ${src.name}`, step: 4, sub: 0, far: 4, seed, level: 0, slips: [], mine: [], back, knobs: [], dials: [], speed: 1, base: p } as Study; use(x, t.todo, t.make); x.ref = t.make; await show({ ...t.make, assets: src.assets }, x); }
export async function openFault() { const s = app.s, own = s.mystery?.own, p = own?.base ?? s.p, seed = (s.mystery?.seed ?? turn) + 1; const r = await app.ask<{ m: Mystery; p: Project } | null>({ k: 'fault', p: { ...p, assets: {} }, seed }).catch(() => null); if (!r) { app.toast('Nothing here can fail in a way that shows. The project needs a source, a working part and wires between them.'); return; } await app.flush(); app.startMysteryRun('own', seed, { ...r.p, assets: p.assets }, { m: r.m, base: p }); }
export async function openPart(id: string) { const p = app.s.p, b = partBench(p, id), back = backNow(); await app.flush(); await show({ ...p, faults: {} }, { ...blank, kind: 'part', id, name: p.instances[id].name, step: 3, sub: 0, far: 3, seed: 0, level: 0, slips: [], mine: [], back, knobs: b.knobs, dials: b.dials, faults: b.faults, speed: 1, base: p, lit: [id] } as Study, true); }
// ---------- judging ----------
/** Asks the model whether the bench does what was wanted. The answer never depends on which wire was placed. */
async function test(): Promise<Verdict | null> { const s = cur(); if (!s?.todo) return null; const p = app.s.p, n = turn, { red, black } = app.s; try { const v = await app.ask<Verdict>({ k: 'judge', p: { ...p, assets: {} }, wants: s.todo.want, probes: red && black ? [red, black] : null }); if (n !== turn || app.s.p !== p) return null; const h = cur(); if (h) app.set({ study: { ...h, v } }); return v; } catch { return null; } }
const REAL = new Set<Slip>(['short', 'limit', 'reversed']);
/** After every change. Building steps pass by themselves; the last step waits for “Check”, so that guessing shows. */
function changed() { const s = cur(); if (!s?.todo || s.ok) return; clearTimeout(timer); if (s.why || s.wrong) put({ why: false, wrong: false }); timer = window.setTimeout(() => void test().then(v => { const h = cur(); if (!v || !h || h.ok) return; if (v.ok && h.step !== 6 && !h.todo?.ask4) { win(); return; } if (h.step !== 6 && v.why[0] && REAL.has(v.why[0].k)) note(v.why, true); }), 260); }
app.onStudy = changed;
function note(w: Why[], loud: boolean) { const s = cur(); if (!s || !w[0]) return; const f = w[0], first = !s.mine.includes(f.text) && s.step !== 5; if (first) app.setProgress(addSlip(app.s.progress, [f.k])); put({ why: loud, slips: first ? [...s.slips, f.k] : s.slips, mine: first ? [...s.mine, f.text].slice(-3) : s.mine, lit: f.inst ? [f.inst] : s.lit }); }
/** The reward is to see it work: the first condition that should do something is switched on for real. */
function proud(s: Study) { const w = s.todo?.want.find(x => x.set && x.lo !== undefined); if (w?.set) app.run(w.set, 'It works'); }
function win() { const s = cur(); if (!s) return; app.set({ from: null, conn: null, sel: [] }); if (s.step !== 6 && s.kind === 'course') { put({ ok: true, why: false, wrong: false, wire: false, lit: undefined }); proud(s); return; } const out = { solved: true, hints: s.hints, misses: s.misses }, alone = isAlone(out), pr = app.s.progress; app.setProgress(s.kind === 'course' ? { ...seen(grade(pr, s.id, out, now()), s.id), at: undefined } : { ...pr, tally: { all: (pr.tally?.all ?? 0) + 1, alone: (pr.tally?.alone ?? 0) + (alone ? 1 : 0) } }); put({ ok: true, why: false, wrong: false, wire: false, lit: undefined, end: alone ? 'alone' : 'help' }); proud(s); }
export async function check() { put({ busy: true }); const v = await test(), s = cur(); put({ busy: false }); if (!v || !s) return; if (v.ok) { win(); return; } if (s.step === 6) put({ misses: s.misses + 1, wrong: true, why: false }); else note(v.why, true); }
/** An explanation is help. In the last step it means that this problem counts as practice. */
export async function why() { const v = cur()?.v ?? (await test()); const s = cur(); if (!s || !v) return; note(v.why, true); if (s.step === 6) put({ hints: cur()!.hints + 1, wrong: false }); }
export function hint() { const s = cur(); if (s?.todo) put({ hints: s.hints + 1, why: false }); }
/** After the hints, one step of the worked solution at a time. The learner sees which one it was. */
export function oneStep() { const s = cur(); if (!s?.todo) return; const f = nextFix(app.s.p, s.todo.solve, s.ref); if (!f) { void again(true); return; } const c = f as Cmd & { a?: [string, string]; b?: [string, string]; id?: string }; if (app.run(f, 'One step of the solution')) put({ hints: s.hints + 1, lit: parts([c.a?.[0], c.b?.[0], c.id && app.s.p.instances[c.id] ? c.id : undefined]) }); }
export const stepSaid = (c: Cmd | null, p: Project) => { if (!c) return ''; if (c.c === 'disconnect') { const k = p.connections[c.id as string]; return k ? `Take off: ${nameOf(k.a[0])} to ${nameOf(k.b[0])}` : ''; } const a = c.a as [string, string] | undefined, b = c.b as [string, string] | undefined; return a && b ? `${nameOf(a[0])} to ${nameOf(b[0])}` : p.instances[c.id as string]?.name ?? ''; };
// ---------- moving on ----------
export async function next() { const s = cur(); if (!s) return; const c = s.kind === 'course' ? courseOf(s.id) : null; if (!c) return; if (s.step === 1 && s.sub < c.watch.length - 1) { watch(s.sub + 1); return; } if (s.step === 3 && s.sub < c.play.length - 1) { const sub = s.sub + 1, x: Study = { ...s, ...blank, sub, ref: app.s.p }; use(x, c.play[sub], app.s.p, c.dial); app.set({ study: x, red: null, black: null, probe: null }); void test(); return; } if (s.step < 6) await enter(s.step + 1); }
export function watch(i: number) { const s = cur(), c = s && courseOf(s.id), w = c?.watch[i]; if (!w) return; app.run(w.set, 'Demonstration'); put({ sub: i }); if (w.meter) app.set({ red: w.meter[0], black: w.meter[1] }); }
export const goStep = (i: number) => enter(i);
/** A fresh bench for the same task. Help that was used stays counted. */
export async function again(keep = false) { const s = cur(); if (!s) return; if (s.kind === 'course' && s.step !== 3) { await enter(s.step, 0); } else if (s.kind === 'course') await enter(3, s.sub); else await show(s.base, { ...s, ...blank, todo: s.todo, wire: s.kind === 'task', lit: s.kind === 'part' ? [s.id] : undefined }); if (keep || s.hints || s.misses) put({ hints: s.hints, misses: s.misses }); }
/** Another problem about the same idea, never the same numbers. */
export async function another() { const s = cur(); if (!s) return; if (s.kind === 'task') { await openWires(); return; } const k = skillOf(app.s.progress, s.id); await enter(6, 0, { seed: k.seed, level: k.lv, slips: [], mine: [] }); }
export function guess(i: number) { const s = cur(); if (!s) return; const c = courseOf(s.id), r = runProbe({ ...c.guess, make: () => apply(c.make(), c.guess.pre ?? []), label: '', dim: 'none', look: '' }); put({ pick: i, ans: r.ans, ok: true, lit: [c.guess.read.inst] }); app.run(c.guess.set, 'Made the change'); }
// ---------- hands ----------
export function turnKnob(k: Knob, v: number) { const p = app.s.p, G = p.instances[k.inst]?.graph as { nodes: { id: string; p?: Record<string, number> }[] } | undefined; if (k.env) app.run({ c: 'env', x: { [k.k]: v } }, k.label, { merge: `knob ${k.k}` }); else if (k.node && G) app.run({ c: 'setInst', id: k.inst, x: { graph: { ...G, nodes: G.nodes.map(n => (n.id === k.node ? { ...n, p: { ...n.p, [k.k]: v, ...(k.k === 'on' && n.p?.off !== undefined && n.p.on ? { off: (v * n.p.off) / n.p.on } : {}) } } : n)) } } } as unknown as Cmd, k.label, { merge: `knob ${k.node}` }); else app.run({ c: 'setParam', id: k.inst, k: k.k, v }, k.label, { merge: `knob ${k.inst} ${k.k}` }); }
export function swap(id: string) { const s = cur(); if (!s) return; app.run({ c: 'repair', on: { inst: id } }, `Replaced ${nameOf(id)}`); clearTimeout(timer); void test().then(v => { const h = cur(); if (!v || !h) return; if (v.ok) { win(); return; } put({ misses: h.misses + 1 }); if (h.step === 6) put({ wrong: true }); else note(v.why, true); }); }
export function breakIt(f: string | null) { const s = cur(); if (!s) return; const c: Cmd[] = Object.keys(app.s.p.faults).map(id => ({ c: 'clearFault', id })); if (f) c.push({ c: 'fault', f: { id: 'try', on: { inst: s.id }, fault: f } }); if (c.length) app.run(c, f ? 'Broke it on purpose' : 'Repaired it'); put({ fault: f ?? undefined }); }
export function touch(red: [string, string] | null, black: [string, string] | null) { app.set({ red, black, probe: null }); }
// ---------- leaving ----------
/** Keep the bench and play freely. From here on it is an ordinary project. */
export function free() { const s = cur(); if (!s) return; turn++; clearTimeout(timer); app.set({ study: null, probe: null, red: null, black: null, home: false, right: true, status: 'This bench is yours now. Change anything you like.' }); }
/** Back to what was open before the lesson. */
export async function leave(learn = true) { const s = cur(); if (!s) return; turn++; clearTimeout(timer); app.set({ study: null, save: 'saved', probe: null, red: null, black: null }); if (s.back.p.kind === 'project' && app.s.files.some(f => f.id === s.back.p.id)) await app.openSaved(s.back.p.id); else await app.load(s.back.p, { home: s.back.home }); if (learn) app.set({ left: 'learn' }); }
export const resetProgress = () => app.setProgress(emptyProgress());
export { SLIP };
