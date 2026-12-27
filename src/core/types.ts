import type { Dim } from './units';
export type V3 = [number, number, number];
export type Quat = [number, number, number, number];
export type Num = number | string;
export type N3 = [Num, Num, Num];

// ---------- geometry (scene unit: millimetre, declared in every file) ----------
export interface SketchPt { id: string; x: number; y: number; fixed?: boolean }
export type SketchEnt =
  | { id: string; t: 'line'; a: string; b: string; con?: boolean }
  | { id: string; t: 'circle'; c: string; r: number; con?: boolean }
  | { id: string; t: 'arc'; c: string; a: string; b: string; con?: boolean };
export interface SketchCon { id: string; t: 'horizontal' | 'vertical' | 'distance' | 'radius' | 'equal' | 'parallel' | 'perpendicular' | 'coincident' | 'dx' | 'dy' | 'angle'; e: string[]; v?: Num }
export interface Sketch { plane: 'xy' | 'xz' | 'yz'; pts: SketchPt[]; ents: SketchEnt[]; cons: SketchCon[] }
export interface Feature {
  id?: string; name?: string; op?: 'add' | 'cut' | 'and'; off?: boolean;
  t: 'box' | 'cyl' | 'sph' | 'tube' | 'tor' | 'ext' | 'rev' | 'gear' | 'bevel' | 'rack' | 'pulley' | 'spring' | 'thread' | 'shell' | 'mesh' | 'sketch';
  at?: N3; rot?: N3; ax?: 'x' | 'y' | 'z'; s?: N3; d?: Num; d2?: Num; h?: Num; r?: Num; e?: Num; ch?: boolean; w?: Num;
  p?: [Num, Num][]; deg?: Num; z?: Num; m?: Num; n?: Num; wall?: Num; open?: '+z' | '-z' | 'none'; asset?: string; sk?: Sketch; rev?: boolean; if?: Num;
  rep?: { n: Num; d?: N3; ring?: Num; n2?: Num; d2?: N3 };
}
export interface Body { mat: string; name?: string; f: Feature[]; vis?: { spin?: string; ax?: 'x' | 'y' | 'z'; glow?: string; slide?: { ax: 'x' | 'y' | 'z'; by: string }; screen?: boolean; turn?: string; wave?: string } }

// ---------- parts ----------
export interface ParamDef { k: string; label: string; dim: Dim; unit?: string; v: number; min?: number; max?: number; opts?: [number, string][]; step?: number; note?: string }
export type PortKind = 'elec' | 'data' | 'shaft' | 'gear' | 'belt' | 'thermal' | 'fluid' | 'optical' | 'rf' | 'net' | 'air' | 'mount';
export interface PortDef {
  id: string; name?: string; kind: PortKind; at?: N3; dir?: V3;
  role?: 'pos' | 'gnd' | 'sig' | 'pas'; io?: 'in' | 'out' | 'bi'; dim?: Dim; proto?: string; req?: boolean;
  /** Mechanical connector: family + gender + key. Ports without one accept bare wire. */
  /** Connector family, plug or socket, and key. With keyOf, the key is the first word of that setting's chosen option. */
  conn?: { fam: string; g?: 'm' | 'f'; key?: string; keyOf?: string }; vmin?: Num; vmax?: Num; imax?: number;
  z?: Num; m?: Num; d?: Num; bore?: Num; dia?: Num; rail?: string;
}
export type El =
  | { k: 'R'; id: string; a: string; b: string; R: Num }
  | { k: 'V'; id: string; a: string; b: string; V: Num; R?: Num; I?: Num }
  | { k: 'I'; id: string; a: string; b: string; I: Num }
  | { k: 'C'; id: string; a: string; b: string; C: Num; v0?: Num }
  | { k: 'L'; id: string; a: string; b: string; L: Num; R?: Num }
  | { k: 'D'; id: string; a: string; b: string; vf?: Num; r?: Num; Is?: Num; n?: Num; vbr?: Num; mode?: 'drop' | 'exp' }
  | { k: 'S'; id: string; a: string; b: string; on: Num; R?: Num }
  | { k: 'Q'; id: string; a: string; b: string; g: string; vth: Num; R: Num }
  | { k: 'P'; id: string; a: string; b: string; P: Num; vmin?: Num }
  | { k: 'REG'; id: string; a: string; b: string; g: string; V: Num; drop: Num; I: Num; Iq?: Num; eff?: Num; on?: Num }
  | { k: 'M'; id: string; a: string; b: string; R: Num; K: Num; Kt?: Num; shaft: string; I?: Num };
