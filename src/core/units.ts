/** Explicit dimensional types. Every engineering quantity is stored in the SI base unit listed first. */
type U = Record<string, [factor: number, offset?: number]>;
export interface DimDef { v: [L: number, M: number, T: number, I: number, K: number]; u: U; pref?: string }
const d = (v: DimDef['v'], u: U, pref?: string): DimDef => ({ v, u, pref });
export const DIMS = {
  none: d([0, 0, 0, 0, 0], { '': [1] }),
  ratio: d([0, 0, 0, 0, 0], { '': [1], '%': [0.01] }),
  bool: d([0, 0, 0, 0, 0], { '': [1] }),
  count: d([0, 0, 0, 0, 0], { '': [1] }),
  length: d([1, 0, 0, 0, 0], { m: [1], mm: [1e-3], cm: [1e-2], um: [1e-6], in: [0.0254], ft: [0.3048] }, 'mm'),
  area: d([2, 0, 0, 0, 0], { 'm²': [1], 'cm²': [1e-4], 'mm²': [1e-6] }, 'mm²'),
  volume: d([3, 0, 0, 0, 0], { 'm³': [1], L: [1e-3], mL: [1e-6], 'cm³': [1e-6], 'mm³': [1e-9] }, 'cm³'),
  mass: d([0, 1, 0, 0, 0], { kg: [1], g: [1e-3], mg: [1e-6], oz: [0.028349523125], lb: [0.45359237] }, 'g'),
  density: d([-3, 1, 0, 0, 0], { 'kg/m³': [1], 'g/cm³': [1000] }, 'g/cm³'),
  time: d([0, 0, 1, 0, 0], { s: [1], ms: [1e-3], us: [1e-6], min: [60], h: [3600], day: [86400] }, 's'),
  frequency: d([0, 0, -1, 0, 0], { Hz: [1], kHz: [1e3], MHz: [1e6] }, 'Hz'),
  angle: d([0, 0, 0, 0, 0], { rad: [1], deg: [Math.PI / 180], rev: [2 * Math.PI] }, 'deg'),
  angularSpeed: d([0, 0, -1, 0, 0], { 'rad/s': [1], rpm: [Math.PI / 30], 'deg/s': [Math.PI / 180] }, 'rpm'),
  speed: d([1, 0, -1, 0, 0], { 'm/s': [1], 'mm/s': [1e-3], 'km/h': [1 / 3.6] }, 'm/s'),
  force: d([1, 1, -2, 0, 0], { N: [1], mN: [1e-3], kgf: [9.80665] }, 'N'),
  torque: d([2, 1, -2, 0, 0], { 'N·m': [1], 'mN·m': [1e-3], 'N·cm': [1e-2], 'kgf·cm': [0.0980665] }, 'N·m'),
  inertia: d([2, 1, 0, 0, 0], { 'kg·m²': [1], 'g·cm²': [1e-7] }, 'g·cm²'),
  damping: d([2, 1, -1, 0, 0], { 'N·m·s': [1], 'uN·m·s': [1e-6] }, 'uN·m·s'),
  pressure: d([-1, 1, -2, 0, 0], { Pa: [1], kPa: [1e3], bar: [1e5], hPa: [100] }, 'kPa'),
  flow: d([3, 0, -1, 0, 0], { 'm³/s': [1], 'L/s': [1e-3], 'L/min': [1e-3 / 60], 'mL/s': [1e-6] }, 'L/s'),
  voltage: d([2, 1, -3, -1, 0], { V: [1], mV: [1e-3], kV: [1e3] }, 'V'),
  current: d([0, 0, 0, 1, 0], { A: [1], mA: [1e-3], uA: [1e-6], nA: [1e-9] }, 'mA'),
  resistance: d([2, 1, -3, -2, 0], { 'Ω': [1], ohm: [1], 'mΩ': [1e-3], 'kΩ': [1e3], kohm: [1e3], 'MΩ': [1e6] }, 'Ω'),
  capacitance: d([-2, -1, 4, 2, 0], { F: [1], mF: [1e-3], uF: [1e-6], 'µF': [1e-6], nF: [1e-9], pF: [1e-12] }, 'uF'),
  inductance: d([2, 1, -2, -2, 0], { H: [1], mH: [1e-3], uH: [1e-6] }, 'mH'),
  charge: d([0, 0, 1, 1, 0], { C: [1], Ah: [3600], mAh: [3.6] }, 'mAh'),
  power: d([2, 1, -3, 0, 0], { W: [1], mW: [1e-3], uW: [1e-6], kW: [1e3] }, 'W'),
  energy: d([2, 1, -2, 0, 0], { J: [1], Wh: [3600], mWh: [3.6], kWh: [3.6e6], kJ: [1e3] }, 'Wh'),
  motorConst: d([2, 1, -2, -1, 0], { 'V·s/rad': [1], 'N·m/A': [1] }, 'V·s/rad'),
  temperature: d([0, 0, 0, 0, 1], { K: [1], '°C': [1, 273.15], degC: [1, 273.15], '°F': [5 / 9, 459.67 * 5 / 9] }, '°C'),
  tempDiff: d([0, 0, 0, 0, 1], { K: [1], 'Δ°C': [1], 'Δ°F': [5 / 9] }, 'K'),
  heatRes: d([-2, -1, 3, 0, 1], { 'K/W': [1] }, 'K/W'),
  heatCap: d([2, 1, -2, 0, -1], { 'J/K': [1] }, 'J/K'),
  illuminance: d([-2, 0, 0, 0, 0], { lx: [1], klx: [1e3] }, 'lx'),
  luminous: d([0, 0, 0, 0, 0], { lm: [1] }, 'lm'),
  image: d([0, 0, 0, 0, 0], { '': [1] }), wave: d([2, 1, -3, -1, 0], { V: [1], mV: [1e-3] }, 'V'), packet: d([0, 0, 0, 0, 0], { '': [1] }),
} satisfies Record<string, DimDef>;
export type Dim = keyof typeof DIMS;
export const dimDef = (k: Dim): DimDef => DIMS[k];
export const unitsOf = (k: Dim) => Object.keys(DIMS[k].u);
export const prefUnit = (k: Dim) => (DIMS[k] as DimDef).pref ?? Object.keys(DIMS[k].u)[0];

