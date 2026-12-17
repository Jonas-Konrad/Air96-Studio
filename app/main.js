'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path'), fs = require('fs');
const L = require('./air96'), T = require('./ui/i18n'), ISP = require('./isp'), HID = require('node-hid');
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
const pack = b => ({ format: 'air96-studio', version: 2, date: new Date().toISOString(), blocks: Object.fromEntries(Object.entries(b).filter(([, v]) => Buffer.isBuffer(v)).map(([k, v]) => [k, v.toString('hex')])) });
function unpack(text) {
  const j = JSON.parse(text), blocks = j.blocks || j.bloecke; // version 1 backups used German keys
  if (j.format !== 'air96-studio' || !blocks) throw new Error(T('This is not an Air96 Studio backup.'));
  const out = {};
  for (const n of L.BLOCKS) {
    if (typeof blocks[n] !== 'string') throw new Error(T('The backup is incomplete ({0}).', n));
    out[n] = Buffer.from(blocks[n], 'hex');
    const bad = L.validate(n, out[n]); if (bad) throw new Error(T('The backup is damaged ({0}: {1}).', n, bad));
  }
  for (const n of L.LAYERS) if (typeof blocks[n] === 'string') { out[n] = Buffer.from(blocks[n], 'hex'); if (out[n].length !== 1024) throw new Error(T('The backup is damaged ({0}: {1}).', n, T('wrong length'))); }
  return out;
}
let saved = false;
async function autoBackup(force) { // once per app start and before every restore
  if (saved && !force) return;
  const all = await kb.readAll();
  const t = new Date().toISOString().replace(/[:.]/g, '-');
  fs.writeFileSync(path.join(backupDir(), `Air96 ${t}.json`), JSON.stringify(pack(all), null, 1));
  saved = true;
}
const view = b => ({ keymaps: [L.decodeKeymap(b.keymapMac), L.decodeKeymap(b.keymapWin)], light: L.decodeConfig(b.config), palette: L.decodePalette(b.palette), keyColors: L.decodeKeyColors(Buffer.concat([b.keycolorsA, b.keycolorsB])), patch: b.patch, layers: Object.fromEntries(L.LAYERS.filter(n => b[n]).map(n => [n, L.decodeShift(b[n])])) });

