'use strict';
/** The only way out of the program. It reads public pages with GET, one at a time: when the person starts an import, and when update.cjs asks for a newer version at the start. It sends no cookies, no names and no files. Plain Node, so the tests can attack it. */
const https = require('node:https'), http = require('node:http'), tls = require('node:tls'), net = require('node:net'), dns = require('node:dns'), zlib = require('node:zlib'), { Duplex } = require('node:stream');
/** Open sources the engine knows. Any other address needs a yes in a system window first. */
const HOSTS = ['data.energystar.gov', 'www.ifixit.com', 'query.wikidata.org', 'live.icecat.biz', 'objects.icecat.biz'];
const block = new net.BlockList(); for (const [a, b] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]]) block.addSubnet(a, b, 'ipv4');
for (const [a, b] of [['::', 128], ['::1', 128], ['64:ff9b::', 96], ['100::', 64], ['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]]) block.addSubnet(a, b, 'ipv6');
/** True for this computer, the home or office network, and addresses that hide one of those. */
const isPrivate = ip => { const f = net.isIP(ip); if (!f) return true; if (f === 4) return block.check(ip, 'ipv4'); const m = ip.toLowerCase().match(/^(?:0*:)*:?ffff:(.+)$/); if (m) { if (net.isIPv4(m[1])) return block.check(m[1], 'ipv4'); return true; } return block.check(ip, 'ipv6'); };
const LOCAL = /(^|\.)(localhost|local|internal|intranet|lan|home|corp|private|arpa|test|invalid|onion)$/i, err = (m, code) => Object.assign(new Error(m), { why: code });
function check(url) {
  let u; try { u = new URL(url); } catch { throw err('That is not a web address.', 'bad-url'); }
  if (typeof url !== 'string' || url.length > 2000) throw err('That web address is too long.', 'bad-url'); if (u.protocol !== 'https:') throw err('Only secure addresses that start with https:// can be read.', 'bad-url'); if (u.username || u.password) throw err('Addresses with a name or password in them are not read.', 'bad-url'); if (u.port && u.port !== '443') throw err('Only the normal web port is allowed.', 'bad-url');
  const h = u.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, ''); if (net.isIP(h)) throw err('Numeric addresses are not read. Use the name of the site.', 'private'); if (!h.includes('.') || LOCAL.test(h)) throw err('That address is on this computer or a local network. It is not read.', 'private'); u.hash = ''; return u;
}
/** Every address the name leads to must be public, and the one that was checked is the one that is used. */
const guard = (look = dns.lookup) => (host, o, cb) => look(host, { all: true, verbatim: true }, (e, l) => { if (e) return cb(err('That site was not found. Check the internet connection.', 'offline')); if (!l.length || l.some(a => isPrivate(a.address))) return cb(err('That address leads to a local network. It is not read.', 'private')); const pick = l.find(a => a.family === 4) ?? l[0]; if (o && o.all) cb(null, [pick]); else cb(null, pick.address, pick.family); });
const TYPES = { text: /^(text\/(html|plain|csv|xml|tab-separated-values)|application\/([\w.+-]*json|xml|xhtml\+xml|sparql-results\+json))$/, bytes: /^(application\/(pdf|octet-stream|x-pdf|step|sla|vnd\.ms-pki\.stl)|model\/[\w.+-]+|image\/(png|jpeg|webp)|binary\/octet-stream)$/ };
const LIMIT = { text: 12 * 1024 * 1024, bytes: 48 * 1024 * 1024 };

/** The secured tunnel as an ordinary two-way stream. Given the socket itself, Node 24 drops a request if the first bytes of the handshake arrive before the request is attached, which happens often with a proxy nearby. */
const plain = s => { const d = new Duplex({ read() { s.resume(); }, write(b, _e, cb) { s.write(b, cb); }, final(cb) { s.end(cb); }, destroy(e, cb) { s.destroy(); cb(e); } }); s.on('data', b => { if (!d.push(b)) s.pause(); }); s.on('end', () => d.push(null)); s.on('error', e => d.destroy(e)); s.on('close', () => { if (!d.readableEnded) d.push(null); }); return d; };

function reader({ ask = async () => false, proxyFor = async () => null, ca, lookup, agent, now = Date.now, gap = 350, perMinute = 60, timeout = 25000, hosts = HOSTS } = {}) {
  const yes = new Set(hosts), next = new Map(), sent = [], fails = new Map(), live = new Set(); let gen = 0, CA; const roots = () => (CA ??= (typeof ca === 'function' ? ca() : ca) ?? null) ?? undefined;
  const allow = async u => { if (yes.has(u.hostname)) return; if (!(await ask(u.hostname))) throw err(`You did not allow reading from ${u.hostname}.`, 'refused'); yes.add(u.hostname); };
  const pace = async (host, g) => { const f = fails.get(host); if (f && f.n >= 3 && now() - f.at < 60e3) throw err(`${host} failed three times in a row. It rests for a minute.`, 'resting'); while (sent.length && now() - sent[0] > 60e3) sent.shift(); if (sent.length >= perMinute) throw err('Too many requests in one minute. Wait a moment, then continue.', 'busy'); sent.push(now()); const t = Math.max(now(), next.get(host) ?? 0); next.set(host, t + gap); if (t > now()) await new Promise(r => setTimeout(r, t - now())); if (g !== gen) throw err('Stopped.', 'stopped'); };
  const tunnel = (p, u) => new Promise((ok, no) => { const r = http.request({ host: p.host, port: p.port, method: 'CONNECT', path: `${u.hostname}:443`, headers: { host: `${u.hostname}:443` }, timeout: 15000, agent: false }); r.once('connect', (res, sock) => { sock.on('error', () => {}); if (res.statusCode !== 200) { sock.destroy(); return no(err(`The network here does not allow ${u.hostname}.`, 'blocked')); } ok(sock); }); r.once('timeout', () => r.destroy(err('The connection timed out.', 'timeout'))); r.once('error', e => no(e.why ? e : err('The proxy could not be reached.', 'offline'))); r.end(); });
  async function get(u, as, g, { limit = LIMIT[as], onData } = {}) {
    const p = await proxyFor(u.href), sock = p ? await tunnel(p, u) : null; if (g !== gen) { sock?.destroy(); throw err('Stopped.', 'stopped'); }
    return new Promise((ok, no) => {
      const o = { method: 'GET', host: u.hostname, servername: u.hostname, path: u.pathname + u.search, headers: { host: u.host, 'user-agent': 'engineering-studio/1.0', accept: as === 'text' ? 'application/json, text/html;q=0.9, */*;q=0.5' : '*/*', 'accept-encoding': 'gzip, br', 'accept-language': 'en' }, ...(roots() ? { ca: roots() } : {}), ...(sock ? { /* no agent here: Node would ignore the tunnel and connect directly */ createConnection: () => plain(tls.connect({ socket: sock, servername: u.hostname, ...(roots() ? { ca: roots() } : {}) })) } : { agent: agent ?? false, lookup: guard(lookup) }) };
      let done = false; const end = (f, v) => { if (done) return; done = true; clearTimeout(T); live.delete(r); f(v); setImmediate(() => sock?.destroy()); }, r = https.request(o, res => {
        const st = res.statusCode, loc = res.headers.location; if (st >= 300 && st < 400 && loc) { res.destroy(); return end(ok, { go: loc }); } const type = String(res.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
        if (st === 200 && !TYPES[as].test(type) && !(as === 'bytes' && TYPES.text.test(type))) { res.destroy(); return end(no, err(`That address holds ${type || 'an unknown kind of file'}, which is not read.`, 'type')); }
        if (+res.headers['content-length'] > limit) { res.destroy(); return end(no, err('That file is too large to read.', 'large')); } const enc = res.headers['content-encoding'], s = enc === 'gzip' ? res.pipe(zlib.createGunzip()) : enc === 'br' ? res.pipe(zlib.createBrotliDecompress()) : res, B = []; let n = 0;
        s.on('data', b => { n += b.length; if (n > limit) { res.destroy(); s.destroy?.(); end(no, err('That file is too large to read.', 'large')); } else if (onData && st === 200) { arm(); try { onData(b); } catch (e) { res.destroy(); s.destroy?.(); end(no, e); } } else B.push(b); }); s.on('end', () => end(ok, { status: st, type, body: Buffer.concat(B), after: +res.headers['retry-after'] || 0 })); s.on('error', () => end(no, err('The answer was cut off.', 'cut'))); res.on('error', () => end(no, err('The answer was cut off.', 'cut')));
      }); let T; /* a long download may take its time as long as something arrives */ const arm = () => { clearTimeout(T); T = setTimeout(() => { r.destroy(); end(no, err('The site took too long to answer.', 'timeout')); }, timeout); }; arm(); live.add(r); r.on('error', e => end(no, e.why ? e : err(/CERT|SSL|TLS|self.signed|unable to (get|verify)/i.test(`${e.code} ${e.message}`) ? 'The site could not prove who it is.' : 'The site could not be reached. Check the internet connection.', /CERT|SSL|TLS|unable/i.test(`${e.code} ${e.message}`) ? 'cert' : 'offline'))); r.end();
    });
  }
  return {
    async read(url, as = 'text', o = {}) {
      if (as !== 'text' && as !== 'bytes') throw err('Unknown request.', 'bad-url'); const g = gen; let u = check(url); await allow(u);
      for (let hop = 0, tries = 0; ;) {
        await pace(u.hostname, g); let a; try { a = await get(u, as, g, o); } catch (e) { if (g !== gen) throw err('Stopped.', 'stopped'); if (['timeout', 'cut', 'offline'].includes(e.why)) { const f = fails.get(u.hostname); fails.set(u.hostname, { n: (f?.n ?? 0) + 1, at: now() }); if (e.why !== 'offline' && !o.onData && tries++ < 1) continue; } throw e; }
        if (a.go) { if (++hop > 4) throw err('That address keeps pointing elsewhere.', 'redirect'); u = check(new URL(a.go, u).href); await allow(u); continue; }
        if (a.status === 429 || a.status >= 500) { const f = fails.get(u.hostname); fails.set(u.hostname, { n: (f?.n ?? 0) + 1, at: now() }); if (tries++ < 1) { await new Promise(r => setTimeout(r, Math.min(4000, a.after * 1000 || 1200))); if (g !== gen) throw err('Stopped.', 'stopped'); continue; } } else fails.delete(u.hostname);
        return { status: a.status, type: a.type, url: u.href, at: new Date().toISOString(), ...(as === 'text' ? { text: a.body.toString('utf8') } : { data: a.body.buffer.slice(a.body.byteOffset, a.body.byteOffset + a.body.byteLength) }) };
      }
    },
    stop() { gen++; for (const r of live) r.destroy(); live.clear(); }, hosts: () => [...yes],
  };
}
/** "PROXY host:port" from the system settings. */
const parseProxy = s => { const m = String(s ?? '').match(/(?:PROXY|HTTPS?)\s+([\w.-]+):(\d+)/i); return m ? { host: m[1], port: +m[2] } : null; };
module.exports = { reader, check, isPrivate, parseProxy, HOSTS };
