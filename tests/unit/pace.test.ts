import { describe, expect, it } from 'vitest';
import { LEVELS, Pace } from '../../src/ui/pace';
/** A made-up graphics card: some time for every picture, and some for every dot of it. The first pictures are slow, because the driver is still preparing. */
const card = (fixed: number, dots: number, prepare = 4) => { let n = 0; return (res: number) => fixed + dots * res * res + (n++ < prepare ? 700 : 0); };
/** Runs the drawing loop for a while. `what` is asked at every refresh of the screen and says what happens at that moment. */
const run = (cost: (res: number) => number, sec: number, what: (p: Pace, now: number, k: number) => boolean, p = new Pace(), from = 0) => {
  const R: { t: number; res: number; ms: number; move: boolean }[] = []; let need = true, cur = 1;
  for (let now = from, k = 0; now < from + sec * 1000; k++) {
    if (what(p, now, k)) need = true;
    if (need || (cur < 1 && !p.moving(now))) { const res = p.res(now), move = p.moving(now), ms = cost(res); need = false; cur = res; R.push({ t: now, res, ms, move }); const end = Math.ceil((now + ms) / 16.667) * 16.667; p.took(end - now, res, move, end); now = end; } else now += 16.667;
  }
  return { R, p, flips: R.filter((x, i) => i && x.res !== R[i - 1].res).length };
};
const CARDS = [['a modern card', 3, 4], ['a small old card', 9, 55], ['a very old card', 14, 160], ['no card at all', 60, 900]] as const;
describe('sharpness of the 3D view', () => {
  it.each(CARDS.slice(0, 3))('%s: highlights, selections and one reading a second never blur the picture', (_n, a, b) => {
    const r = run(card(a, b), 20, (p, now, k) => { if (k % 12 === 0) { p.change(now); return true; } if (k % 60 === 1) { p.tick(now); return true; } return false; }); expect(r.R.length).toBeGreaterThan(40); expect(r.flips).toBe(0); expect(r.R.every(x => x.res === 1)).toBe(true);
  });
  it.each(CARDS)('%s: turning the view finds one sharpness and keeps it', (_n, a, b) => {
    const r = run(card(a, b), 30, (p, now) => { p.move(now); return true; }), late = r.R.filter(x => x.t > 12000); expect(new Set(late.map(x => x.res)).size).toBeLessThanOrEqual(2); expect(r.flips).toBeLessThanOrEqual(6);
    const ms = late.map(x => x.ms).sort((x, y) => x - y)[late.length >> 1]; if (a + b * LEVELS[4] ** 2 < 34) expect(ms).toBeLessThanOrEqual(45);
  });
  it('the slow first pictures do not leave a good card blurred', () => { const r = run(card(3, 4, 6), 30, (p, now) => { p.move(now); return true; }); expect(r.R.at(-1)!.res).toBe(1); });
  it('after a turn the picture is sharp again, once', () => { const c = card(9, 55), a = run(c, 5, (p, now) => { p.move(now); return true; }), b = run(c, 3, () => false, a.p, 5100); expect(b.R.at(-1)!.res).toBe(1); expect(b.flips).toBeLessThanOrEqual(1); });
  it('a model that moves all the time counts as movement, single steps do not', () => { const p = new Pace(); for (let t = 0; t < 5000; t += 1000) p.tick(t); expect(p.moving(4001)).toBe(false); for (let t = 6000; t < 6400; t += 33) p.tick(t); expect(p.moving(6400)).toBe(true); });
  it('says so when even the coarsest picture is too slow', () => { const go = (x: readonly [string, number, number]) => run(card(x[1], x[2]), 15, (p, now) => { p.move(now); return true; }).p.hard; expect(go(CARDS[3])).toBe(true); expect(go(CARDS[1])).toBe(false); });
});
