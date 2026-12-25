'use strict';
/** Project files on disk. Plain Node, no Electron, so the tests can break it on purpose. */
const fs = require('node:fs'), fsp = require('node:fs/promises'), path = require('node:path'), crypto = require('node:crypto');
const ID = /^[A-Za-z0-9_-]{1,64}$/, EXT = '.workbench.json', MAX = 96 * 1024 * 1024, KEEP = 5, GAP = 60e3;
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i;
const tagOf = t => crypto.createHash('sha256').update(t).digest('hex').slice(0, 24);
const text = (v, max = MAX) => { if (typeof v !== 'string') throw new Error('Expected text.'); if (Buffer.byteLength(v) > max) throw new Error('That is too large to save here.'); return v; };
const id = v => { if (typeof v !== 'string' || !ID.test(v) || RESERVED.test(v)) throw new Error('That is not a valid project id.'); return v; };
const wait = ms => new Promise(r => setTimeout(r, ms));

/** Write next to the target, flush to disk, then swap. A cut-off write leaves the old file untouched. */
async function atomic(file, data, io = fsp) {
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`; await fsp.mkdir(path.dirname(file), { recursive: true });
  try {
    const h = await io.open(tmp, 'w'); try { await h.writeFile(data); await h.sync(); } finally { await h.close(); }
    // Virus scanners on Windows can hold a file for a moment.
    for (let k = 0; ; k++) { try { await io.rename(tmp, file); return; } catch (e) { if (k > 7 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e; await wait(30 * 2 ** k); } }
  } catch (e) { await fsp.rm(tmp, { force: true }).catch(() => {}); throw e; }
}
const read = async f => { try { const s = await fsp.stat(f); if (s.size > MAX) return null; return { text: await fsp.readFile(f, 'utf8'), at: s.mtimeMs, size: s.size }; } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
const whole = t => { try { const j = JSON.parse(t); return j && typeof j === 'object' && j.version !== undefined && j.instances ? j : null; } catch { return null; } };

function store(root, io) {
  const dir = path.join(root, 'projects'), file = i => path.join(dir, id(i) + EXT), bak = (i, n) => path.join(dir, 'backups', `${id(i)}.${n}${EXT}`), lock = new Map();
  const turn = (i, f) => { const p = (lock.get(i) ?? Promise.resolve()).then(f, f); lock.set(i, p.catch(() => {})); return p; };
  const backs = async i => { const o = []; for (let n = 0; n < KEEP; n++) { try { o.push({ n, at: (await fsp.stat(bak(i, n))).mtimeMs }); } catch { /* none */ } } return o; };
  return {
    dir,
    async list() {
      const names = await fsp.readdir(dir).catch(() => []), out = []; for (const f of names) { if (!f.endsWith(EXT)) continue; const i = f.slice(0, -EXT.length); if (!ID.test(i)) continue; const r = await read(path.join(dir, f)).catch(() => null); if (!r) continue; const j = whole(r.text); out.push({ id: i, name: j ? String(j.name ?? 'Untitled').slice(0, 200) : 'Damaged project', at: r.at, size: r.size, source: typeof j?.prov?.source === 'string' ? j.prov.source : undefined, kind: j?.kind === 'preset' ? 'preset' : 'project' }); }
      return out.sort((a, b) => b.at - a.at);
    },
    load: i => turn(id(i), async () => {
      const r = await read(file(i)); if (r && whole(r.text)) return { text: r.text, tag: tagOf(r.text) };
      for (const b of await backs(i)) { const q = await read(bak(i, b.n)); if (q && whole(q.text)) return { text: q.text, tag: r ? tagOf(r.text) : '', recovered: `The saved file was ${r ? 'damaged' : 'missing'}. This is the backup from ${new Date(b.at).toLocaleString('en')}.` }; }
      return r ? { text: r.text, tag: tagOf(r.text) } : null;
    }),
    save: (i, t, tag) => turn(id(i), async () => {
      text(t); if (!whole(t)) throw new Error('That is not a project file.'); if (tag !== null && typeof tag !== 'string') throw new Error('Bad save tag.'); const f = file(i), r = await read(f); if (r && tag !== null && tagOf(r.text) !== tag) return { conflict: true };
      if (r && whole(r.text)) { const b = await backs(i); if (!b.length || r.at - b[0].at > GAP) { await fsp.mkdir(path.dirname(bak(i, 0)), { recursive: true }); for (let n = KEEP - 2; n >= 0; n--) await fsp.rename(bak(i, n), bak(i, n + 1)).catch(() => {}); await atomic(bak(i, 0), r.text, io); await fsp.utimes(bak(i, 0), new Date(r.at), new Date(r.at)).catch(() => {}); } }
      await atomic(f, t, io); return { tag: tagOf(t) };
    }),
    remove: i => turn(id(i), async () => { await fsp.rm(file(i), { force: true }); for (let n = 0; n < KEEP; n++) await fsp.rm(bak(i, n), { force: true }); }),
    backups: i => backs(id(i)), backup: async (i, n) => { if (!Number.isInteger(n) || n < 0 || n >= KEEP) throw new Error('No such backup.'); return (await read(bak(i, n)))?.text ?? null; },
    get: async k => (await read(path.join(root, `${id(k)}.pref.json`)))?.text ?? null, put: (k, t) => turn('~' + id(k), () => atomic(path.join(root, `${id(k)}.pref.json`), text(t, 24 * 1024 * 1024), io)),
    /** Clear half-written leftovers from an earlier crash. The real files were never touched. */
    async tidy() { for (const d of [root, dir, path.join(dir, 'backups')]) for (const f of await fsp.readdir(d).catch(() => [])) if (/\.\d+\.[0-9a-f]{8}\.tmp$/.test(f)) { const p = path.join(d, f), s = await fsp.stat(p).catch(() => null); if (s && Date.now() - s.mtimeMs > 60e3) await fsp.rm(p, { force: true }); } },
  };
}
/** A safe file name for a save dialog: no folders, no reserved names, no control characters. */
const safeName = (n, ext) => { let s = path.win32.basename(path.posix.basename(String(n))).replace(/[\u0000-\u001f<>:"/\\|?*]/g, ' ').replace(/[. ]+$/, '').trim().slice(0, 120); if (!s || RESERVED.test(s)) s = 'Workbench'; return ext && !s.toLowerCase().endsWith('.' + ext) ? `${s}.${ext}` : s; };
/** Turn a page address into a file under the app folder, or null. */
function inside(root, urlPath) { let p; try { p = decodeURIComponent(urlPath); } catch { return null; } if (p.includes('\0') || p.includes('\\') || p.split('/').includes('..')) return null; const f = path.resolve(root, '.' + (p === '/' || p === '' ? '/index.html' : p.startsWith('/') ? p : '/' + p)); return f === root || f.startsWith(root + path.sep) ? f : null; }
module.exports = { store, atomic, safeName, inside, tagOf, MAX, RESERVED, exists: fs.existsSync };
