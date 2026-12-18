// Key codes: 4 bytes = type, (usage page high), modifiers, code
(function (root) {
  'use strict';
  const T = root.T || require('./i18n');
  const SLOT_BASE = 132, SLOT_FN = 180, SLOTS = 48, FREE_FROM = 37, FREE_TO = 46;
  const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const US = { 0x28: 'Enter', 0x29: 'Esc', 0x2a: '⌫', 0x2b: 'Tab', 0x2c: 'Space', 0x2d: '-', 0x2e: '=', 0x2f: '[', 0x30: ']', 0x31: '\\', 0x32: '#', 0x33: ';', 0x34: '\'', 0x35: '`', 0x36: ',', 0x37: '.', 0x38: '/', 0x39: 'Caps Lock',
    0x46: 'PrtSc', 0x47: 'ScrLk', 0x48: 'Pause', 0x49: 'Ins', 0x4a: 'Home', 0x4b: 'PgUp', 0x4c: 'Del', 0x4d: 'End', 0x4e: 'PgDn', 0x4f: '→', 0x50: '←', 0x51: '↓', 0x52: '↑',
    0x53: 'Num', 0x54: 'Num /', 0x55: 'Num *', 0x56: 'Num −', 0x57: 'Num +', 0x58: 'Num Enter', 0x62: 'Num 0', 0x63: 'Num .', 0x64: '< >', 0x65: 'Menu', 0x67: 'Num =', 0x85: 'Num ,', 0x87: 'Intl 1', 0x88: 'Intl 2' };
  letters.forEach((c, i) => { US[4 + i] = c.toUpperCase(); });
  for (let i = 1; i <= 9; i++) { US[0x1d + i] = String(i); US[0x58 + i] = 'Num ' + i; }
  US[0x27] = '0';
  for (let i = 1; i <= 12; i++) { US[0x39 + i] = 'F' + i; US[0x67 + i] = 'F' + (12 + i); }
  const DE = { ...US, 0x1c: 'Z', 0x1d: 'Y', 0x2d: 'ß', 0x2e: '´', 0x2f: 'Ü', 0x30: '+', 0x31: '#', 0x33: 'Ö', 0x34: 'Ä', 0x35: '^', 0x38: '-', 0x63: 'Num ,', 0x64: '<' };
  const DE_MACKEYS = { ...DE, 0x35: '<', 0x64: '^' }; // macOS swaps these two keys on ISO keyboards
  const keyNames = (mac, de) => de ? (mac ? DE_MACKEYS : DE) : US;
  const MODS_MAC = { e0: '⌃ Ctrl', e1: '⇧ Shift', e2: '⌥ Option', e3: '⌘ Cmd', e4: '⌃ Ctrl R', e5: '⇧ Shift R', e6: '⌥ Option R', e7: '⌘ Cmd R' };
  const MODS_WIN = { e0: 'Ctrl', e1: 'Shift', e2: 'Alt', e3: 'Win', e4: 'Ctrl R', e5: 'Shift R', e6: 'Alt R', e7: 'Win R' };
  const COMBO_MAC = ['⌃', '⇧', '⌥', '⌘', '⌃', '⇧', '⌥', '⌘'], COMBO_WIN = ['Ctrl+', 'Shift+', 'Alt+', 'Win+', 'Ctrl+', 'Shift+', 'Alt R+', 'Win+'];
  const MEDIA = { 0xcd: 'Play / Pause', 0xb6: 'Previous track', 0xb5: 'Next track', 0xb7: 'Stop', 0xe2: 'Mute', 0xea: 'Volume down', 0xe9: 'Volume up', 0x6f: 'Screen dimmer', 0x70: 'Screen brighter', 0xcf: 'Dictate',
    0x183: 'Media player', 0x18a: 'Email', 0x192: 'Calculator', 0x194: 'File manager', 0x221: 'Web search', 0x223: 'Home page', 0x224: 'Browser back', 0x225: 'Browser forward', 0x227: 'Reload', 0x22a: 'Favorites' };
  const MOUSE = { 0xf0: 'Left click', 0xf1: 'Right click', 0xf2: 'Middle click', 0xf3: 'Mouse back', 0xf4: 'Mouse forward' };
  const SPECIAL = { 0x20000000: 'Fn', 0x0c000100: 'Light brighter', 0x0c000200: 'Light dimmer', 0x0b000300: 'Light effect', 0x12000300: 'Light color', 0x0d000100: 'Light speed +', 0x0d000200: 'Light speed −',
    0x0e00000c: 'Bluetooth 1', 0x0e00000d: 'Bluetooth 2', 0x0e00000e: 'Bluetooth 3', 0x0e00000f: '2.4 GHz', 0x0e000012: 'Show battery', 0x0e000013: 'Battery always on', 0x0e000017: 'Search (Mac)', 0x0e000001: 'Lock Win key',
    0x0e000011: 'Internal 11', 0x0e000014: 'Sleep off (with X)', 0x0e000015: 'Sleep on (with X)', 0x0e000016: 'Toggle F keys (with X)', 0x0e000018: 'Internal 18' };

  // German characters for the US layout: Windows needs "US-International" (AltGr), macOS the "U.S." or "ABC" layout (Option).
  // Value = type 0, modifiers, HID code. Modifier bits: 0x02 Shift, 0x04 Alt/Option, 0x40 AltGr (right Alt).
  const cmb = (mods, code) => ((mods << 8) | code) >>> 0;
  const GERMAN_WIN = [['ä', cmb(0x40, 0x14)], ['ö', cmb(0x40, 0x13)], ['ü', cmb(0x40, 0x1c)], ['Ä', cmb(0x42, 0x14)], ['Ö', cmb(0x42, 0x13)], ['Ü', cmb(0x42, 0x1c)], ['ß', cmb(0x40, 0x16)],
    ['€', cmb(0x40, 0x22)], ['§', cmb(0x42, 0x16)], ['°', cmb(0x42, 0x33)], ['´', cmb(0x40, 0x34)], ['²', cmb(0x40, 0x1f)], ['³', cmb(0x40, 0x20)], ['µ', cmb(0x40, 0x10)]];
  const GERMAN_MAC = [['ß', cmb(0x04, 0x16)], ['€', cmb(0x06, 0x1f)], ['§', cmb(0x04, 0x23)], ['°', cmb(0x06, 0x25)], ['µ', cmb(0x04, 0x10)]];
  // German layout: characters that need Shift, AltGr (Windows) or Option (macOS) there
  const SHIFT_DE = [['!', 0x1e], ['"', 0x1f], ['§', 0x20], ['$', 0x21], ['%', 0x22], ['&', 0x23], ['/', 0x24], ['(', 0x25], [')', 0x26], ['=', 0x27], ['?', 0x2d], ['`', 0x2e], ['*', 0x30], ['\'', 0x31], [';', 0x36], [':', 0x37], ['_', 0x38]];
  const SHIFT_DE_WIN = [['°', 0x35], ['>', 0x64]]; // on the Mac, ^ and < > sit on swapped codes (see DE_MACKEYS)
  // US layout: characters that need Shift
  const SHIFT_US = [['!', 0x1e], ['@', 0x1f], ['#', 0x20], ['$', 0x21], ['%', 0x22], ['^', 0x23], ['&', 0x24], ['*', 0x25], ['(', 0x26], [')', 0x27], ['_', 0x2d], ['+', 0x2e], ['{', 0x2f], ['}', 0x30], ['|', 0x31], [':', 0x33], ['"', 0x34], ['~', 0x35], ['<', 0x36], ['>', 0x37], ['?', 0x38]].map(([c, k]) => [c, cmb(0x02, k)]);
  const DE_WIN = [...SHIFT_DE, ...SHIFT_DE_WIN].map(([c, k]) => [c, cmb(0x02, k)]).concat([['@', 0x14], ['€', 0x08], ['{', 0x24], ['[', 0x25], [']', 0x26], ['}', 0x27], ['\\', 0x2d], ['~', 0x30], ['|', 0x64], ['²', 0x1f], ['³', 0x20], ['µ', 0x10]].map(([c, k]) => [c, cmb(0x40, k)]));
  const DE_MAC = SHIFT_DE.concat([['>', 0x35], ['°', 0x64]]).map(([c, k]) => [c, cmb(0x02, k)]).concat([['@', 0x0f], ['€', 0x08], ['[', 0x22], [']', 0x23], ['|', 0x24], ['{', 0x25], ['}', 0x26], ['µ', 0x10]].map(([c, k]) => [c, cmb(0x04, k)]), [['\\', cmb(0x06, 0x24)]]);
  // Ctrl+Alt acts like AltGr on Windows, keys set up that way show the character too
  const withCtrlAlt = list => Object.fromEntries(list.flatMap(([c, v]) => [[v, c]].concat(v & 0x4000 ? [[((v & ~0x4000) | 0x0500) >>> 0, c]] : [])));
  const GERMAN_LABEL = { win: withCtrlAlt(GERMAN_WIN), mac: Object.fromEntries(GERMAN_MAC.map(([c, v]) => [v, c])), dewin: withCtrlAlt(DE_WIN), demac: Object.fromEntries(DE_MAC.map(([c, v]) => [v, c])) };
  SHIFT_US.forEach(([c, v]) => { GERMAN_LABEL.win[v] = GERMAN_LABEL.win[v] || c; GERMAN_LABEL.mac[v] = GERMAN_LABEL.mac[v] || c; });
  const type = v => v >>> 24;
  function label(v, mac, de) {
    v >>>= 0;
    if (!v) return T('No function');
    if (SPECIAL[v]) return T(SPECIAL[v]);
    const extra = GERMAN_LABEL[(de ? 'de' : '') + (mac ? 'mac' : 'win')][v]; if (extra) return extra;
    const code = v & 0xff, mods = (v >>> 8) & 0xff;
    const M = mac ? MODS_MAC : MODS_WIN;
    if ((type(v) === 6 || type(v) === 0) && code >= 0xe0 && code <= 0xe7 && !mods) return T(M[code.toString(16)]);
    if (type(v) === 0 && !((v >>> 16) & 0xff)) {
      const k = T(keyNames(mac, de)[code] || '') || (code ? 'Code ' + code.toString(16) : '');
      const c = mac ? COMBO_MAC : COMBO_WIN;
      return c.filter((_, i) => mods >> i & 1).map(x => T(x)).join('') + k;
    }
    if (type(v) === 4) return MEDIA[v & 0xffff] ? T(MEDIA[v & 0xffff]) : T('Media {0}', (v & 0xffff).toString(16));
    if (type(v) === 7) return MOUSE[code] ? T(MOUSE[code]) : T('Mouse {0}', code.toString(16));
    return 'Code ' + v.toString(16).padStart(8, '0');
  }
  // Keys of type 02 refer to a pair of normal and Fn assignments
  function slotOf(map, idx) { const v = map[idx]; const n = v & 0xff; return type(v) === 2 && n < SLOTS ? n : -1; }
  function get(map, idx, layer) {
    const n = slotOf(map, idx);
    if (n < 0) return layer === 'fn' ? null : map[idx];
    return map[(layer === 'fn' ? SLOT_FN : SLOT_BASE) + n];
  }
  function set(map, idx, layer, value) {
    const m = map.slice(); let n = slotOf(m, idx);
    if (layer !== 'fn') { m[n < 0 ? idx : SLOT_BASE + n] = value >>> 0; return m; }
    if (n < 0) {
      if (value === null) return m;
      n = freeSlot(m);
      if (n < 0) throw new Error(T('All 10 free Fn slots are in use.'));
      m[SLOT_BASE + n] = m[idx]; m[idx] = (0x02000000 | n) >>> 0;
    }
    if (value === null && n >= FREE_FROM && n <= FREE_TO) { // free a slot we created ourselves
      m[idx] = m[SLOT_BASE + n]; m[SLOT_BASE + n] = 0; m[SLOT_FN + n] = 0; return m;
    }
    m[SLOT_FN + n] = (value || 0) >>> 0;
    return m;
  }
  function freeSlot(m) {
    for (let n = FREE_FROM; n <= FREE_TO; n++) {
      let used = m[SLOT_BASE + n] || m[SLOT_FN + n];
      for (let i = 0; i < SLOT_BASE && !used; i++) used = slotOf(m, i) === n;
      if (!used) return n;
    }
    return -1;
  }
  // Physical key -> HID code, for "Press a key"
  const CODES = { Enter: 0x28, Escape: 0x29, Backspace: 0x2a, Tab: 0x2b, Space: 0x2c, Minus: 0x2d, Equal: 0x2e, BracketLeft: 0x2f, BracketRight: 0x30, Backslash: 0x31, Semicolon: 0x33, Quote: 0x34, Backquote: 0x35, Comma: 0x36, Period: 0x37, Slash: 0x38, CapsLock: 0x39,
    PrintScreen: 0x46, ScrollLock: 0x47, Pause: 0x48, Insert: 0x49, Home: 0x4a, PageUp: 0x4b, Delete: 0x4c, End: 0x4d, PageDown: 0x4e, ArrowRight: 0x4f, ArrowLeft: 0x50, ArrowDown: 0x51, ArrowUp: 0x52,
    NumLock: 0x53, NumpadDivide: 0x54, NumpadMultiply: 0x55, NumpadSubtract: 0x56, NumpadAdd: 0x57, NumpadEnter: 0x58, NumpadDecimal: 0x63, Numpad0: 0x62, Digit0: 0x27, IntlBackslash: 0x64, ContextMenu: 0x65 };
  letters.forEach((c, i) => { CODES['Key' + c.toUpperCase()] = 4 + i; });
  for (let i = 1; i <= 9; i++) { CODES['Digit' + i] = 0x1d + i; CODES['Numpad' + i] = 0x58 + i; }
  for (let i = 1; i <= 12; i++) { CODES['F' + i] = 0x39 + i; CODES['F' + (i + 12)] = 0x67 + i; }
  const MODCODES = { ControlLeft: 0xe0, ShiftLeft: 0xe1, AltLeft: 0xe2, MetaLeft: 0xe3, ControlRight: 0xe4, ShiftRight: 0xe5, AltRight: 0xe6, MetaRight: 0xe7 };

  // Symbols in keyboard order, so related characters sit next to each other
  const ORDER_DE = '^°!"§$%&/()=?´`+*~#\'-_.:,;<>|@€{[]}\\²³µ', ORDER_US = '`~!@#$%^&*()-_=+[{]}\\|;:\'",<.>/?';
  const byOrder = (items, order) => items.slice().sort((a, b) => (order.indexOf(a[0]) + 1 || 99) - (order.indexOf(b[0]) + 1 || 99));
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  function groups(mac, de) {
    const K = keyNames(mac, de), ch = c => +Object.keys(K).find(k => K[k] === c); // character -> code in the chosen layout
    const combo = (mods, code) => ((mods << 8) | code) >>> 0;
    const main = mac ? 8 : 1;
    const common = [['Copy', combo(main, ch('C'))], ['Paste', combo(main, ch('V'))], ['Cut', combo(main, ch('X'))], ['Undo', combo(main, ch('Z'))], ['Redo', mac ? combo(10, ch('Z')) : combo(1, ch('Y'))], ['Select all', combo(main, ch('A'))], ['Save', combo(main, ch('S'))], ['Find', combo(main, ch('F'))], ['Print', combo(main, ch('P'))], ['New tab', combo(main, ch('T'))], ['Close tab', combo(main, ch('W'))]];
    const sys = mac
      ? [['Capture area', combo(10, ch('4'))], ['Capture to clipboard', combo(11, ch('4'))], ['Capture menu', combo(10, ch('5'))], ['Spotlight', combo(8, 0x2c)], ['Lock screen', combo(9, ch('Q'))], ['Mission Control', combo(1, 0x52)], ['App switcher', combo(8, 0x2b)], ['Emoji', combo(9, 0x2c)], ['Quit app', combo(8, ch('Q'))]]
      : [['Capture area', combo(10, ch('S'))], ['Lock screen', combo(8, ch('L'))], ['Clipboard history', combo(8, ch('V'))], ['Show desktop', combo(8, ch('D'))], ['Explorer', combo(8, ch('E'))], ['Task view', combo(8, 0x2b)], ['Emoji', combo(8, ch('.'))], ['Close window', combo(4, 0x3d)], ['Task Manager', combo(3, 0x29)]];
    const l = (codes, t = 0) => codes.map(c => { const v = ((t << 24) | c) >>> 0; return [label(v, mac, de), v]; });
    return [
      { id: 'letters', name: T('Letters & digits'), items: l([...range(0x04, 0x1d)].sort((a, b) => K[a] < K[b] ? -1 : 1).concat(de ? [0x34, 0x33, 0x2f, 0x2d] : [], range(0x1e, 0x27))) },
      { id: 'symbols', name: T('Symbols'), items: byOrder(l(de ? [0x36, 0x37, 0x38, 0x30, 0x31, 0x35, 0x2e, 0x64] : [0x36, 0x37, 0x38, 0x33, 0x34, 0x2d, 0x2e, 0x2f, 0x30, 0x31, 0x35]).concat(de ? (mac ? DE_MAC : DE_WIN) : SHIFT_US), de ? ORDER_DE : ORDER_US) },
      ...(de ? [] : [{ id: 'intl', name: T('German'), items: mac ? GERMAN_MAC : GERMAN_WIN }]),
      { id: 'control', name: T('Control'), items: l([0x29, 0x2b, 0x28, 0x2a, 0x2c, 0x4c, 0x49, 0x4a, 0x4d, 0x4b, 0x4e, 0x50, 0x51, 0x52, 0x4f, 0x39, 0x46, 0x47, 0x48, 0x65]).concat(l(range(0xe0, 0xe7), 6), [['Fn', 0x20000000]]) },
      { id: 'f', name: T('F keys'), items: l([...range(0x3a, 0x45), ...range(0x68, 0x73)]) },
      { id: 'num', name: T('Numpad'), items: l([...range(0x59, 0x62), 0x63, ...(de ? [] : [0x85]), 0x54, 0x55, 0x56, 0x57, 0x58, 0x53, 0x67]) },
      { id: 'shortcuts', name: T('Shortcuts'), combo: true, items: common.concat(sys).map(([n, v]) => [T(n), v]) },
      { id: 'media', name: T('Media'), items: l(Object.keys(MEDIA).map(Number), 4) },
      { id: 'mouse', name: T('Mouse'), items: l(Object.keys(MOUSE).map(Number), 7) },
      { id: 'keyboard', name: T('Keyboard'), items: [0x0c000100, 0x0c000200, 0x0b000300, 0x12000300, 0x0e00000c, 0x0e00000d, 0x0e00000e, 0x0e00000f, 0x0e000012].map(v => [T(SPECIAL[v]), v]).concat([[T('No function'), 0]]) },
    ];
  }
  root.Keys = { label, get, set, slotOf, freeSlot, groups, CODES, MODCODES };
  if (typeof module !== 'undefined') module.exports = root.Keys;
})(typeof window !== 'undefined' ? window : globalThis);
