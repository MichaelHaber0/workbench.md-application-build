// Turns a packaged program folder into what the updater downloads: one file with the app itself (small, the same for every system) and one with Electron (large, only fetched when its version changed).
import { createHash } from 'node:crypto'; import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { gzipSync } from 'node:zlib';
const sha = b => createHash('sha256').update(b).digest('hex'), walk = (d, b = '') => readdirSync(path.join(d, b), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(d, `${b}${e.name}/`) : [b + e.name])).sort();
/** Files that change with every version. Everything else belongs to Electron. */
export const isApp = f => /^(resources\/app|licenses|docs|examples)\//.test(f) || /^[^/]+\.md$/.test(f);
export function pack(dir, files, out, level = 6) {
  const D = files.map(f => readFileSync(path.join(dir, f))), head = Buffer.from(JSON.stringify(files.map((f, i) => [f, D[i].length, sha(D[i]), ...(statSync(path.join(dir, f)).mode & 0o111 && !/\.\w{2,5}$/.test(f) ? [1] : [])]))), n = Buffer.alloc(4); n.writeUInt32LE(head.length);
  const b = gzipSync(Buffer.concat([Buffer.from('WBPACK1\n'), n, head, ...D]), { level }); writeFileSync(out, b); return { file: path.basename(out), bytes: b.length, sha256: sha(b) };
}
/** Writes the packs and update.json into `to`. `runtime` says for which system: { win32: folder }. */
export function makeUpdate(dir, to, { runtime = {}, notes = [] } = {}) {
  const a = JSON.parse(readFileSync(path.join(dir, 'resources/app/package.json'), 'utf8')), m = { format: 1, version: a.version, build: a.build, electron: a.electron, notes, app: pack(dir, walk(dir).filter(isApp), path.join(to, `workbench-${a.version}-app.wbpack`)), runtime: {} };
  for (const [k, d] of Object.entries(runtime)) m.runtime[k] = pack(d, walk(d).filter(f => !isApp(f)), path.join(to, `workbench-${a.version}-${k}.wbpack`), 4); writeFileSync(path.join(to, 'update.json'), JSON.stringify(m, null, 1)); return m;
}
