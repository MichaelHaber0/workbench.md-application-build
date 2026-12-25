'use strict';
/** Versions that were downloaded, each in a folder of its own: <data>/versions/1.2.0/. The program folder itself is never changed. Plain Node, so the tests can break it on purpose. */
const fs = require('node:fs'), fsp = require('node:fs/promises'), path = require('node:path'), { RESERVED } = require('./files.cjs');
const VER = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/, TRIES = 3, DONE = 'done.json';
const isVersion = v => typeof v === 'string' && VER.test(v);
/** Is a newer than b? */
const newer = (a, b) => { if (!isVersion(a) || !isVersion(b)) return false; const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
/** A plain relative file path that stays inside its folder on every system. */
const safePath = p => typeof p === 'string' && p.length < 200 && /^[\w@+ .()-]+(\/[\w@+ .()-]+)*$/.test(p) && !p.split('/').some(s => /^\.|[. ]$/.test(s) || RESERVED.test(s));
const json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const stateFile = root => path.join(root, 'state.json');
/** { tries: { version: starts since it last worked }, got: { version: downloads since it last worked }, last: version that worked last } */
const state = root => { const s = json(stateFile(root)), o = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}); return { tries: { ...o(s?.tries) }, got: { ...o(s?.got) }, last: isVersion(s?.last) ? s.last : null }; };
const write = (root, s) => { try { fs.mkdirSync(root, { recursive: true }); const f = stateFile(root), t = `${f}.${process.pid}.tmp`; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); } catch { /* a full or locked disk must not stop the start */ } };
const count = (root, k, v) => { const s = state(root); s[k][v] = (+s[k][v] || 0) + 1; write(root, s); };
/** A version that failed to start three times, or arrived twice without ever starting, is left alone. A later version gets a new chance. */
const isBad = (root, v) => { const s = state(root); return (+s.tries[v] || 0) >= TRIES || (+s.got[v] || 0) >= 2; };

/** What a folder holds, or null if anything is missing or cut short. */
function look(root, v) { const dir = path.join(root, v), d = json(path.join(dir, DONE)); if (!d || d.version !== v || typeof d.electron !== 'string' || !Array.isArray(d.files) || !d.files.length) return null; for (const f of d.files) { if (!Array.isArray(f) || !safePath(f[0])) return null; try { const s = fs.statSync(path.join(dir, f[0])); if (!s.isFile() || s.size !== f[1]) return null; } catch { return null; } } return { ...d, dir }; }
/** Newer versions on this computer that this program can start, newest first. One made for the same Electron runs inside this program. Another needs its own program file. */
function choices(root, own) {
  let names = []; try { names = fs.readdirSync(root).filter(isVersion); } catch { return []; } const s = state(root);
  return names.filter(v => newer(v, own.version) && (+s.tries[v] || 0) < TRIES).sort((a, b) => (newer(a, b) ? -1 : 1)).flatMap(v => { const d = look(root, v); if (!d) return []; if (d.electron === own.electron) return [{ version: v, main: path.join(d.dir, 'resources/app/electron/main.cjs') }]; return d.files.some(f => f[0] === own.exe) && (d.platform ?? own.platform) === own.platform ? [{ version: v, exe: path.join(d.dir, own.exe) }] : []; });
}
/** The window works. Returns the version that was used before, if this one is newer. */
function worked(root, v) { const s = state(root), from = s.last && newer(v, s.last) ? s.last : null; if (s.last !== v || s.tries[v] || s.got[v]) { delete s.tries[v]; delete s.got[v]; s.last = v; write(root, s); } return from; }
/** Clear cut-off downloads and old versions. The one before stays, in case it is needed. A folder in use, or a download that this program still has under way, is never touched. */
async function tidy(root, v, running = process.execPath) {
  const L = await fsp.readdir(root).catch(() => []), busy = n => running.startsWith(path.join(root, n) + path.sep), old = L.filter(n => isVersion(n) && newer(v, n)).sort((a, b) => (newer(a, b) ? -1 : 1));
  for (const n of [...L.filter(x => /^\.part-[\w.-]+$/.test(x) && !x.startsWith(`.part-${process.pid}-`)), ...old.slice(1)]) if (!busy(n)) await fsp.rm(path.join(root, n), { recursive: true, force: true }).catch(() => {});
}
module.exports = { newer, isVersion, safePath, state, count, isBad, look, choices, worked, tidy, DONE, TRIES };
