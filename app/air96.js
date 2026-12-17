'use strict';
// USB-Protokoll der NuPhy Air96 V1 (VID 05AC / PID 024F, "BY Tech", Firmware 1.07).
// Alles wird im Flash der Tastatur gespeichert und gilt an jedem Rechner.
const HID = require('node-hid'), T = require('./ui/i18n');
const VID = 0x05ac, PID = 0x024f, NAME = /air96/i;

const CMD = { // Lesen = Report 5 + Befehl|0x80, Schreiben = Report 6 + Befehl
  config: { cmd: 0x03, addr: 0xb6, size: 254 },
  palette: { cmd: 0x08, addr: 0xb8, size: 1024 },
  keymapMac: { cmd: 0x04, addr: 0xd4, size: 1024 },
  keymapWin: { cmd: 0x04, addr: 0xd8, size: 1024 },
  keycolorsA: { cmd: 0x09, addr: 0xbc, size: 1024 },
  keycolorsB: { cmd: 0x09, addr: 0xc0, size: 1024 },
  // nur mit erweiterter Firmware (siehe firmware/): Makroseiten als Ebenen-Tabellen
  shift: { cmd: 0x05, addr: 0xe8, size: 1024 },
  alt: { cmd: 0x05, addr: 0xe4, size: 1024 },
  altgr: { cmd: 0x05, addr: 0xe0, size: 1024 },
};
const LAYERS = ['shift', 'alt', 'altgr'];
const BLOCKS = Object.keys(CMD).filter(n => !LAYERS.includes(n));
// Erkennung der erweiterten Firmware: Einhängepunkt 0x67D9 = LCALL D180 und Anfang des Patch-Codes bei 0xD180
const SHIFT_HOOK = [0x12, 0xd1, 0x80], SIGS = { 1: Buffer.from('900d91e0645a7008900d92e064c36014', 'hex'), 2: Buffer.from('900db5e0645a7008900db6e064c46014', 'hex') };
const LAYERS_OF = { 0: [], 1: ['shift'], 2: LAYERS };
const SHIFT_KEYS = 128; // Mac: Bytes 0-511, Windows: 512-1023, je 4 Byte wie die Belegung
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Aufbau "config": 8 Byte global, danach je 123 Byte Profil 0 (Mac) und Profil 1 (Windows)
const PROFILE_SIZE = 123;
const profileBase = p => 8 + p * PROFILE_SIZE;
const F = { customFlag: 4, effect: 5, customGroup: 6, sideEffect: 14, sideColor: 15, sideBrightness: 18, sideSpeed: 19, effects: 22 };
const MAX_HW_EFFECT = 29; // so viele Paare (Farbe, Tempo/Helligkeit) liegen im Profil
const GROUP_BASE = 0x20, GROUPS = 5, GROUP_SIZE = 378, CHANNEL = 126;
const paletteOffset = (p, hw, slot) => p * 504 + hw * 21 + slot * 3;

function validate(name, data) {
  if (data.length !== CMD[name].size) return T('falsche Länge');
  if (name === 'config') {
    for (const o of [6, 8 + 121, 8 + PROFILE_SIZE + 121]) if (data[o] !== 0x5a || data[o + 1] !== 0xa5) return T('Prüfmarke fehlt');
  }
  if (name.startsWith('keymap')) {
    let n = 0; for (let i = 0; i < 132; i++) if (data.readUInt32BE(i * 4)) n++;
    if (n < 60) return T('Belegung fast leer');
  }
  return null;
}

