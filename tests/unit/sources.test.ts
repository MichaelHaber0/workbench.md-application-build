import { expect, it } from 'vitest';
import { PRESETS } from '../../src/content/presets'; import { SOURCES } from '../../src/content/sources'; import { LIB } from '../../src/content/dsl';
it('every cited source exists, has a date, a link and a use note', () => {
  const ids = new Set(SOURCES.map(s => s.id)); expect(ids.size).toBe(SOURCES.length); const miss = new Set<string>();
  for (const d of LIB.values()) for (const e of d.ev) if (e.src && !ids.has(e.src)) miss.add(`${d.id}: ${e.src}`);
  for (const x of PRESETS) for (const s of Object.values(x.make().service)) if (s.src && !ids.has(s.src)) miss.add(`${x.id}: ${s.src}`);
  expect([...miss]).toEqual([]); for (const s of SOURCES) { expect(s.accessed).toMatch(/^\d{4}-\d\d-\d\d$/); expect(s.note.length).toBeGreaterThan(30); expect(s.status === 'local' || s.url.startsWith('https://')).toBe(true); }
});
it('a claim marked documented names a source that was opened', () => { const bad: string[] = []; for (const d of LIB.values()) for (const e of d.ev) if (e.k === 'documented' && SOURCES.find(s => s.id === e.src)?.status !== 'opened') bad.push(`${d.id}: ${e.note}`); expect(bad).toEqual([]); });
