// Draws art/icon.svg at every size that Windows asks for, then packs the .ico file.
const { chromium } = require('playwright-core'), fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium' }), pg = await b.newPage({ deviceScaleFactor: 1 }), svg = fs.readFileSync(path.join(root, 'art/icon.svg'), 'utf8'), out = [];
  for (const s of [16, 24, 32, 48, 64, 128, 256]) { await pg.setViewportSize({ width: s, height: s }); await pg.setContent(`<style>body{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${svg}`); out.push([s, await pg.screenshot({ omitBackground: true })]); }
  await b.close(); const head = Buffer.alloc(6 + 16 * out.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(out.length, 4); let at = head.length;
  out.forEach(([s, d], i) => { const o = 6 + 16 * i; head[o] = s % 256; head[o + 1] = s % 256; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(d.length, o + 8); head.writeUInt32LE(at, o + 12); at += d.length; });
  fs.writeFileSync(path.join(root, 'art/icon.ico'), Buffer.concat([head, ...out.map(x => x[1])])); fs.writeFileSync(path.join(root, 'electron/icon.png'), out[6][1]);
})();
