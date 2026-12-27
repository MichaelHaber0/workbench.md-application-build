import { COURSES, TRACKS, courseOf, type Track } from './course';
import { DAY, DAYS, type Progress, type Skill } from './learn';
import { SLIP, type Slip } from '../sim/coach';
/** How one independent problem went. `misses` counts builds that were checked and did not work. */
export interface Outcome { solved: boolean; hints: number; misses: number; slips?: Slip[] }
const NEW: Skill = { lv: 0, seen: 0, tries: 0, alone: 0, seed: 0 };
export const skillOf = (pr: Progress, id: string): Skill => pr.skill?.[id] ?? NEW;
export const known = (pr: Progress, id: string) => !!skillOf(pr, id).mastered;
/** Solved alone means: no hint, and at most one build that did not work. */
export const isAlone = (o: Outcome) => o.solved && o.hints === 0 && o.misses <= 1;
const addSlips = (pr: Progress, l: Slip[] = []) => { const s = { ...(pr.slips ?? {}) }; for (const k of l) s[k] = (s[k] ?? 0) + 1; return s; };
/** Mistakes made on the way count, whether or not the lesson is finished. */
export const slip = (pr: Progress, l: Slip[]): Progress => ({ ...pr, slips: addSlips(pr, l) });
export const seen = (pr: Progress, id: string): Progress => ({ ...pr, skill: { ...(pr.skill ?? {}), [id]: { ...skillOf(pr, id), seen: skillOf(pr, id).seen + 1 } } });
/** Records the last problem of a lesson or a review. Alone: mastered, one level up, next review later. With help: not mastered, same idea again tomorrow with another problem. */
export function grade(pr: Progress, id: string, o: Outcome, now: number): Progress {
  const k = skillOf(pr, id), alone = isAlone(o), step = alone ? Math.min((k.step ?? -1) + 1, DAYS.length) : 0;
  const next: Skill = { ...k, tries: k.tries + 1, alone: k.alone + (alone ? 1 : 0), seed: k.seed + 1, lv: alone ? Math.min(2, k.lv + 1) : Math.max(0, k.lv - (o.solved && o.misses <= 1 ? 0 : 1)), last: alone ? 'alone' : o.solved ? 'help' : 'wrong', step, due: alone && step >= DAYS.length ? undefined : now + DAYS[Math.min(step, DAYS.length - 1)] * DAY, mastered: alone ? k.mastered ?? now : undefined };
  const skill = { ...(pr.skill ?? {}), [id]: next }; if (alone) for (const n of allNeeds(id)) if (!skill[n]?.mastered && !skill[n]?.tries) skill[n] = { ...skillOf(pr, n), mastered: now, step: 1, due: now + DAYS[1] * DAY }; // Solving this alone needs those ideas too. A review checks them later.
  const t = pr.tally ?? { all: 0, alone: 0 }; return { ...pr, skill, slips: addSlips(pr, o.slips), tally: { all: t.all + 1, alone: t.alone + (alone ? 1 : 0) } };
}
export function allNeeds(id: string): string[] { const out: string[] = [], go = (x: string) => { for (const n of courseOf(x)?.needs ?? []) if (!out.includes(n)) { go(n); out.push(n); } }; go(id); return out; }
/** Lessons that should come first and are not known yet, in order. */
export const missing = (pr: Progress, id: string) => allNeeds(id).filter(n => !known(pr, n));
export const dueSkills = (pr: Progress, now: number) => Object.entries(pr.skill ?? {}).filter(([k, s]) => s.due !== undefined && s.due <= now && courseOf(k)).sort((a, b) => Number(!!a[1].mastered) - Number(!!b[1].mastered) || a[1].due! - b[1].due!).map(([k]) => k);
export const weakSkills = (pr: Progress) => Object.entries(pr.skill ?? {}).filter(([k, s]) => courseOf(k) && s.tries > 0 && !s.mastered).map(([k]) => k);
/** The mistake that keeps coming back, once it has happened three times and clearly leads. */
export function habit(pr: Progress): { k: Slip; n: number; name: string; lesson: string } | null { const L = Object.entries(pr.slips ?? {}).filter(([k]) => k in SLIP).sort((a, b) => b[1] - a[1]); if (!L.length || L[0][1] < 3) return null; const k = L[0][0] as Slip; return { k, n: L[0][1], ...SLIP[k] }; }
export type Next = { why: 'review' | 'weak' | 'next'; id: string } | null;
/** What to do next: first what is due, then what did not work yet, then the next new idea on the chosen path. Known ideas are skipped. */
export function nextUp(pr: Progress, now: number, track?: Track): Next {
  const d = dueSkills(pr, now); if (d.length) return { why: 'review', id: d[0] }; const w = weakSkills(pr); if (w.length) return { why: 'weak', id: w[0] };
  const T = track ?? TRACKS.find(t => t.id === pr.path) ?? TRACKS[0], id = [...T.steps, ...(track ? [] : COURSES.map(c => c.id))].find(x => !known(pr, x)); if (!id) return null; return { why: 'next', id: missing(pr, id)[0] ?? id };
}
export const trackDone = (pr: Progress, t: Track) => t.steps.filter(x => known(pr, x)).length;
export const steps = (t: Track) => [...new Set(t.steps.flatMap(x => [...allNeeds(x), x]))];
