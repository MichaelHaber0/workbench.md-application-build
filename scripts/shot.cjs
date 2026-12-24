/* Small helper for looking at the built app while developing: node scripts/shot.cjs out.png WxH "js to run in page (wb = app)" [query] */
const { chromium } = require('playwright-core'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
(async () => {
  const [out, size = '1366x768', js = '', q = ''] = process.argv.slice(2), [w, h] = size.split('x').map(Number), root = path.resolve(__dirname, '../dist');
  const srv = http.createServer((r, s) => { const f = path.join(root, decodeURIComponent(new URL(r.url, 'http://x').pathname).replace(/^\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise(k => srv.listen(0, '127.0.0.1', k)); const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DPR || 1) }); p.on('console', m => { if (m.type() !== 'debug' && !/GPU stall|GL Driver/.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 600)); }); p.on('pageerror', e => console.log('[pageerror]', e.message, (e.stack ?? '').split('\n').slice(1, 4).join(' | ')));
  const t0 = Date.now(); await p.goto(`http://127.0.0.1:${srv.address().port}/?test=1${q ? '&' + q : ''}`); await p.waitForFunction(() => window.wb && !window.wb.s.boot && !window.wb.s.loading, null, { timeout: 90000 }).catch(e => console.log('BOOT TIMEOUT', e.message.slice(0, 100))); console.log('boot ms', Date.now() - t0);
  await p.waitForTimeout(900); const steps = js.split(';;').filter(Boolean); for (const s of steps) { try { const r = await p.evaluate(`(async()=>{const wb=window.wb,wait=ms=>new Promise(r=>setTimeout(r,ms)),$=s=>document.querySelector(s);${s}})()`); if (r !== undefined) console.log(JSON.stringify(r).slice(0, 3000)); } catch (e) { console.log('STEP ERR', e.message.slice(0, 400)); } await p.waitForTimeout(500); }
  await p.screenshot({ path: out }); await b.close(); srv.close();
})();