const handle = (n, fn) => ipcMain.handle(n, async (_e, ...a) => { try { return { ok: true, value: await fn(...a) }; } catch (e) { log(n + ': ' + e.message); return { ok: false, error: e.message, code: e.code }; } });
// ---------- Firmware: install layers / restore original ----------
const fwDir = () => { const d = path.join(backupDir(), 'Firmware'); fs.mkdirSync(d, { recursive: true }); return d; };
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
let flashing = false;
const progress = (step, i, n) => { if (win && !win.isDestroyed()) win.webContents.send('progress', { step, i, n }); };
async function waitKeyboard(ms = 20000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (kb.info().found) return true; await new Promise(r => setTimeout(r, 500)); } return false; }
// Enters the bootloader, reads everything, checks it and writes the wanted image
async function flash(want, recovery) {
  if (flashing) throw new Error(T('Another operation is running.'));
  flashing = true; const isp = new ISP.Isp(HID, log);
  try {
    if (!recovery) {
      await autoBackup(true);
      progress('enter', 0, 1);
      await kb.run(async h => { try { h.req.sendFeatureReport([5, 0x75, 0, 0, 0, 0]); } catch { /* keyboard disconnects, this is normal */ } });
      await new Promise(r => setTimeout(r, 2000));
    }
    await isp.open();
    progress('read', 0, 32);
    const full = await ISP.readFull(isp, (i, n) => progress('read', i, n), !recovery);
    const id = ISP.identify(full);
    let img;
    if (id.ok) {
      fs.writeFileSync(path.join(fwDir(), `Firmware ${stamp()} ${id.state}.bin`), full);
      if (recovery) want = id.state;
      if (id.state === want && !recovery) { await isp.reboot(); return { state: want, unchanged: true }; }
      img = ISP.build(full, want);
      if (recovery) { log('Recovery: firmware intact, enabling'); isp.enable(); await isp.reboot(); await waitKeyboard(); return { state: want, unchanged: true }; }
    } else {
      if (!recovery) { await isp.reboot(); throw new Error(T('Firmware not recognised ({0}). Nothing was changed.', id.why)); }
      const files = fs.readdirSync(fwDir()).filter(f => f.endsWith('.bin')).sort().reverse();
      const good = files.map(f => fs.readFileSync(path.join(fwDir(), f))).find(b => ISP.identify(b).ok);
      if (!good) throw new Error(T('No firmware backup found. Please reflash the keyboard with the NuPhy updater or sinowisp.'));
      want = ISP.identify(good).state; img = ISP.build(good, want); log('Recovery: writing backup ' + want);
    }
    log('Flash ' + want);
    await ISP.writeFirmware(isp, img, progress);
    progress('reboot', 0, 1); await isp.reboot();
    if (!await waitKeyboard()) throw new Error(T('The keyboard does not respond after writing. Please unplug it briefly and plug it back in.'));
    return { state: want };
  } finally { isp.close(); flashing = false; }
}
handle('firmware', async want => {
  if (!['layers', 'original'].includes(want)) throw new Error('want');
  const q = process.env.AIR96_TEST && !app.isPackaged ? { response: 0 } : await dialog.showMessageBox(win, { type: 'warning', buttons: [want === 'layers' ? T('Install') : T('Restore'), T('Cancel')], defaultId: 1, cancelId: 1,
    message: want === 'layers' ? T('Install the Shift, Alt and AltGr layers on the keyboard?') : T('Restore the original firmware?'),
    detail: T('The keyboard firmware is read, checked, modified and written back (about 30 seconds). Key assignments and lighting are kept, macro slots 8–31 are cleared. Do not unplug the cable meanwhile. The bootloader is not changed; if anything fails, the firmware can be written again here. Only for the Air96 V1 with firmware 1.07, at your own risk.') });
  if (q.response) return null;
  return flash(want, false);
});
handle('recover', () => flash(null, true));
handle('lang', l => { T.set(l); });
handle('info', () => { const i = kb.info(); return { found: i.found, other: i.other, firmware: i.firmware, bootloader: !i.found && !flashing && new ISP.Isp(HID).present(), flashing }; });
handle('read', async () => view(await kb.readAll()));
handle('keymap', async (p, map) => {
  if (![0, 1].includes(p) || !Array.isArray(map) || map.length !== 256) throw new Error(T('Invalid assignment.'));
  await autoBackup();
  return kb.writeBlocks({ [p ? 'keymapWin' : 'keymapMac']: L.encodeKeymap(map) });
});
handle('layers', async t => {
  const blocks = {};
  for (const [n, v] of Object.entries(t || {})) { if (!L.LAYERS.includes(n) || !Array.isArray(v) || v.length !== 2) throw new Error(T('Invalid assignment.')); blocks[n] = L.encodeShift(v); }
  await autoBackup();
  return kb.writeBlocks(blocks);
});
handle('light', async (p, s) => { await autoBackup(); return kb.setLight(p, s); });
handle('export', async () => {
  const r = await dialog.showSaveDialog(win, { title: T('Back up settings'), defaultPath: `Air96 ${new Date().toISOString().slice(0, 10)}.json`, filters: [{ name: T('Air96 backup'), extensions: ['json'] }] });
  if (r.canceled) return null;
  fs.writeFileSync(r.filePath, JSON.stringify(pack(await kb.readAll()), null, 1)); return path.basename(r.filePath);
});
handle('import', async () => {
  const r = await dialog.showOpenDialog(win, { title: T('Restore backup'), defaultPath: backupDir(), properties: ['openFile'], filters: [{ name: T('Air96 backup'), extensions: ['json'] }] });
  if (r.canceled) return null;
  const blocks = unpack(fs.readFileSync(r.filePaths[0], 'utf8'));
  const q = await dialog.showMessageBox(win, { type: 'question', buttons: [T('Restore'), T('Cancel')], defaultId: 0, cancelId: 1, message: T('Write backup to the keyboard?'), detail: T('Key assignments and lights on the keyboard will be replaced. The current state is backed up automatically first.') });
  if (q.response) return null;
  await autoBackup(true);
  const have = L.LAYERS_OF[(await kb.readAll()).patch]; for (const n of L.LAYERS) if (!have.includes(n)) delete blocks[n]; // do not touch macro pages without matching firmware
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
    if (dirty) { const r = await dialog.showMessageBox(win, { type: 'warning', buttons: [T('Go back'), T('Discard')], defaultId: 0, cancelId: 0, message: T('Changed keys have not been saved to the keyboard yet.') }); if (r.response === 0) return; }
    await kb.queue; closing = true; win.close(); // finish a running write first
  });
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, 'ui', 'index.html'));
  if (process.env.AIR96_TEST && !app.isPackaged) require(process.env.AIR96_TEST)(win, app);
});
app.on('window-all-closed', () => app.quit());
