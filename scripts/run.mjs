// Runs one TypeScript script from this repository. Usage: node scripts/run.mjs scripts/name.ts [args]
import { createServer } from 'vite'; import { resolve } from 'node:path';
const f = process.argv[2]; process.argv.splice(1, 2, resolve(f)); const s = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try { const m = await s.ssrLoadModule(resolve(f)); await m.main?.(process.argv.slice(2)); } catch (e) { console.error(e); process.exitCode = 1; } finally { await s.close(); }
