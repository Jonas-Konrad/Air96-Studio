'use strict';
// Shift-Ebene installieren und entfernen über den Sinowealth-ISP-Bootloader der Air96 V1.
// Protokoll nach sinowisp (früher sinowealth-kb-tool) von Karolis Stasaitis, MIT-Lizenz:
// https://github.com/carlossless/sinowealth-kb-tool
// Es wird nur die eigene Firmware der Tastatur gelesen, geprüft, um den Patch ergänzt oder davon befreit
// und zurückgeschrieben. Der Bootloader (0xF000-0xFFFF) wird nie geschrieben.
const crypto = require('crypto'), T = require('./ui/i18n');
const sleep = ms => new Promise(r => setTimeout(r, ms));

const FW = 0xf000, TOTAL = 0x10000, PAGE = 2048;
const ISP_VID = 0x0603, ISP_PIDS = [0x1020, 0x1021];
const CMD = { isp: 0x75, enable: 0x55, read: 0x52, write: 0x57, erase: 0x45, reboot: 0x5a };

// Patch Version 2 = Ebenen Shift, Alt und AltGr (Quelle und Tests: firmware/patch.py, firmware/test_patch.py).
// Version 1 (nur Shift) wird erkannt und lässt sich aktualisieren oder entfernen.
const HOOK_AT = 0x67d9, HOOK_ORIG = [0x12, 0x3b, 0x3d], HOOK_NEW = [0x12, 0xd1, 0x80];
const CODE_AT = 0xd180, FREE_END = 0xd400;
const TABLE_PAGES = { original: [], shift: [0xe8], layers: [0xe0, 0xe4, 0xe8] }; // je 1 KB; Makros 8-15, 16-23, 24-31
const CODE = Buffer.from('900db5e0645a7008900db6e064c46014900d807d31e4f0a3ddfc900db5745af0a374c4f0900ac9e06003b40636900ac7e07030900ac6e0b4e1047e028013b4e5047e20800cb4e2047e048005b4e6147e40900db0e0201a034e8004fdeef45df0023b3d900337e0fb20e7f5030303541ffaeb54079001f793f4fc201a71788012d2b0789012d2b078a012d2b0301c5c900db0e0f9605530e6087fe078a07e40801430e2087fe478907e0480095422603bfe7fe87880900db3e8f0a3eef012d2c4502912d2d4e8494e4f6020900db3e02af58275830de04cf012d2f0eef4fd900db4e05df4fd900575e05df0023b3d78807fe812d2b0401278907fe412d2b0400978a07fe012d2b050e212d2c450dd12d2d412d2f0123b3d900d807d30e07010a3ddfa900db0e0f5f0900575e045f0f022e82af58275830de0fd5c6006ecf45df0d322c322900ae8e0b402005005232ffdd322c322eb75f004a4f582e5f02df583e493f8740193f9740293fe740393ff22900ac6eff0a3eef0a3e9f0a3e8f022', 'hex');
// Werksinhalt der Makroplätze 8-31 (je Makro: Taste drücken, loslassen), wird beim Zurück zum Original wieder eingetragen
const MACRO_DEFAULT = { 0xe0: [0x26, 0x27, 0x59, 0x5a, 0x5b, 0x5c, 0x5d, 0x5e], 0xe4: [0x3b, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25], 0xe8: [0x26, 0x27, 0x59, 0x5a, 0x5b, 0x5c, 0x5d, 0x5e] };
const CODE_V1 = Buffer.from('900d91e0645a7008900d92e064c36014900d807d11e4f0a3ddfc900d91745af0a374c3f0900ac9e06003b40628900ac7e07022900ac6e0b4e1047e028005b4e5147e20900d90e0201a034e8004fdeef45df0023b3d900337e0fb20e759030303541f2480faeb54079001f793f4fc201a48301c37900d90e06031900ae8e0fdb40200502712d273e8494e4f601e8a8275830de04cf012d292eef4fd900d90e05df4fd900575e05df0023b3d8a8275830decf4fde05df0023b3d8a8275830de0fd5c60f3ecf45df0900ae8e0fdb4020050e512d27312d292123b3d900d807d10e07010a3ddfa900d90e0f5f0900575e045f0f022eb75f004a4f582e5f024e82d2df583e493f8740193f9740293fe740393ff22900ac6eff0a3eef0a3e9f0a3e8f022', 'hex');

