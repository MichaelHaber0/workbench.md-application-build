import type { PartDef } from '../core/types';
/** Extra help next to settings that change shape. */
export const LIBopts = (d: PartDef) => ((d.params ?? []).some(q => q.dim === 'length') ? <p className="sub">Sizes rebuild the part. If a size cannot be built, the last good shape stays.</p> : null);