export type BOp =
  | 'const' | 'in' | 'out' | 'add' | 'sub' | 'mul' | 'div' | 'neg' | 'abs' | 'min' | 'max' | 'gt' | 'ge' | 'lt' | 'le' | 'eq' | 'and' | 'or' | 'not' | 'xor' | 'sel' | 'clamp'
  | 'map' | 'hyst' | 'delay' | 'pulse' | 'timer' | 'latch' | 'dff' | 'counter' | 'sm' | 'pwm' | 'integ' | 'convert' | 'sample' | 'lpf';
export interface BNode { id: string; op: BOp; in: (string | null)[]; p?: Record<string, number>; port?: string; dim?: Dim; dim2?: Dim; pts?: number[]; sm?: { states: string[]; init: number; tr: [from: number, input: number, to: number][] }; label?: string; x?: number; y?: number }
export interface BGraph { nodes: BNode[]; ts?: number }
export interface SimSpec {
  el?: El[]; pwr?: { p: string; n: string; min: Num }; out?: Record<string, Num>;
  st?: Record<string, { i: Num; d?: Num; n?: Num; min?: Num; max?: Num }>;
  graph?: BGraph; shaft?: Record<string, { J?: Num; b?: Num; T?: Num; w?: Num; lim?: [Num, Num] }>;
  /** Gear ratios inside one part (gearbox): out turns k times in, with efficiency. */
  train?: { a: string; b: string; k: Num; eff: Num }[];
  th?: { C: Num; P: Num; Ra?: Num; /** Resistance through the part itself, from one face to the other. */ R?: Num }; fl?: { k: 'tank' | 'pump' | 'valve' | 'pipe' | 'sink' | 'source'; q?: Num; open?: Num; cap?: Num; v0?: Num; head?: Num; bore?: Num; qin?: Num; qout?: Num };
  net?: { role: 'host' | 'router' | 'sink'; to?: string; rate?: Num; delay?: Num };
  read?: Record<string, { e: Num; dim: Dim; label: string; unit?: string }>; warn?: { if: string; msg: string; level?: 'warn' | 'error' }[];
  scope?: Record<string, { peak: Num; f: Num; clip?: Num }>;
}
export interface Widget { t: 'text' | 'bar' | 'scene' | 'dot' | 'digits' | 'graph' | 'arrow' | 'fill'; x: number; y: number; w?: number; h?: number; e?: string; dim?: Dim; label?: string; color?: string; on?: string; size?: number; mid?: boolean; tap?: [k: string, v: number] }
export type EvKind = 'documented' | 'measured' | 'calculated' | 'estimated' | 'teaching' | 'visual';
export interface Evidence { f: 'geometry' | 'connections' | 'order' | 'behavior' | 'identity' | 'mass'; k: EvKind; note: string; src?: string }
export type Tool = 'hand' | 'tri' | 'cross' | 'penta' | 'standoff' | 'hex' | 'phillips' | 'spudger' | 'heat' | 'tweezers' | 'solder' | 'wrench';
export interface FaultDef { id: string; label: string; set?: Record<string, number>; mul?: Record<string, number>; open?: string[]; data?: string[]; block?: string; hint?: string }
export interface Frame { id: string; at: N3; dir: V3; x?: V3; kind: 'hole' | 'face' | 'axis' | 'point'; d?: Num }
export interface PartDef {
  id: string; rev: number; name: string; cat: string; fam: string; syn?: string[]; what: string; how?: string;
  cap: 'functional' | 'mechanical' | 'visual'; geo: Body[]; params?: ParamDef[]; mass?: { kg: Num; note?: string }; rho?: number;
  ports?: PortDef[]; frames?: Frame[]; ratings?: Record<string, string>; sim?: SimSpec; screen?: { w: number; h: number; bg?: string; widgets: Widget[] };
  rem?: { dir?: V3; tool?: Tool; kind?: 'screw' | 'part' | 'cover'; single?: boolean; dist?: number };
  faults?: FaultDef[]; sym?: string;
  /** Parts with the same link name share their sizes. A box and its lid stay matched when one of them changes. */
  link?: string; ev: Evidence[]; lic?: string; author?: string; notes?: string; cost?: { v: number; cur: string; date: string };
  asm?: { instances: Record<string, Instance>; connections: Record<string, Conn>; joints: Record<string, Joint>; plugs: Record<string, Plug>; expose: Record<string, [string, string]> };
}