export function toSI(value: number, unit: string, dim: Dim): number {
  if (!Number.isFinite(value)) throw new Error('That is not a finite number.');
  const e = (DIMS[dim].u as U)[unit];
  if (!e) throw new Error(`"${unit}" is not a unit of ${dim}. Use ${unitsOf(dim).filter(Boolean).join(', ') || 'a plain number'}.`);
  return value * e[0] + (e[1] ?? 0);
}
export function fromSI(si: number, unit: string, dim: Dim): number {
  const e = (DIMS[dim].u as U)[unit];
  if (!e) throw new Error(`"${unit}" is not a unit of ${dim}.`);
  return (si - (e[1] ?? 0)) / e[0];
}
const NONNEG = new Set<Dim>(['resistance', 'capacitance', 'inductance', 'mass', 'density', 'temperature', 'heatRes', 'heatCap', 'inertia', 'volume', 'area', 'illuminance', 'damping']);
/** Parse "4.7 kΩ", "1 in", "25 °C" or a bare number in `unit`. Rejects nonfinite and physically impossible input. */
export function parseQuantity(text: string, dim: Dim, unit = prefUnit(dim)): { si: number; unit: string } {
  const m = /^\s*([-+−]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)\s*(.*?)\s*$/i.exec(text.replace(',', '.'));
  if (!m) throw new Error(`Enter a number, for example "${dim === 'none' ? '3' : '3 ' + unit}".`);
  let u = m[2] || unit;
  const names = unitsOf(dim); if (!names.includes(u)) u = u.replace(/^[µμ]/, 'u');
  if (!names.includes(u)) {
    const alias = ({ k: 'kΩ', ohms: 'Ω', R: 'Ω', M: 'MΩ', c: '°C', C: '°C', '"': 'in', inch: 'in', inches: 'in', l: 'L', '°': 'deg', F: '°F' } as Record<string, string>)[u];
    u = alias && names.includes(alias) ? alias : names.find(n => n.toLowerCase() === u.toLowerCase()) ?? u;
  }
  const si = toSI(Number(m[1].replace('−', '-')), u, dim);
  if (NONNEG.has(dim) && si < 0) throw new Error(dim === 'temperature' ? 'That is below absolute zero.' : `A ${dim} cannot be negative.`);
  return { si, unit: u };
}
export function sig(x: number, n = 4): string {
  if (!Number.isFinite(x)) return 'unavailable';
  if (x === 0 || Math.abs(x) < 1e-12) return '0';
  const s = Number(x.toPrecision(n));
  return Math.abs(s) >= 1e6 || Math.abs(s) < 1e-4 ? s.toExponential(Math.max(0, n - 2)) : String(s).replace('-', '−');
}
const AUTO: Partial<Record<Dim, string[]>> = {
  current: ['A', 'mA', 'uA', 'nA'], voltage: ['V', 'mV'], power: ['W', 'mW', 'uW'], resistance: ['MΩ', 'kΩ', 'Ω', 'mΩ'], capacitance: ['F', 'mF', 'uF', 'nF', 'pF'],
  time: ['day', 'h', 'min', 's', 'ms', 'us'], torque: ['N·m', 'mN·m'], length: ['m', 'mm', 'um'], mass: ['kg', 'g', 'mg'], energy: ['Wh', 'mWh', 'J'], frequency: ['MHz', 'kHz', 'Hz'], volume: ['L', 'mL'], inductance: ['H', 'mH', 'uH'],
};
/** True when a figure in this unit would need a power of ten although a better unit exists. */
const odd = (si: number, u: string, dim: Dim) => { const x = Math.abs(fromSI(si, u, dim)); return !!AUTO[dim]?.includes(u) && x > 0 && (x >= 1e6 || x < 1e-3); };
/** The unit a figure reads best in: the usual one, unless that would need a power of ten. */
export const bestUnit = (si: number, dim: Dim, u = prefUnit(dim)): string => { if (!Number.isFinite(si) || !odd(si, u, dim)) return u; const a = Math.abs(si), L = AUTO[dim]!; return L.find(x => a >= (DIMS[dim].u as U)[x][0] * 0.9999999) ?? L[L.length - 1]; };
/** How a slider maps its 200 steps to a setting. Where the usual value is tiny beside the highest one, every step changes the value by the same ratio, so that both ends can be set. */
export function slide(q: { dim: Dim; unit?: string; v: number; min: number; max: number }): { log: boolean; pos: (v: number) => number; val: (t: number) => number } {
  const { min, max, v: d } = q, log = min >= 0 && d > 0 && (d < 0.05 * max || (min > 0 && max / min >= 1000)); if (!log) { const w = max - min; return { log, pos: v => Math.round(((v - min) / w) * 200), val: t => min + (w * t) / 200 }; }
  const lo = min > 0 ? min : 10 ** Math.floor(Math.log10(d / 1000)), k = Math.log(max / lo); return { log, pos: v => (v < lo ? 0 : Math.max(min > 0 ? 0 : 1, Math.min(200, Math.round((Math.log(v / lo) / k) * 200)))), val: t => { if (t <= 0) return min; if (t >= 200) return max; const u = bestUnit(lo * Math.exp((k * t) / 200), q.dim, q.unit), r = toSI(Number(fromSI(lo * Math.exp((k * t) / 200), u, q.dim).toPrecision(3)), u, q.dim); return Math.min(max, Math.max(min, r)); } };
}
/** Human display. Unknown values say so instead of showing a made-up zero. */
export function fmt(si: number | null | undefined, dim: Dim, unit?: string, digits = 4): string {
  if (si === null || si === undefined || !Number.isFinite(si)) return 'unavailable';
  if (dim === 'bool') return si ? 'on' : 'off';
  let u = unit; if (u && odd(si, u, dim)) u = undefined;
  if (!u) {
    const list = AUTO[dim];
    if (list) { const a = Math.abs(si); u = list.find(x => a >= (DIMS[dim].u as U)[x][0] * 0.9999999) ?? (a === 0 ? prefUnit(dim) : list[list.length - 1]); if (dim === 'time' && a === 0) u = 's'; } else u = prefUnit(dim);
  }
  return `${sig(fromSI(si, u, dim), digits)}${u ? (u === '%' ? '' : ' ') + u.replace(/^u/, 'µ') : ''}`;
}
export const sameDim = (a: Dim, b: Dim) => DIMS[a].v.every((x, i) => x === DIMS[b].v[i]);
export const dimName = (v: number[]) => (Object.keys(DIMS) as Dim[]).find(k => DIMS[k].v.every((x, i) => x === v[i])) ?? `[${v.join(',')}]`;
