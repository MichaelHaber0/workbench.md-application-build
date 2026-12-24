// node tests/gates/run.mjs [--target linux|win] [--only G01,G03]
import * as A from './ui1.mjs'; import * as B from './ui2.mjs'; import { gate } from './kit.mjs'; const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const ALL = { ...A, ...B }, only = arg('--only')?.split(','), target = arg('--target') ?? 'linux'; let bad = 0; for (const k of Object.keys(ALL).filter(x => /^G\d\d$/.test(x)).sort()) if (!only || only.includes(k)) { const r = await gate(k, target).run(ALL[k]); if (!r.pass) bad++; } process.exit(bad ? 1 : 0);
