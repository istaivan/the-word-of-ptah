// Preload: the only bridge between the page and the desktop wrap.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('dpsDesktop', {
  isDesktop: true,
  probe: (() => { try { return process.env.PTAH_PROBE === '1'; } catch (_) { return false; } })(),
  openListen: (url, label) => ipcRenderer.invoke('ptah-open-listen', String(url), String(label || '')),
  openGoody: (rel) => ipcRenderer.invoke('ptah-open-goody', String(rel)),
  quit: () => ipcRenderer.invoke('ptah-quit'),
});
