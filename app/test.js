// Prüft die Umrechnungen ohne Tastatur (npm test)
const assert = require('assert'), fs = require('fs'), vm = require('vm'), L = require('./air96'), K = require('./ui/keys');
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
console.log('Alle Prüfungen bestanden');
