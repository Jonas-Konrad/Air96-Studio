const { contextBridge, ipcRenderer } = require('electron');
const call = n => async (...a) => { const r = await ipcRenderer.invoke(n, ...a); if (!r.ok) throw new Error((r.code ? '[' + r.code + '] ' : '') + r.error); return r.value; };
contextBridge.exposeInMainWorld('air96', { setLang: call('lang'), info: call('info'), read: call('read'), saveKeymap: call('keymap'), saveShift: call('shift'), light: call('light'), exportFile: call('export'), importFile: call('import'), openBackups: call('openBackups'), openPrivacy: call('openPrivacy'), restart: call('restart'), platform: process.platform });
