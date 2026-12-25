'use strict';
/** The only door between the page and the computer. Fixed operations, no general file access. Everything is checked again on the other side. */
const { contextBridge, ipcRenderer } = require('electron');
const call = (op, ...a) => ipcRenderer.invoke('wb', op, ...a).then(r => { if (r && r.err) throw new Error(r.err); return r.ok; });
contextBridge.exposeInMainWorld('workbench', {
  desktop: true, info: () => call('info'), get: k => call('get', k), put: (k, t) => call('put', k, t),
  list: () => call('list'), load: id => call('load', id), save: (id, t, tag) => call('save', id, t, tag), remove: id => call('remove', id), backups: id => call('backups', id), backup: (id, n) => call('backup', id, n),
  open: kind => call('open', kind), saveAs: (name, data, kind) => call('saveAs', name, data, kind),
  read: (url, as) => call('read', url, as), stopReading: () => call('stopReading'),
  news: () => call('news'), updates: on => call('updates', on),
  onClose: f => { ipcRenderer.removeAllListeners('wb:closing'); ipcRenderer.on('wb:closing', () => { Promise.resolve().then(f).catch(() => {}).then(() => ipcRenderer.send('wb:closed')); }); },
});
