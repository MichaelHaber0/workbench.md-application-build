'use strict';
/** The small update window: it hears how far the download is, and it can say “Open now”. */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('updating', { on: f => { ipcRenderer.on('up', (_e, m) => f(m)); ipcRenderer.send('up:ready'); }, skip: () => ipcRenderer.send('up:skip') });