// Fingerabdruck des Programmcodes von Firmware 1.07 (ohne Belegung, Licht, Makros und Einstellungen)
const CODE_RANGES = [[3, 0x2400], [0x2c00, 0xb400], [0xc400, 0xd400]];
const KNOWN = {
  original: '2939c2db1f00df0008dd9ea3f9b8cb0344be5f6ee05182d95f29b548deebbe87',
  shift: '7bcddc56be873991c08285ec42a1e497e883f5af97f71daa43649ef8680daca2', // Version 1
  layers: '92e7eeedc5271c5bb28c80f5b57a03fea0c13ecfe95493a96e706213ed95673d', // Version 2
};
const BOOTLOADER_MD5 = '3e0ebd0c440af5236d7ff8872343f85d';
const fingerprint = img => crypto.createHash('sha256').update(Buffer.concat(CODE_RANGES.map(([a, b]) => img.subarray(a, b)))).digest('hex');

// Bestimmt den Zustand eines vollständigen Auszugs (64 KB, ISP-Form)
function identify(full) {
  if (full.length !== TOTAL) return { ok: false, why: T('Auszug unvollständig') };
  if (crypto.createHash('md5').update(full.subarray(FW)).digest('hex') !== BOOTLOADER_MD5) return { ok: false, why: T('Unbekannter Bootloader') };
  const fp = fingerprint(full);
  for (const [state, f] of Object.entries(KNOWN)) if (fp === f) return { ok: true, state };
  return { ok: false, why: T('Unbekannte Firmware (nur 1.07 wird unterstützt)') };
}
// Baut aus dem Auszug das Abbild für den gewünschten Zustand; Belegung, Licht und Einstellungen bleiben
function build(full, want) {
  const id = identify(full); if (!id.ok) throw new Error(id.why);
  if (!['original', 'layers'].includes(want)) throw new Error('want');
  const img = Buffer.from(full.subarray(0, FW));
  img.fill(0, CODE_AT, FREE_END); Buffer.from(HOOK_ORIG).copy(img, HOOK_AT);
  if (want === 'layers') { Buffer.from(HOOK_NEW).copy(img, HOOK_AT); CODE.copy(img, CODE_AT); }
  // Seiten, die ihre Bedeutung wechseln (Makro <-> Tabelle), werden geleert; die Shift-Tabelle bleibt beim Update von Version 1 erhalten
  const before = TABLE_PAGES[id.state], after = TABLE_PAGES[want];
  for (const pg of [...before, ...after]) if (before.includes(pg) !== after.includes(pg)) {
    img.fill(0, pg << 8, (pg << 8) + 0x400);
    if (!after.includes(pg)) MACRO_DEFAULT[pg].forEach((c, r) => Buffer.from([0, 1, 1, c, 0x81, c]).copy(img, (pg << 8) + r * 128)); // Werksmakros zurück
  }
  const check = Buffer.concat([img, full.subarray(FW)]);
  if (identify(check).state !== want) throw new Error(T('Abbild fehlerhaft'));
  return img;
}

// ---------- USB ----------
function findIsp(HID) {
  const all = HID.devices().filter(d => d.vendorId === ISP_VID && ISP_PIDS.includes(d.productId) && (d.interface === 0 || d.interface === -1));
  if (!all.length) return null;
  if (process.platform === 'win32') { // Windows: je Report-Sammlung ein Gerät, Befehle (Report 5) vor Daten (Report 6)
    const v = all.filter(d => d.usagePage === 0xff00).sort((a, b) => a.path.localeCompare(b.path));
    return v.length >= 2 ? { cmd: v[0].path, xfer: v[1].path } : null;
  }
  const v = all.find(d => d.usagePage === 0xff00) || all[0];
  return { cmd: v.path, xfer: v.path };
}

