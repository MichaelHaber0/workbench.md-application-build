'use strict';
/** Looks for a newer version, downloads it and unpacks it next to the others. It reads from one place only: the releases page of this project on GitHub. Plain Node, so the tests can attack it. */
const fs = require('node:fs'), fsp = require('node:fs/promises'), path = require('node:path'), crypto = require('node:crypto'), zlib = require('node:zlib'); const V = require('./versions.cjs');
const FROM = 'https://github.com/MichaelHaber0/workbench.md-application-build/releases', HOSTS = ['github.com', 'release-assets.githubusercontent.com', 'objects.githubusercontent.com'];
const MAGIC = 'WBPACK1\n', APP_MAX = 200 * 1024 * 1024, RUN_MAX = 700 * 1024 * 1024, HEAD_MAX = 4 * 1024 * 1024, wait = ms => new Promise(r => setTimeout(r, ms));
const fail = (m, why = 'bad-update') => Object.assign(new Error(m), { why }), whole = (n, max) => Number.isInteger(n) && n > 0 && n <= max;

/** Read update.json. Anything unexpected refuses the whole update. */
function manifest(text) {
  let j; try { j = JSON.parse(text); } catch { throw fail('The update notice is damaged.'); } if (!j || j.format !== 1) throw fail('The update notice is of another kind.');
  const pack = (p, max) => { if (!p || typeof p.file !== 'string' || !/^[\w.-]{1,80}\.wbpack$/.test(p.file) || !whole(p.bytes, max) || !/^[0-9a-f]{64}$/.test(p.sha256)) throw fail('The update notice is damaged.'); return { file: p.file, bytes: p.bytes, sha256: p.sha256 }; };
  if (!V.isVersion(j.version) || !V.isVersion(j.electron)) throw fail('The update notice is damaged.');
  return { version: j.version, electron: j.electron, notes: (Array.isArray(j.notes) ? j.notes : []).filter(n => typeof n === 'string').slice(0, 8).map(n => n.replace(/[\u0000-\u001f]/g, ' ').slice(0, 200)), app: pack(j.app, APP_MAX), runtime: Object.fromEntries(Object.entries(j.runtime ?? {}).filter(([k]) => ['win32', 'linux'].includes(k)).map(([k, p]) => [k, pack(p, RUN_MAX)])) };
}
/** The newest published version, or null if none was published yet. */
async function newest(net) { const r = await net.read(`${FROM}/latest/download/update.json`, 'bytes', { limit: 64 * 1024 }); if (r.status === 404) return null; if (r.status !== 200) throw fail('The update page did not answer.', 'offline'); return manifest(Buffer.from(r.data).toString('utf8')); }

