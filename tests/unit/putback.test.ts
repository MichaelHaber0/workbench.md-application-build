import { describe, expect, it } from 'vitest';
import { apply, removalPlan } from '../../src/core/doc'; import { checklist } from '../../src/core/assembly'; import { nextOut, nextPut } from '../../src/core/putback'; import { PRESETS } from '../../src/content/presets'; import type { Project, Ref } from '../../src/core/types';
const strip = (p: Project, refs: Ref[]) => { for (const r of refs) for (const s of removalPlan(p, r).steps) p = apply(p, { c: s.act === 'remove' ? 'remove' : s.act === 'unplug' ? 'unplug' : 'release', id: s.ref.inst ?? s.ref.plug ?? s.ref.joint!, tool: s.tool }); return p; };
const back = (p: Project) => { let n = 0, fresh = 0; for (; n < 600; n++) { const x = nextPut(p); if (!x) break; if (x.fresh) fresh++; for (const c of x.cmds) p = apply(p, c); } return { p, n, fresh }; };
describe('putting a device back together', () => {
  it.each(PRESETS.map(x => [x.name, x] as const))('%s: everything that can come out goes back in valid steps', (_n, x) => {
    const a = x.make(), before = checklist(a).filter(c => !c.ok).map(c => c.text).sort(); let t = a, out = 0; for (const i of Object.keys(a.instances)) { if (t.instances[i]?.place !== 'installed') continue; try { t = strip(t, [{ inst: i }]); out++; } catch { /* the part everything rests on */ } } expect(out).toBeGreaterThan(0);
    const r = back(t), left = Object.values(r.p.instances).filter(i => i.place === 'tray' && !i.retired).map(i => i.name); expect(left).toEqual([]); expect(checklist(r.p).filter(c => !c.ok && c.kind !== 'calibration').map(c => c.text).sort()).toEqual(before.filter(b => !/Repair Assistant/.test(b)));
  }, 120000);
  it('never reuses a single-use screw or spent adhesive', () => { const a = PRESETS[0].make(), g = Object.values(a.instances).find(i => i.name === 'Back glass')!; const r = back(strip(a, [{ inst: g.id }])); expect(r.fresh).toBeGreaterThanOrEqual(3); expect(Object.values(r.p.instances).filter(i => i.used && i.place === 'installed')).toEqual([]); });
});
describe('taking a device apart with one button', () => {
  it.each(PRESETS.map(x => [x.name, x] as const))('%s: every press takes a part out until one is left, and it all goes back', (_n, x) => {
    const a = x.make(), here = (p: Project) => Object.values(p.instances).filter(i => i.place === 'installed').length; let p = a, n = 0; const by = new Set(Object.values(a.joints).map(j => j.by)); expect(by.has(nextOut(a)!.inst)).toBe(false);
    for (let r = nextOut(p); r && n < 400; r = nextOut(p)) { const b = here(p); p = strip(p, [r]); expect(here(p)).toBeLessThan(b); n++; } expect(n).toBeGreaterThan(0); expect(here(p)).toBeLessThanOrEqual(3);
    expect(Object.values(back(p).p.instances).filter(i => i.place === 'tray' && !i.retired).map(i => i.name)).toEqual([]);
  }, 120000);
});
it('the phone opens with its back glass, not with a hunt for the camera', () => { const a = PRESETS[0].make(); expect(a.instances[nextOut(a)!.inst!].name).toBe('Back glass'); });