// ---------- project ----------
export interface Instance {
  id: string; def: string; name: string; pos: V3; rot: Quat; p?: Record<string, Num>; place: 'installed' | 'tray'; lift?: V3; group?: string; lock?: boolean;
  dir?: V3; explode?: V3; used?: boolean; replaces?: string; retired?: boolean; graph?: BGraph; note?: string; sub?: string; mir?: boolean; matOv?: string; calib?: 'needed' | 'recommended' | 'done'; cost?: { v: number; cur: string; date: string }; tray?: number; order?: number; sch?: [x: number, y: number]; blk?: [x: number, y: number];
}
export type End = [inst: string, port: string];
export interface Conn { id: string; kind: PortKind; a: End; b: End; on: boolean; plug?: string; route?: V3[]; slack?: number; len?: number; color?: string; name?: string; style?: 'wire' | 'flex' | 'hose' | 'none'; p?: Record<string, number> }
export interface Plug { id: string; name: string; a: string; b: string; on: boolean; slack: number; tool?: Tool; why?: string; at?: V3; fam?: string }
export type JointType = 'screw' | 'clip' | 'adhesive' | 'press' | 'solder' | 'seat' | 'hook';
export interface Joint { id: string; type: JointType; part: string; base: string; by?: string; on: boolean; tool?: Tool; spent?: boolean; renew?: boolean; why?: string; name?: string }
export type Ref = { inst?: string; plug?: string; joint?: string };
export interface Service { id: string; first: Ref; then: Ref; type: 'covers' | 'order'; why: string; src?: string }
export type MateType = 'fixed' | 'coincident' | 'concentric' | 'distance' | 'angle' | 'hinge' | 'slider' | 'shaft';
export interface Mate { id: string; type: MateType; a: End; b: End; v?: number; lim?: [number, number]; flip?: boolean; links?: [inst: string, param: string, k: number, off: number][] }
export interface Fault { id: string; on: { inst?: string; conn?: string; plug?: string }; fault: string; hidden?: boolean }
export interface View { id: string; name: string; pos: V3; target: V3; up?: V3; ortho?: boolean; mode?: string }
export interface Cmd { c: string; [k: string]: unknown }
export interface Read { inst: string; r: string }
/** A scenario line: from time t the value holds until the next point. k is an environment name or "instance.param". */
export interface Sched { k: string; pts: [t: number, v: number][]; loop?: number }
export interface Experiment {
  id: string; name: string; ask: string; pre?: Cmd[]; set: Cmd[]; read: Read; t: number; expect: 'up' | 'down' | 'same' | 'lost' | 'back' | 'sign'; opts: string[]; ans: number; why: string; restore?: Cmd[]; mech?: 'interference' | 'fit' | 'blocked'; of?: string;
}
export interface TestCase { id: string; name: string; read: Read; t: number; op: '>' | '<' | '~' | 'known' | 'unknown'; v?: number; tol?: number }
export interface Goal { id: string; metric: string; op: '<=' | '>='; v: number; dim: Dim; unit?: string }
export interface Project {
  format: 'workbench-project'; version: number; id: string; name: string; rev: number; lengthUnit: 'mm'; desc?: string; scope?: string; kind?: 'preset' | 'project';
  defs: Record<string, PartDef>; instances: Record<string, Instance>; connections: Record<string, Conn>; plugs: Record<string, Plug>; joints: Record<string, Joint>; service: Record<string, Service>;
  mates: Record<string, Mate>; faults: Record<string, Fault>; views: View[]; experiments: Experiment[]; tests: TestCase[]; goals: Goal[]; notes: string; groups?: Record<string, string>;
  env: { amb: number; light: number; signal: number; supply: number }; sim: { dt: number; speed: number; dur?: number; sched?: Sched[] }; settings: { sweep: boolean; guided: boolean; units: 'mm' | 'in'; grid: number; policy?: 'single-use-screws' };
  assets: Record<string, MeshAsset>; prov: { author: string; origin: string; created: string; lic: string; source?: string }; seq?: string[];
  /** Net labels keyed by one terminal of the net, and an optional circuit board layout. */
  netNames?: Record<string, string>; pcb?: Pcb;
}
/** Board editor data, in millimetres from the board centre. Copper runs on layer 0 (top) or 1 (bottom). */
export interface Pcb { w: number; h: number; fp: Record<string, [x: number, y: number, deg: number]>; tr: { id: string; pts: [number, number][]; w: number; layer: 0 | 1 }[]; via: [x: number, y: number][]; holes: [x: number, y: number, d: number][] }
export interface MeshAsset { id: string; name: string; tris: number; pos: string; idx: string; closed: boolean; vol?: number; note?: string }
export const VERSION = 3;
