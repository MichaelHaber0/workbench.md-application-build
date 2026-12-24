import { beforeAll, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/ui/store', () => ({ app: {} }));
import { PRESETS } from '../../src/content/presets';
import { initGeom } from '../../src/core/geom';
import { guideSteps } from '../../src/ui/guide';
beforeAll(() => initGeom());
describe('assembly guide from a checked sequence', () => { it.each(PRESETS.map(p => p.id))('%s', id => { const p = PRESETS.find(q => q.id === id)!.make(), g = guideSteps(p); expect(g.length).toBeGreaterThan(2); expect(g.every(s => s.step.title && s.step.why)).toBe(true); const end = g[g.length - 1].p; expect(Object.values(end.instances).filter(i => i.place === 'tray' && !i.retired).length).toBe(Object.values(p.instances).filter(i => i.place === 'tray').length); }); });
