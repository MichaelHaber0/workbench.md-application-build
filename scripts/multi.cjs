/* Several pictures from one page load: node scripts/multi.cjs outdir WxH steps.txt
   The steps file holds blocks. A line "# name" starts a block, the lines after it are run in the page. A name of "-" takes no picture. */
const { chromium } = require('playwright-core');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
const HELP = `const wb=window.wb,wait=ms=>new Promise(r=>setTimeout(r,ms)),$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const btn=(t,s='button')=>{const b=$$(s).find(b=>b.textContent.trim()===t||b.getAttribute('aria-label')===t)||$$(s).find(b=>b.textContent.includes(t));if(!b)throw new Error('no button '+t);b.click()};`;
async function main() {
  const [dir, size, file] = process.argv.slice(2), [w, h] = size.split('x').map(Number), root = path.resolve(__dirname, '../dist');
  const blocks = []; for (const l of fs.readFileSync(file, 'utf8').split('\n')) { if (l.startsWith('# ')) blocks.push({ n: l.slice(2).trim(), js: '' }); else if (blocks.length) blocks[blocks.length - 1].js += l + '\n'; }
  const srv = http.createServer((r, s) => {
    const f = path.join(root, decodeURIComponent(new URL(r.url, 'http://x').pathname).replace(/^\/$/, '/index.html'));
    if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); s.end(); return; }
    s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
  });
  await new Promise(k => srv.listen(0, '127.0.0.1', k));
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DPR || 1) });
  p.on('console', m => { if (m.type() !== 'debug' && !/GPU stall|GL Driver/.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 500)); });
  p.on('pageerror', e => console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')));
  await p.goto(`http://127.0.0.1:${srv.address().port}/?test=1${process.env.Q ? '&' + process.env.Q : ''}`);
  await p.waitForFunction(() => window.wb && !window.wb.s.boot && !window.wb.s.loading, null, { timeout: 90000 }); await p.waitForTimeout(700);
  for (const { n, js } of blocks) {
    try { const r = await p.evaluate(`(async()=>{${HELP}\n${js}})()`); if (r !== undefined) console.log(n, JSON.stringify(r).slice(0, 2500)); } catch (e) { console.log(n, 'ERR', e.message.slice(0, 300)); }
    await p.waitForTimeout(500); if (n !== '-') await p.screenshot({ path: path.join(dir, n + '.png') });
  }
  await b.close(); srv.close();
}
main().catch(e => { console.error(e.message); process.exit(1); });
