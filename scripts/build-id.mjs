// The build id is a fingerprint of everything that goes into the app. Change one byte and older evidence no longer counts.
import { createHash } from 'node:crypto'; import { readdirSync, readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const walk = d => readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
export function buildId() { const h = createHash('sha256'); for (const f of [...walk('src'), ...walk('electron'), 'art/icon.ico', 'index.html', 'vite.config.ts', 'package.json', 'package-lock.json', 'scripts/package.mjs', 'scripts/shipped.mjs'].sort()) h.update(f).update('\0').update(readFileSync(path.join(ROOT, f))).update('\0'); return h.digest('hex').slice(0, 12); }