class Isp {
  constructor(HID, log) { this.HID = HID; this.log = log || (() => {}); }
  present() { return !!findIsp(this.HID); }
  async open(timeoutMs = 12000) {
    const t0 = Date.now();
    for (;;) {
      const p = findIsp(this.HID);
      if (p) try {
        this.cmd = new this.HID.HID(p.cmd, { nonExclusive: true }); this.xfer = p.xfer === p.cmd ? this.cmd : new this.HID.HID(p.xfer, { nonExclusive: true }); return;
      } catch (e) { this.close(); if (Date.now() - t0 > timeoutMs) throw e; }
      if (Date.now() - t0 > timeoutMs) throw new Error(T('Bootloader der Tastatur meldet sich nicht.'));
      await sleep(500);
    }
  }
  close() { try { if (this.xfer && this.xfer !== this.cmd) this.xfer.close(); } catch { } try { if (this.cmd) this.cmd.close(); } catch { } this.cmd = this.xfer = null; }
  _cmd(c, addr = 0) { this.cmd.sendFeatureReport([5, c, addr & 0xff, addr >> 8, 0, 0]); }
  async read(start, length, progress) {
    this._cmd(CMD.read, start);
    const out = [];
    for (let i = 0; i < length / PAGE; i++) {
      const r = Buffer.from(this.xfer.getFeatureReport(6, PAGE + 2));
      if (r.length < PAGE + 2 || r[1] !== 0x72) throw new Error(T('Lesen im Bootloader fehlgeschlagen'));
      out.push(r.subarray(2, PAGE + 2)); progress && progress(i + 1, length / PAGE);
    }
    return Buffer.concat(out);
  }
  async write(img, progress) {
    this._cmd(CMD.write, 0);
    for (let i = 0; i < FW / PAGE; i++) {
      const b = Buffer.alloc(PAGE + 2); b[0] = 6; b[1] = 0x77; img.copy(b, 2, i * PAGE, (i + 1) * PAGE);
      this.xfer.sendFeatureReport([...b]); progress && progress(i + 1, FW / PAGE);
    }
  }
  async erase() { this._cmd(CMD.erase); await sleep(2000); }
  enable() { this._cmd(CMD.enable); }
  async reboot() { try { this._cmd(CMD.reboot); } catch { /* Tastatur startet neu, Fehler ist normal */ } this.close(); await sleep(2000); }
}

// Liest den vollständigen Flash. enableFirst wie sinowisp, nicht im Notfall (gelöschte Firmware)
async function readFull(isp, progress, enableFirst = true) {
  if (enableFirst) isp.enable();
  return isp.read(0, TOTAL, progress);
}
// Schreibt die Firmware (ISP-Form, 0xF000 Byte), liest zurück, gibt sie erst danach frei
async function writeFirmware(isp, img, progress) {
  const fw = Buffer.from(img); fw[FW - 4] = fw[1]; fw[FW - 3] = fw[2]; // Startadresse der Firmware hinter die Freigabe-Marke
  await isp.erase();
  await isp.write(fw, (i, n) => progress && progress('write', i, n));
  const expect = Buffer.from(fw); expect[FW - 4] = 0; expect[FW - 3] = 0;
  const back = await isp.read(0, FW, (i, n) => progress && progress('verify', i, n));
  for (let i = 0; i < FW; i++) if (back[i] !== expect[i]) throw Object.assign(new Error(T('Zurücklesen weicht ab (Adresse {0}). Die Tastatur bleibt im Bootloader, die Firmware kann erneut geschrieben werden.', i.toString(16))), { code: 'VERIFY' });
  isp.enable();
}

module.exports = { Isp, identify, build, readFull, writeFirmware, fingerprint, FW, TOTAL, CODE, CODE_V1, CODE_AT, TABLE_PAGES, HOOK_AT, HOOK_NEW, HOOK_ORIG, KNOWN, ISP_VID, ISP_PIDS };
