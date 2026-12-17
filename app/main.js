'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path'), fs = require('fs');
const L = require('./air96'), T = require('./ui/i18n');
const kb = new L.Air96();
let win;
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

let lastLog = '';
const log = m => { if (m === lastLog) return; lastLog = m; try { fs.appendFileSync(path.join(app.getPath('userData'), 'log.txt'), new Date().toISOString() + '  ' + m + '\n'); } catch { } };
process.on('uncaughtException', e => log('Error: ' + (e.stack || e)));
process.on('unhandledRejection', e => log('Error: ' + (e?.stack || e)));
app.on('child-process-gone', (_e, d) => log('Child process gone: ' + JSON.stringify(d)));
app.on('quit', (_e, c) => log('Quit (' + c + ')'));

const backupDir = () => { const u = app.getPath('userData'), d = path.join(u, 'Backups'), old = path.join(u, 'Sicherungen'); if (fs.existsSync(old) && !fs.existsSync(d)) fs.renameSync(old, d); fs.mkdirSync(d, { recursive: true }); return d; };
const pack = b => ({ format: 'air96-studio', version: 1, datum: new Date().toISOString(), bloecke: Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.toString('hex')])) });
function unpack(text) {
  const j = JSON.parse(text);
  if (j.format !== 'air96-studio' || !j.bloecke) throw new Error(T('Das ist keine Sicherung von Air96 Studio.'));
  const out = {};
  for (const n of L.BLOCKS) {
    if (typeof j.bloecke[n] !== 'string') throw new Error(T('Die Sicherung ist unvollständig ({0}).', n));
    out[n] = Buffer.from(j.bloecke[n], 'hex');
    const bad = L.validate(n, out[n]); if (bad) throw new Error(T('Die Sicherung ist beschädigt ({0}: {1}).', n, bad));
  }
  if (typeof j.bloecke.shift === 'string') { out.shift = Buffer.from(j.bloecke.shift, 'hex'); if (out.shift.length !== 1024) throw new Error(T('Die Sicherung ist beschädigt ({0}: {1}).', 'shift', T('falsche Länge'))); }
  return out;
}
let saved = false;
async function autoBackup(force) { // einmal je Programmstart und vor jedem Einspielen
  if (saved && !force) return;
  const all = await kb.readAll();
  const t = new Date().toISOString().replace(/[:.]/g, '-');
  fs.writeFileSync(path.join(backupDir(), `Air96 ${t}.json`), JSON.stringify(pack(all), null, 1));
  saved = true;
}
const view = b => ({ keymaps: [L.decodeKeymap(b.keymapMac), L.decodeKeymap(b.keymapWin)], light: L.decodeConfig(b.config), palette: L.decodePalette(b.palette), keyColors: L.decodeKeyColors(Buffer.concat([b.keycolorsA, b.keycolorsB])), shift: b.shift ? L.decodeShift(b.shift) : null });

const handle = (n, fn) => ipcMain.handle(n, async (_e, ...a) => { try { return { ok: true, value: await fn(...a) }; } catch (e) { log(n + ': ' + e.message); return { ok: false, error: e.message, code: e.code }; } });
handle('lang', l => { T.set(l); });
handle('info', () => { const i = kb.info(); return { found: i.found, other: i.other, firmware: i.firmware }; });
handle('read', async () => view(await kb.readAll()));
handle('keymap', async (p, map) => {
  if (![0, 1].includes(p) || !Array.isArray(map) || map.length !== 256) throw new Error(T('Ungültige Belegung.'));
  await autoBackup();
  return kb.writeBlocks({ [p ? 'keymapWin' : 'keymapMac']: L.encodeKeymap(map) });
});
handle('shift', async t => {
  if (!Array.isArray(t) || t.length !== 2) throw new Error(T('Ungültige Belegung.'));
  await autoBackup();
  return kb.writeBlocks({ shift: L.encodeShift(t) });
});
handle('light', async (p, s) => { await autoBackup(); return kb.setLight(p, s); });
handle('export', async () => {
  const r = await dialog.showSaveDialog(win, { title: T('Einstellungen sichern'), defaultPath: `Air96 ${new Date().toISOString().slice(0, 10)}.json`, filters: [{ name: T('Air96-Sicherung'), extensions: ['json'] }] });
  if (r.canceled) return null;
  fs.writeFileSync(r.filePath, JSON.stringify(pack(await kb.readAll()), null, 1)); return path.basename(r.filePath);
});
handle('import', async () => {
  const r = await dialog.showOpenDialog(win, { title: T('Sicherung einspielen'), defaultPath: backupDir(), properties: ['openFile'], filters: [{ name: T('Air96-Sicherung'), extensions: ['json'] }] });
  if (r.canceled) return null;
  const blocks = unpack(fs.readFileSync(r.filePaths[0], 'utf8'));
  const q = await dialog.showMessageBox(win, { type: 'question', buttons: [T('Einspielen'), T('Abbrechen')], defaultId: 0, cancelId: 1, message: T('Sicherung auf die Tastatur schreiben?'), detail: T('Belegung und Licht der Tastatur werden ersetzt. Der jetzige Stand wird vorher automatisch gesichert.') });
  if (q.response) return null;
  await autoBackup(true);
  if (blocks.shift && !(await kb.readAll()).shift) delete blocks.shift; // Tastatur ohne Shift-Firmware: Makroseite nicht anfassen
  await kb.writeBlocks(blocks); return path.basename(r.filePaths[0]);
});
handle('openPrivacy', () => shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent'));
handle('restart', () => { app.relaunch(); app.exit(); });
handle('openBackups', async () => { await shell.openPath(backupDir()); });

app.whenReady().then(() => {
  if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]));
  else Menu.setApplicationMenu(null);
  win = new BrowserWindow({ width: 1180, height: 800, minWidth: 940, minHeight: 680, title: 'Air96 Studio', show: false, backgroundColor: '#17181a', icon: path.join(__dirname, 'ui', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  log('Started ' + app.getVersion());
  let reloads = 0;
  win.webContents.on('render-process-gone', (_e, d) => { log('Renderer gone: ' + JSON.stringify(d)); if (reloads++ < 3) win.reload(); });
  let closing = false;
  win.on('close', async e => {
    if (closing) return; e.preventDefault(); log('Window closing');
    const dirty = await win.webContents.executeJavaScript('window.hasUnsaved&&window.hasUnsaved()').catch(() => false);
    if (dirty) { const r = await dialog.showMessageBox(win, { type: 'warning', buttons: [T('Zurück'), T('Verwerfen')], defaultId: 0, cancelId: 0, message: T('Geänderte Tasten sind noch nicht auf der Tastatur gespeichert.') }); if (r.response === 0) return; }
    await kb.queue; closing = true; win.close(); // laufenden Schreibvorgang zu Ende bringen
  });
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, 'ui', 'index.html'));
  if (process.env.AIR96_TEST && !app.isPackaged) require(process.env.AIR96_TEST)(win, app);
});
app.on('window-all-closed', () => app.quit());