/** Takes the unpacked bytes of a pack as they come and writes its files. Every path, size and fingerprint is checked. Layout: magic, 4 bytes length, list of [path, bytes, sha256, can run], then the files one after the other. */
function unpacker(dir, max) {
  let head = null, buf = Buffer.alloc(0), i = 0, fd = null, left = 0, h = null, total = 0; const seen = new Set();
  const next = () => { while (i < head.length) { const [p, n, , run] = head[i], f = path.join(dir, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fd = fs.openSync(f, 'wx', run ? 0o755 : 0o644); left = n; h = crypto.createHash('sha256'); if (n) return; shut(); } };
  const shut = () => { fs.closeSync(fd); fd = null; if (h.digest('hex') !== head[i][2]) throw fail('A file of the update arrived damaged.'); i++; };
  return {
    write(b) {
      if (!head) {
        buf = buf.length ? Buffer.concat([buf, b]) : b; const m = MAGIC.length; if (buf.length < m + 4) return; if (buf.toString('latin1', 0, m) !== MAGIC) throw fail('That is not an update.'); const n = buf.readUInt32LE(m); if (!n || n > HEAD_MAX) throw fail('The list of the update is damaged.'); if (buf.length < m + 4 + n) return;
        let L; try { L = JSON.parse(buf.toString('utf8', m + 4, m + 4 + n)); } catch { throw fail('The list of the update is damaged.'); } if (!Array.isArray(L) || !L.length || L.length > 5000) throw fail('The list of the update is damaged.');
        for (const f of L) { if (!Array.isArray(f) || !V.safePath(f[0]) || f[0] === V.DONE || !Number.isInteger(f[1]) || f[1] < 0 || !/^[0-9a-f]{64}$/.test(f[2]) || seen.has(f[0].toLowerCase())) throw fail('The list of the update is damaged.'); seen.add(f[0].toLowerCase()); total += f[1]; } if (total > max) throw fail('The update is larger than it should be.');
        head = L; b = buf.subarray(m + 4 + n); buf = Buffer.alloc(0); next();
      }
      while (b.length) { if (i >= head.length) throw fail('The update has more in it than it should.'); const c = b.subarray(0, left); fs.writeSync(fd, c); h.update(c); left -= c.length; b = b.subarray(c.length); if (!left) { shut(); next(); } }
    },
    end() { if (!head || i < head.length) throw fail('The update was cut off.', 'cut'); return head.map(f => [f[0], f[1]]); },
    drop() { if (fd !== null) try { fs.closeSync(fd); } catch { /* closed */ } fd = null; },
  };
}
/** One file from the release page: downloaded, compared with its fingerprint and unpacked at the same time. */
async function take(net, version, p, dir, max, on) {
  const out = unpacker(dir, max), gz = zlib.createGunzip(), h = crypto.createHash('sha256'); let n = 0, broke = null; const done = new Promise((ok, no) => { gz.on('data', b => { if (broke) return; try { out.write(b); } catch (e) { broke = e; no(e); } }); gz.on('end', ok); gz.on('error', () => no(fail('The update arrived damaged.'))); }); done.catch(e => { broke ??= e; });
  try {
    const r = await net.read(`${FROM}/download/v${version}/${p.file}`, 'bytes', { limit: p.bytes, onData: b => { if (broke) throw broke; n += b.length; h.update(b); gz.write(b); on(b.length); } }); if (r.status !== 200) throw fail('The update could not be downloaded.', 'offline'); if (n !== p.bytes) throw fail('The update was cut off.', 'cut'); if (h.digest('hex') !== p.sha256) throw fail('The update is not the one that was announced.');
    gz.end(); await done; return out.end();
  } finally { gz.destroy(); out.drop(); }
}
/** Download a version and put it in place. Nothing is visible to the program until everything was checked. */
async function install(net, m, { root, electron, platform = process.platform, exe, onProgress = () => {} }) {
  const jobs = [[m.app, APP_MAX]]; if (m.electron !== electron) { const r = m.runtime[platform]; if (!r) throw fail('This update has no program for this system.', 'none'); jobs.push([r, RUN_MAX]); }
  const part = path.join(root, `.part-${process.pid}-${Date.now()}`), to = path.join(root, m.version), all = jobs.reduce((a, j) => a + j[0].bytes, 0); let got = 0; await fsp.mkdir(part, { recursive: true });
  try {
    const files = []; for (const [p, max] of jobs) files.push(...await take(net, m.version, p, part, max, n => { got += n; onProgress(got, all); }));
    const a = JSON.parse(await fsp.readFile(path.join(part, 'resources/app/package.json'), 'utf8')), has = f => files.some(x => x[0] === f); if (a.version !== m.version || a.electron !== m.electron || !has('resources/app/electron/main.cjs') || !has('resources/app/dist/index.html') || (jobs.length > 1 && !has(exe))) throw fail('The update is not what its notice says.');
    await fsp.writeFile(path.join(part, V.DONE), JSON.stringify({ version: m.version, electron: m.electron, ...(jobs.length > 1 ? { platform } : {}), notes: m.notes, files })); await fsp.rm(to, { recursive: true, force: true });
    // Virus scanners on Windows can hold a new file for a moment.
    for (let k = 0; ; k++) { try { await fsp.rename(part, to); break; } catch (e) { if (k > 8 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e; await wait(60 * 2 ** k); } } V.count(root, 'got', m.version); return to;
  } catch (e) { await fsp.rm(part, { recursive: true, force: true }).catch(() => {}); throw e; }
}
module.exports = { newest, install, manifest, unpacker, FROM, HOSTS, MAGIC };
