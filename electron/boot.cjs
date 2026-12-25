'use strict';
/** The first file that runs. It starts the newest version on this computer: the one in this folder, or one that update.cjs downloaded. If a downloaded one does not work, the next older one is used. */
const { app } = require('electron'), path = require('node:path'), { spawn } = require('node:child_process'), V = require('./versions.cjs'), own = require('../package.json');
if (!app.requestSingleInstanceLock()) app.quit(); // The window that is open comes to the front.
else {
  const root = path.join(app.getPath('userData'), 'versions'); let going = false;
  if (!process.argv.includes('--this-version')) for (const c of V.choices(root, { version: own.version, electron: process.versions.electron, exe: path.basename(process.execPath), platform: process.platform })) {
    V.count(root, 'tries', c.version);
    try {
      if (c.main) { require(c.main); going = true; break; }
      app.releaseSingleInstanceLock(); const kid = spawn(c.exe, process.argv.slice(1), { detached: true, stdio: 'ignore' }); if (!kid.pid) { kid.on('error', () => {}); throw new Error('It did not start.'); } kid.unref(); going = true; app.exit(0); break;
    } catch { for (let k = 0; k < V.TRIES; k++) V.count(root, 'tries', c.version); app.requestSingleInstanceLock(); }
  }
  if (!going) require('./main.cjs');
}
