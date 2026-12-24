/** A bounded, side-effect-free expression language. No eval. Unknown (null) values propagate instead of becoming NaN. */
export type Val = number | null;
export type Env = (name: string) => Val | undefined;
export type Fn = (args: Val[], names: string[]) => Val;
type Node = (env: Env, fns: Record<string, Fn>) => Val;
const cache = new Map<string, Node>();
const fin = (x: number): Val => (Number.isFinite(x) ? x : null);
const all = (f: (...a: number[]) => number): Fn => a => (a.some(x => x === null) ? null : fin(f(...(a as number[]))));
export const table = (x: number, ...p: number[]) => {
  if (x <= p[0]) return p[1];
  for (let i = 2; i < p.length; i += 2) if (x <= p[i]) return p[i - 1] + ((x - p[i - 2]) / (p[i] - p[i - 2])) * (p[i + 1] - p[i - 1]);
  return p[p.length - 1];
};
/** RMS and mean absolute value of a sine of peak `a` hard-clipped at `c`. Closed form. */
export function clipped(a: number, c: number) {
  a = Math.abs(a); if (a <= c || a === 0) return { rms: a / Math.SQRT2, avg: (2 * a) / Math.PI };
  const q = Math.asin(c / a);
  return { rms: Math.sqrt((2 / Math.PI) * (a * a * (q / 2 - Math.sin(2 * q) / 4) + c * c * (Math.PI / 2 - q))), avg: (2 / Math.PI) * (a * (1 - Math.cos(q)) + c * (Math.PI / 2 - q)) };
}
export const FNS: Record<string, Fn> = {
  min: all(Math.min), max: all(Math.max), abs: all(Math.abs), sqrt: all(Math.sqrt), sin: all(Math.sin), cos: all(Math.cos), tan: all(Math.tan), atan2: all(Math.atan2), asin: all(Math.asin), acos: all(Math.acos),
  exp: all(Math.exp), ln: all(Math.log), floor: all(Math.floor), ceil: all(Math.ceil), round: all(Math.round), sign: all(Math.sign), pow: all(Math.pow),
  clamp: all((x, a, b) => Math.min(b, Math.max(a, x))), lerp: all((a, b, t) => a + (b - a) * t), table: all(table), mod: all((a, b) => ((a % b) + b) % b),
  bit: all((x, n) => Math.floor(x / 2 ** n) % 2), known: a => (a[0] === null ? 0 : 1), or: a => a.find(x => x !== null) ?? null,
  clipRms: all((a, c) => clipped(a, c).rms), clipAvg: all((a, c) => clipped(a, c).avg),
  /** Thin lens, real-positive convention: image distance, unknown at the focal plane. */
  lens: all((f, o) => (Math.abs(o - f) < 1e-12 * Math.max(1, Math.abs(f)) ? NaN : 1 / (1 / f - 1 / o))),
};
export class ExprError extends Error {}
export function compile(src: string): Node {
  const hit = cache.get(src); if (hit) return hit;
  if (src.length > 2000) throw new ExprError('Expression is longer than 2000 characters.');
  const tk = src.match(/\d+\.?\d*(?:e[-+]?\d+)?|\.\d+(?:e[-+]?\d+)?|#?[A-Za-z_][\w.]*|<=|>=|==|!=|&&|\|\||[-+*/%^()<>!?:,]|\S/gi) ?? [];
  let i = 0, n = 0;
  const peek = () => tk[i], eat = (t?: string) => { if (t !== undefined && tk[i] !== t) throw new ExprError(`Expected "${t}" but found "${tk[i] ?? 'the end'}" in "${src}".`); return tk[i++]; };
  const count = () => { if (++n > 400) throw new ExprError('Expression is too complex.'); };
  const bin = (next: () => Node, ops: Record<string, (a: number, b: number) => number>) => (): Node => {
    let l = next();
    while (peek() !== undefined && Object.hasOwn(ops, peek())) { const f = ops[eat()], a = l, b = next(); count(); l = (e, g) => { const x = a(e, g), y = b(e, g); return x === null || y === null ? null : fin(f(x, y)); }; }
    return l;
  };
  const prim = (): Node => {
    count(); const t = eat();
    if (t === undefined) throw new ExprError(`"${src}" ends too early.`);
    if (t === '(') { const x = tern(); eat(')'); return x; }
    if (t === '-') { const x = pow(); return (e, g) => { const v = x(e, g); return v === null ? null : -v; }; }
    if (t === '!') { const x = prim(); return (e, g) => { const v = x(e, g); return v === null ? null : v ? 0 : 1; }; }
    if (/^[\d.]/.test(t)) { const v = Number(t); return () => v; }
    if (/^#?[A-Za-z_]/.test(t)) {
      if (peek() === '(') {
        eat('('); const args: Node[] = [], names: string[] = [];
        while (peek() !== ')') { names.push(tk[i]); args.push(tern()); if (peek() === ',') eat(','); else break; } eat(')');
        return (e, g) => { const f = Object.hasOwn(g, t) ? g[t] : Object.hasOwn(FNS, t) ? FNS[t] : undefined; if (!f) throw new ExprError(`Unknown function "${t}".`); return f(args.map((a, k) => (/^#?[A-Za-z_]/.test(names[k]) && Object.hasOwn(g, t) ? tryName(a, e, g) : a(e, g))), names); };
      }
      if (t === 'pi') return () => Math.PI;
      return e => { const v = e(t); if (v === undefined) throw new ExprError(`"${t}" is not defined.`); return v; };
    }
    throw new ExprError(`Unexpected "${t}" in "${src}".`);
  };
  const tryName = (a: Node, e: Env, g: Record<string, Fn>): Val => { try { return a(e, g); } catch { return null; } };
  const pow = (): Node => { const a = prim(); if (peek() === '^') { eat(); const b = pow(); return (e, g) => { const x = a(e, g), y = b(e, g); return x === null || y === null ? null : fin(x ** y); }; } return a; };
  const mul = bin(pow, { '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b });
  const add = bin(mul, { '+': (a, b) => a + b, '-': (a, b) => a - b });
  const cmp = bin(add, { '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b), '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b) });
  // Kleene logic: 0 && unknown is 0, 1 || unknown is 1.
  const and = (): Node => { let l = cmp(); while (peek() === '&&') { eat(); const a = l, b = cmp(); l = (e, g) => { const x = a(e, g); if (x === 0) return 0; const y = b(e, g); return y === 0 ? 0 : x === null || y === null ? null : 1; }; } return l; };
  const or = (): Node => { let l = and(); while (peek() === '||') { eat(); const a = l, b = and(); l = (e, g) => { const x = a(e, g); if (x) return 1; const y = b(e, g); return y ? 1 : x === null || y === null ? null : 0; }; } return l; };
  const tern = (): Node => { const c = or(); if (peek() !== '?') return c; eat(); const a = tern(); eat(':'); const b = tern(); return (e, g) => { const x = c(e, g); return x === null ? null : x ? a(e, g) : b(e, g); }; };
  const r = tern(); if (i < tk.length) throw new ExprError(`Unexpected "${tk[i]}" in "${src}".`);
  if (cache.size > 5000) cache.clear(); cache.set(src, r); return r;
}
export function evalExpr(x: number | string, env: Env | Record<string, Val>, fns: Record<string, Fn> = {}): Val {
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  return compile(x)(typeof env === 'function' ? env : k => (Object.hasOwn(env, k) ? env[k] : undefined), fns);
}
