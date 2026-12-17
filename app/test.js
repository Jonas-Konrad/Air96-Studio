// Prüft die Umrechnungen ohne Tastatur (npm test)
const ISP = require('./isp'), assert = require('assert'), fs = require('fs'), vm = require('vm'), L = require('./air96'), K = require('./ui/keys');
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(__dirname + '/ui/data.js', 'utf8'), ctx);
const { LAYOUT, FACTORY } = JSON.parse(JSON.stringify(ctx.window));
assert.equal(LAYOUT.length, 100);
for (const f of FACTORY) {
  assert.equal(f.length, 256); assert.deepEqual(L.decodeKeymap(L.encodeKeymap(f)), f); assert.equal(L.validate('keymapMac', L.encodeKeymap(f)), null);
  for (const k of LAYOUT) for (const layer of ['base', 'fn']) { // jede Taste, jede Ebene: setzen, lesen, zurück
    const before = K.get(f, k[5], layer), m = K.set(f, k[5], layer, 0x0000080b);
    assert.equal(K.get(m, k[5], layer), 0x0000080b);
    assert.equal(K.get(m, k[5], layer === 'fn' ? 'base' : 'fn'), K.get(f, k[5], layer === 'fn' ? 'base' : 'fn'));
    for (const o of LAYOUT) if (o !== k) for (const l of ['base', 'fn']) assert.equal(K.get(m, o[5], l), K.get(f, o[5], l), `${k[0]} verändert ${o[0]}`);
    assert.deepEqual(K.set(m, k[5], layer, before), f);
  }
  let m = f, n = 0; const plain = LAYOUT.filter(k => K.slotOf(f, k[5]) < 0);
  try { for (const k of plain) { m = K.set(m, k[5], 'fn', 4); n++; } } catch { } assert.equal(n, 10);
}
const cfg = Buffer.alloc(254); for (const o of [6, 129, 252]) { cfg[o] = 0x5a; cfg[o + 1] = 0xa5; }
const c = L.encodeLight(cfg, 1, { effect: 3, params: { effect: 3, color: 2, speed: 1, brightness: 4 }, side: { effect: 5, color: 6, brightness: 5, speed: 2 } });
assert.equal(L.validate('config', c), null); const d = L.decodeConfig(c).profiles;
assert.deepEqual(d[1].side, { effect: 5, color: 6, brightness: 5, speed: 2 }); assert.deepEqual(d[1].effects[3], { color: 2, direction: 0, speed: 1, brightness: 4 });
assert.ok(c.subarray(0, 131).equals(cfg.subarray(0, 131))); assert.throws(() => L.encodeLight(cfg, 0, { side: { effect: 9 } }));
assert.ok(L.validate('config', Buffer.alloc(254))); assert.ok(L.validate('keymapWin', Buffer.alloc(1024)));
const kc = L.encodeKeyColors(Buffer.alloc(2048), 4, { 122: [1, 2, 3] }); assert.deepEqual(L.decodeKeyColors(kc)[4][122], [1, 2, 3]);
for (const mac of [true, false]) for (const de of [true, false]) for (const g of K.groups(mac, de)) for (const [n, v] of g.items) assert.ok(n && Number.isInteger(v) && !/NaN|undefined/.test(n) && (v & 0xff || v === 0 || v >>> 24), g.id + n);
// Übersetzung: jeder Text hat eine englische Fassung, Platzhalter stimmen, beide Sprachen bieten dieselben Codes
const T = require('./ui/i18n'), src = ['main.js', 'air96.js', 'isp.js', 'ui/app.js', 'ui/keys.js'].map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n'), html = fs.readFileSync(__dirname + '/ui/index.html', 'utf8');
const used = [...src.matchAll(/\bT\('([^']+)'/g)].concat([...html.matchAll(/data-[ia]="([^"]+)"/g)]).map(m => m[1]).filter(s => !['Tastatur'].includes(s));
for (const s of used) assert.ok(Object.hasOwn(T.EN, s), 'Übersetzung fehlt: ' + s);
for (const [de, en] of Object.entries(T.EN)) assert.deepEqual(de.match(/\{\d\}/g), en.match(/\{\d\}/g), de);
for (const mac of [true, false]) for (const de of [true, false]) {
  T.set('de'); const a = K.groups(mac, de); T.set('en'); const b = K.groups(mac, de);
  assert.deepEqual(a.map(g => g.items.map(i => i[1])), b.map(g => g.items.map(i => i[1])));
  if (de) for (const c of 'ÄÖÜß') assert.ok(b[0].items.some(i => i[0] === c), c);
  for (const g of b) if (!['zeichen', 'umlaute'].includes(g.id)) for (const [n] of g.items) assert.ok(!/[äöüßÄÖ]|Strg|Entf|Bild |Licht/.test(n.replace(/[^+⌘⇧⌃⌥]$/, '')), 'nicht übersetzt: ' + n);
}
// Deutsche Zeichen im US-Layout: Windows über AltGr (US-International), macOS über Option
const win = K.groups(false, false).find(g => g.id === 'umlaute').items, macG = K.groups(true, false).find(g => g.id === 'umlaute').items;
for (const c of 'äöüÄÖÜß€§°´²³µ') assert.ok(win.some(i => i[0] === c), 'Windows fehlt ' + c);
assert.equal(win.find(i => i[0] === 'ä')[1], 0x00004014); assert.equal(win.find(i => i[0] === 'Ä')[1], 0x00004214); assert.equal(win.find(i => i[0] === 'ß')[1], 0x00004016);
for (const [c, v] of win) { assert.equal(K.label(v, false, false), c); assert.equal(K.label(((v & ~0x4000) | 0x0500) >>> 0, false, false), c); }
for (const [c, v] of macG) assert.equal(K.label(v, true, false), c);
// Deutsches Layout: alle Zeichen mit Shift oder AltGr / Option
const dw = K.groups(false, true).find(g => g.id === 'umlaute').items, dm = K.groups(true, true).find(g => g.id === 'umlaute').items;
for (const c of '!"§$%&/()=?`°*\';:_>@€{[]}\\~|²³µ') assert.ok(dw.some(i => i[0] === c), 'Windows Deutsch fehlt ' + c);
for (const c of '!"§$%&/()=?`*\';:_@€{[]}\\|µ') assert.ok(dm.some(i => i[0] === c), 'Mac Deutsch fehlt ' + c);
assert.equal(dw.find(i => i[0] === '@')[1], 0x00004014); assert.equal(dw.find(i => i[0] === '"')[1], 0x0000021f); assert.equal(dm.find(i => i[0] === '@')[1], 0x0000040f);
for (const [c, v] of dw) assert.equal(K.label(v, false, true), c); for (const [c, v] of dm) assert.equal(K.label(v, true, true), c);
assert.equal(new Set(dw.map(i => i[1])).size, dw.length); assert.equal(new Set(dm.map(i => i[1])).size, dm.length);
assert.equal(K.label(0x00000514, false, true), '@'); assert.equal(K.label(0x00000514, false, false), 'ä');
assert.equal(new Set(win.map(i => i[1])).size, win.length);
// Shift-Ebene: Tabelle Mac 0-511 / Windows 512-1023, je 128 Einträge; gehört nicht zu den normalen Blöcken
assert.ok(L.LAYERS.every(n => !L.BLOCKS.includes(n) && L.CMD[n].cmd === 0x05)); assert.deepEqual(L.LAYERS.map(n => L.CMD[n].addr), [0xe8, 0xe4, 0xe0]);
assert.deepEqual(L.LAYERS.map(n => L.CMD[n].addr), ISP.TABLE_PAGES.layers.slice().reverse());
const st = [Array.from({ length: 128 }, (_, i) => i === 9 ? 0x1e : 0), Array.from({ length: 128 }, (_, i) => i === 8 ? 0x0220 : i)];
const sb = L.encodeShift(st); assert.equal(sb.length, 1024); assert.deepEqual(L.decodeShift(sb), st);
assert.equal(sb.readUInt32BE(9 * 4), 0x1e); assert.equal(sb.readUInt32BE(512 + 8 * 4), 0x0220);
assert.throws(() => L.encodeShift([[1], []]));
assert.ok(LAYOUT.every(k => k[5] < L.SHIFT_KEYS), 'Tastenindex passt nicht in die Shift-Tabelle');
// Installer: eingebauter Patch = firmware/patch.py, Prüfung lehnt Fremdes ab
try {
  const py = require('child_process').execFileSync('python3', ['-I', '-c', 'import sys; sys.path.insert(0, sys.argv[1]); import patch; print(patch.CODE.hex(), patch.HOOK)', __dirname + '/../firmware'], { encoding: 'utf8' }).trim().split(' ');
  assert.equal(py[0], ISP.CODE.toString('hex')); assert.equal(+py[1], ISP.CODE_AT);
} catch (e) { if (e.code !== 'ENOENT') throw e; console.log('(python3 fehlt, Patch-Vergleich übersprungen)'); }
assert.equal(ISP.identify(Buffer.alloc(0x10000)).ok, false); assert.equal(ISP.identify(Buffer.alloc(10)).ok, false);
assert.throws(() => ISP.build(Buffer.alloc(0x10000), 'shift'));
console.log('Alle Prüfungen bestanden');
