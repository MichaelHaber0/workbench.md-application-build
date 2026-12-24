import { describe, expect, it } from 'vitest';
import { compat } from '../../src/core/connect'; import { apply, newProject } from '../../src/core/doc'; import { LIB } from '../../src/content/dsl'; import '../../src/content/presets'; import type { Project } from '../../src/core/types';
const def = (id: string) => [...LIB.values()].find(d => d.id === id)!;
const put = (p: Project, c: object[]) => c.reduce<Project>((q, x) => { const r = apply(q, x as never) as unknown as { p?: Project } & Project; return r.p ?? r; }, p);
describe('what a supply gives, before it is connected', () => {
  const cells = (n: number) => { let p = newProject('t'); p = put(p, [...Array(n).keys()].map(i => ({ c: 'addPart', def: def('cell-aa'), id: `z${i}`, pos: [i * 60, 0, 0] })).concat([{ c: 'addPart', def: def('controller'), id: 'u', pos: [0, 90, 0] } as never])); for (let i = 1; i < n; i++) p = put(p, [{ c: 'connect', a: [`z${i - 1}`, 'p'], b: [`z${i}`, 'n'] }]); return p; };
  it('adds cells that are wired in series', () => {
    expect(compat(cells(1), ['z0', 'p'], ['u', 'p']).level).toBe('bad'); expect(compat(cells(2), ['z1', 'p'], ['u', 'p']).level).toBe('ok'); expect(compat(cells(3), ['z2', 'p'], ['u', 'p']).level).toBe('ok');
    const four = compat(cells(4), ['z3', 'p'], ['u', 'p']); expect(four.level).toBe('bad'); expect(four.reasons.join(' ')).toMatch(/3 more in series, supplies 6 V/); expect(compat(cells(4), ['z1', 'p'], ['u', 'p']).level).toBe('ok');
  });
});
describe('a keyed plug', () => {
  const two = (ky: number) => put(newProject('k'), [{ c: 'addPart', def: def('keyed-plug'), id: 'pl', pos: [0, 0, 0] }, { c: 'addPart', def: def('keyed-socket-b'), id: 'so', pos: [40, 0, 0] }, { c: 'setParam', id: 'pl', k: 'KY', v: ky }]);
  it('fits only the socket whose key matches its setting', () => { expect(compat(two(0), ['pl', 'p'], ['so', 'p']).reasons.join()).toMatch(/keys differ: A .*B /); expect(compat(two(1), ['pl', 'p'], ['so', 'p'])).toMatchObject({ fit: true, level: 'ok' }); expect(compat(two(2), ['pl', 'p'], ['so', 'p']).reasons.join()).toMatch(/C on/); });
  it('still names reversed polarity when the key fits', () => { expect(compat(two(1), ['pl', 'p'], ['so', 'n']).reasons.join()).toMatch(/positive|polarity/i); });
  it('cannot change its shape while it is plugged in', () => { const p = put(two(1), [{ c: 'connect', a: ['pl', 'p'], b: ['so', 'p'] }]); expect(() => apply(p, { c: 'setParam', id: 'pl', k: 'KY', v: 0 })).toThrow(/Unplug it/); });
  it('does not go in backwards, whatever the key', () => { for (const k of [0, 1]) { const p = two(k), r = compat(p, ['pl', 'p'], ['so', 'n']); expect(r.fit).toBe(false); if (k === 1) expect(r.reasons.join()).toMatch(/Polarity.*wrong way round/); } });
});