function find() {
  const all = HID.devices().filter(d => d.vendorId === VID && d.productId === PID);
  const ours = all.filter(d => NAME.test(d.product || ''));
  if (!ours.length) return { found: false, other: all.length ? (all[0].product || T('unbekannte Tastatur')) : null };
  const vendor = ours.filter(d => d.usagePage === 0xff00);
  // Windows legt je Report-Sammlung ein eigenes Gerät an (Col05 = Befehle, Col06 = Daten)
  const col = n => vendor.find(d => new RegExp('col0?' + n + '(?![0-9])', 'i').test(d.path));
  const win = process.platform === 'win32';
  const request = win ? col(5) : vendor[0], data = win ? col(6) : vendor[0];
  if (!request || !data) return { found: false, other: ours[0].product };
  return { found: true, request: request.path, data: data.path, product: ours[0].product, firmware: ours[0].release };
}

class Air96 {
  constructor() { this.queue = Promise.resolve(); }
  info() { return find(); }

  // Immer nur ein Vorgang gleichzeitig
  run(fn) {
    const p = this.queue.then(async () => {
      const dev = find();
      if (!dev.found) throw new Error(T('Keine Air96 per USB-Kabel gefunden.'));
      let req, dat;
      try {
        req = new HID.HID(dev.request, { nonExclusive: true });
        dat = dev.data === dev.request ? req : new HID.HID(dev.data, { nonExclusive: true });
      } catch (e) { if (req) req.close(); throw Object.assign(new Error(T('Tastatur lässt sich nicht öffnen: {0}', e.message)), { code: 'ZUGRIFF' }); }
      try { return await fn({ req, dat }); } finally { if (dat !== req) dat.close(); req.close(); }
    });
    this.queue = p.catch(() => {});
    return p;
  }

  async _readOnce(h, name) {
    const c = CMD[name];
    h.req.sendFeatureReport([5, c.cmd | 0x80, c.addr, 0, 0, 0]);
    await sleep(20);
    const r = Buffer.from(h.dat.getFeatureReport(6, 1032));
    // Adresse mitprüfen, sonst verwechselt ein gleichzeitig zugreifendes Programm Mac- und Windows-Belegung (Licht-Blöcke melden 0)
    const wantAddr = name === 'config' || name.startsWith('keymap') ? c.addr : 0;
    if (r[0] !== 6 || r[1] !== (c.cmd | 0x80) || r[2] !== wantAddr) throw new Error(T('unerwartete Antwort'));
    return Buffer.from(r.subarray(8, 8 + c.size));
  }
  // Beim Speichern liefert die Tastatur kurz halbe Daten: erst zwei gleiche, gültige Antworten zählen.
  async _read(h, name) {
    let prev = null, why = '';
    for (let i = 0; i < 14; i++) {
      try {
        const d = await this._readOnce(h, name);
        why = validate(name, d);
        if (!why && prev && prev.equals(d)) return d;
        prev = why ? null : d;
      } catch (e) { why = e.message; prev = null; }
      await sleep(i < 4 ? 40 : 150);
    }
    throw new Error(T('Lesen fehlgeschlagen ({0}: {1})', name, why || T('Daten nicht stabil')));
  }
  async _code(h, page) { // liest 1 KB Firmware ab page*256 (nur lesend)
    h.req.sendFeatureReport([5, 0x84, page, 0, 0, 0]);
    await sleep(20);
    const r = Buffer.from(h.dat.getFeatureReport(6, 1032));
    if (r[0] !== 6 || r[1] !== 0x84 || r[2] !== page) throw new Error(T('unerwartete Antwort'));
    return r.subarray(8, 1032);
  }
  async _patch(h) { // 0 = Original, 1 = nur Shift, 2 = Shift, Alt, AltGr
    for (let i = 0; i < 3; i++) {
      try {
        const a = await this._code(h, 0x67), b = await this._code(h, 0xd1);
        if (!a.subarray(0xd9, 0xdc).equals(Buffer.from(SHIFT_HOOK))) return 0;
        for (const [v, sig] of Object.entries(SIGS)) if (b.subarray(0x80, 0x90).equals(sig)) return +v;
        return 0;
      } catch { await sleep(100); }
    }
    return 0;
  }
  async _write(h, name, data) {
    const bad = validate(name, data);
    if (bad) throw new Error(T('Schreiben abgebrochen ({0}: {1})', name, bad));
    const c = CMD[name];
    const out = Buffer.alloc(1032);
    out[0] = 6; out[1] = c.cmd; out[2] = c.addr;
    if (name !== 'config') out[4] = 0x40;
    data.copy(out, 8);
    let last = '';
    for (let i = 0; i < 3; i++) {
      try { h.dat.sendFeatureReport([...out]); } catch (e) { last = e.message; await sleep(200); continue; }
      await sleep(250);
      const back = await this._read(h, name);
      if (back.equals(data)) return;
      last = T('Rücklesen weicht ab');
    }
    throw new Error(T('Schreiben fehlgeschlagen ({0}: {1})', name, last));
  }

