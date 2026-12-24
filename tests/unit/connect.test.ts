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