  readAll() {
    return this.run(async h => { const o = {}; for (const n of BLOCKS) o[n] = await this._read(h, n); o.patch = await this._patch(h); for (const n of LAYERS_OF[o.patch]) o[n] = await this._read(h, n); return o; });
  }
  // Schreibt nur Blöcke, die sich wirklich unterscheiden; liefert deren Namen
  writeBlocks(blocks) {
    return this.run(async h => {
      const done = [];
      const have = LAYERS_OF[await this._patch(h)];
      for (const n of LAYERS) if (blocks[n] && !have.includes(n)) throw new Error(T('Die Firmware der Tastatur kennt diese Ebene nicht. Es wurde nichts geschrieben.'));
      for (const n of [...BLOCKS, ...LAYERS]) {
        if (!blocks[n]) continue;
        const cur = await this._read(h, n);
        if (cur.equals(blocks[n])) continue;
        await this._write(h, n, blocks[n]); done.push(n);
      }
      return done;
    });
  }
  // Ändert Licht-Einstellungen auf Basis des aktuellen Stands der Tastatur
  setLight(p, s) {
    return this.run(async h => {
      if (s.keyColors || s.paletteColor) {
        if (s.paletteColor) {
          const pal = await this._read(h, 'palette'), n = Buffer.from(pal);
          Buffer.from(s.paletteColor.rgb).copy(n, paletteOffset(p, s.paletteColor.effect, s.paletteColor.slot));
          if (!n.equals(pal)) await this._write(h, 'palette', n);
        }
        if (s.keyColors) {
          const a = await this._read(h, 'keycolorsA'), b = await this._read(h, 'keycolorsB');
          const n = encodeKeyColors(Buffer.concat([a, b]), s.keyColors.group, s.keyColors.colors);
          const na = n.subarray(0, 1024), nb = n.subarray(1024);
          if (!na.equals(a)) await this._write(h, 'keycolorsA', na);
          if (!nb.equals(b)) await this._write(h, 'keycolorsB', nb);
        }
      }
      const cfg = await this._read(h, 'config'), n = encodeLight(cfg, p, s);
      if (!n.equals(cfg)) await this._write(h, 'config', n);
      return decodeConfig(n);
    });
  }
}

function decodeConfig(c) {
  const prof = p => {
    const b = profileBase(p), effects = [null];
    for (let hw = 1; hw <= MAX_HW_EFFECT; hw++) {
      const o = b + F.effects + (hw - 1) * 2;
      effects.push({ color: c[o] & 15, direction: c[o] >> 4, speed: c[o + 1] >> 4, brightness: c[o + 1] & 15 });
    }
    return {
      custom: c[b + F.customFlag] === 1, effect: c[b + F.effect], group: Math.min(GROUPS - 1, Math.max(0, c[b + F.customGroup] - GROUP_BASE)), effects,
      side: { effect: c[b + F.sideEffect], color: c[b + F.sideColor], brightness: c[b + F.sideBrightness], speed: c[b + F.sideSpeed] },
    };
  };
  return { active: c[0] === 1 ? 1 : 0, profiles: [prof(0), prof(1)] };
}
const int = (v, min, max, what) => { if (!Number.isInteger(v) || v < min || v > max) throw new Error(T('Ungültiger Wert: {0}', T(what))); return v; };

function encodeLight(cfg, p, s) {
  const c = Buffer.from(cfg), b = profileBase(int(p, 0, 1, 'Profil'));
  if (s.custom !== undefined) c[b + F.customFlag] = s.custom ? 1 : 0;
  if (s.group !== undefined) c[b + F.customGroup] = GROUP_BASE + int(s.group, 0, GROUPS - 1, 'Farbsatz');
  if (s.effect !== undefined) c[b + F.effect] = int(s.effect, 0, MAX_HW_EFFECT, 'Effekt');
  if (s.params) {
    const o = b + F.effects + (int(s.params.effect, 1, MAX_HW_EFFECT, 'Effekt') - 1) * 2, q = s.params;
    if (q.color !== undefined) c[o] = (c[o] & 0xf0) | int(q.color, 0, 7, 'Farbe');
    if (q.speed !== undefined) c[o + 1] = (c[o + 1] & 0x0f) | (int(q.speed, 0, 4, 'Tempo') << 4);
    if (q.brightness !== undefined) c[o + 1] = (c[o + 1] & 0xf0) | int(q.brightness, 0, 4, 'Helligkeit');
  }
  if (s.side) {
    const q = s.side;
    if (q.effect !== undefined) c[b + F.sideEffect] = int(q.effect, 0, 5, 'Streifen-Effekt');
    if (q.color !== undefined) c[b + F.sideColor] = int(q.color, 0, 6, 'Streifen-Farbe');
    if (q.brightness !== undefined) c[b + F.sideBrightness] = int(q.brightness, 0, 5, 'Streifen-Helligkeit');
    if (q.speed !== undefined) c[b + F.sideSpeed] = int(q.speed, 0, 5, 'Streifen-Tempo');
  }
  return c;
}
function decodePalette(pal) {
  return [0, 1].map(p => Array.from({ length: 24 }, (_, hw) => Array.from({ length: 7 }, (_, s) => { const o = paletteOffset(p, hw, s); return [pal[o], pal[o + 1], pal[o + 2]]; })));
}
function decodeKeyColors(buf) {
  return Array.from({ length: GROUPS }, (_, g) => Array.from({ length: CHANNEL }, (_, i) => [0, 1, 2].map(c => buf[g * GROUP_SIZE + c * CHANNEL + i])));
}
function encodeKeyColors(buf, g, colors) {
  const n = Buffer.from(buf); int(g, 0, GROUPS - 1, 'Farbsatz');
  for (const [led, rgb] of Object.entries(colors)) { int(+led, 0, CHANNEL - 1, 'LED'); rgb.forEach((v, c) => { n[g * GROUP_SIZE + c * CHANNEL + +led] = int(v, 0, 255, 'Farbwert'); }); }
  return n;
}
const decodeShift = b => [0, 1].map(p => Array.from({ length: SHIFT_KEYS }, (_, i) => b.readUInt32BE((p * SHIFT_KEYS + i) * 4))); // gilt für alle Ebenen-Tabellen
const encodeShift = t => { const b = Buffer.alloc(1024); t.forEach((a, p) => { if (a.length !== SHIFT_KEYS) throw new Error(T('Ungültige Belegung.')); a.forEach((v, i) => b.writeUInt32BE(v >>> 0, (p * SHIFT_KEYS + i) * 4)); }); return b; };
const decodeKeymap = b => Array.from({ length: 256 }, (_, i) => b.readUInt32BE(i * 4));
const encodeKeymap = a => { const b = Buffer.alloc(1024); a.forEach((v, i) => b.writeUInt32BE(v >>> 0, i * 4)); return b; };

module.exports = { Air96, BLOCKS, CMD, validate, decodeConfig, encodeLight, decodePalette, decodeKeyColors, encodeKeyColors, decodeKeymap, encodeKeymap, decodeShift, encodeShift, SHIFT_KEYS, LAYERS, LAYERS_OF };
