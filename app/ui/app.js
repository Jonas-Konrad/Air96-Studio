'use strict';
const $ = s => document.querySelector(s), api = window.air96;
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
const pressed = (b, on) => b.setAttribute('aria-pressed', !!on);
const S = { online: false, busy: false, dev: null, maps: null, profile: 0, tab: 'keys', sel: null, layer: 'base', group: 'zeichen', mods: 0, capture: false, german: navigator.language.startsWith('de'), paint: '#ff3b1f', slot: 0 };
try { const g = localStorage.getItem('german'); if (g) S.german = g === '1'; T.set(localStorage.getItem('lang')); } catch { }
api.setLang(T.lang());

// Name, Nummer in der Tastatur, Tempo, Helligkeit, Farbe einstellbar (aus der NuPhy-Treiberkonfiguration der Air96)
const EFFECTS = [['Aus', 0, 0, 0, 0], ['Dauerlicht', 1, 0, 1, 1], ['Atmend', 3, 1, 1, 1], ['Regenbogenrad', 2, 1, 1, 0], ['Regenbogen-Roulette', 13, 1, 1, 1], ['Wegblitzen', 19, 1, 1, 1], ['Wellenringe', 20, 1, 1, 1], ['Sternenfunkeln', 16, 1, 1, 1], ['Neonstrom', 7, 1, 1, 1], ['Reaktion auf Tasten', 17, 1, 1, 1], ['Sinuswelle', 12, 1, 1, 1], ['Windmühle', 28, 1, 1, 0], ['Bunter Wasserfall', 30, 1, 1, 0], ['Blüte', 14, 1, 1, 0]].filter(e => e[1] <= 29);
const SIDE_EFFECTS = [['Aus', 0], ['Regenbogen', 1], ['Farbzyklus', 2], ['Einfarbig', 3], ['Atmend', 4], ['Farbe läuft', 5]];
const SIDE_COLORS = [['Rot', '#ff0000'], ['Grün', '#00e000'], ['Blau', '#1030ff'], ['Gelb', '#ffe000'], ['Pink', '#ff00d0'], ['Hellblau', '#00d8ff'], ['Orange', '#ff7a00']];
const LAYOUT_HINT = 'Muss zum Tastaturlayout passen, das in macOS oder Windows eingestellt ist. Für Ä, Ö, Ü und ß „Deutsch“ wählen. Die Programmsprache spielt dafür keine Rolle.';
const UMLAUT_HINT_WIN = 'Für das US-Layout: In Windows das Tastaturlayout „US-International“ einstellen. Die Zeichen kommen dann über AltGr, z. B. ä = AltGr+Q. Mit gedrückter Shift-Taste entstehen auch die Großbuchstaben.';
const UMLAUT_HINT_MAC = 'Für das Layout „US“ oder „ABC“ in macOS. Ä, Ö und Ü brauchen dort zwei Anschläge (Option+U, dann der Buchstabe) und lassen sich deshalb nicht auf eine Taste legen.';
const DE_HINT = 'Zeichen, für die man auf der deutschen Tastatur Shift oder AltGr (Mac: Option) braucht. Sie liegen dann ohne Zusatztaste auf einer Taste, z. B. Fn+Q = @.';
const PRINT = { Backspace: '⌫', Enter: 'Enter', PrtSc: 'Screenshot', Delete: 'Del', CapsLock: 'Caps', LShift: 'Shift links', RShift: 'Shift rechts', LCtrl: 'Ctrl links', RCtrl: 'Ctrl rechts', Space: 'Leertaste', Up: '↑', Down: '↓', Left: '←', Right: '→' };
const keyName = k => T(k[5] === 112 ? 'Num Enter' : k[5] === 11 ? (S.profile ? 'Win links' : 'Opt links') : k[5] === 17 ? (S.profile ? 'Alt links' : 'Cmd links') : k[5] === 53 ? (S.profile ? 'Alt rechts' : 'Cmd rechts') : (PRINT[k[0]] || k[0]));
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const map = () => S.maps[S.profile], orig = () => S.dev.keymaps[S.profile];
const light = () => S.dev.light.profiles[S.profile];
const EXTRA = ['shift', 'alt', 'altgr'], isX = l => EXTRA.includes(l), clone = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.map(m => m.slice())]));
const has = l => !!(S.dev && S.dev.layers && S.dev.layers[l] && S.lay && S.lay[l]);
// Wert einer Taste in einer Ebene; Zusatzebenen: 0 = keine eigene Belegung (Taste verhält sich wie gewohnt)
const getV = (p, i, layer, dev) => isX(layer) ? (has(layer) ? (dev ? S.dev.layers : S.lay)[layer][p][i] ?? 0 : null) : Keys.get(dev ? S.dev.keymaps[p] : S.maps[p], i, layer);
const factoryV = (i, layer) => isX(layer) ? 0 : Keys.get(FACTORY[S.profile], i, layer);
const changedIn = p => S.maps ? LAYOUT.filter(k => differs(p, k[5])).length : 0;
const differs = (p, i) => ['base', 'fn', ...EXTRA.filter(has)].some(l => getV(p, i, l) !== getV(p, i, l, true));
const layersChanged = () => EXTRA.filter(l => has(l) && [0, 1].some(p => S.lay[l][p].some((v, i) => v !== S.dev.layers[l][p][i])));
// Sendet eine Taste des Profils den Modifikator der Ebene? (Typ 06 oder 00 mit Code E1/E5, E2, E6)
const MODCODE = { shift: [0xe1, 0xe5], alt: [0xe2], altgr: [0xe6] };
const modKeyMissing = l => !LAYOUT.some(k => { const v = Keys.get(map(), k[5], 'base') >>> 0; return [0, 6].includes(v >>> 24) && !(v >> 8 & 0xff) && MODCODE[l].includes(v & 0xff); });
// Name des Modifikators je Ebene (Mac: Option)
const modName = l => ({ shift: 'Shift', alt: S.profile ? 'Alt' : 'Option', altgr: S.profile ? 'AltGr' : T('Option rechts') })[l];
window.hasUnsaved = () => !!(S.online && (changedIn(0) || changedIn(1)));

let toastT;
function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.className = err ? 'err' : ''; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, err ? 8000 : 2600); }
async function work(fn) { if (S.busy) return; S.busy = true; document.body.style.cursor = 'progress'; try { return await fn(); } catch (e) { toast(e.message.replace(/^\[\w+\] /, ''), true); } finally { S.busy = false; document.body.style.cursor = ''; render(); } }

async function load(keepProfile) {
  const d = await api.read(); const pending = window.hasUnsaved();
  S.dev = d; if (!pending) { S.maps = d.keymaps.map(m => m.slice()); S.lay = clone(d.layers); }
  if (isX(S.layer) && !(d.layers || {})[S.layer]) S.layer = 'base';
  if (!keepProfile) S.profile = d.light.active;
  S.online = true;
}
async function poll() {
  if (!S.busy) try {
    const i = await api.info();
    if (i.found && !S.online) {
      S.busy = true;
      try { await load(); S.denied = false; }
      catch (e) { // gefunden, aber kein Zugriff: nicht als "nicht angeschlossen" melden
        S.denied = true; S.err = e.message;
      } finally { S.busy = false; render(); }
    }
    else if (!i.found) { const change = S.online || S.denied || S.other !== i.other || S.boot !== !!i.bootloader; S.online = false; S.denied = false; S.other = i.other; S.boot = !!i.bootloader; if (change) render();
    } else if (i.found) $('#status').title = 'Firmware ' + (i.firmware >> 8) + '.' + (i.firmware & 255).toString(16).padStart(2, '0');
  } catch (e) { toast(e.message, true); }
  setTimeout(poll, 2000);
}
window.addEventListener('focus', () => { if (S.online && !S.busy && !window.hasUnsaved()) work(() => load(true)); }); // Änderungen per Fn-Taste übernehmen

const STEPS = { enter: 'Bootloader wird gestartet …', read: 'Firmware wird gelesen und geprüft …', write: 'Firmware wird geschrieben …', verify: 'Geschriebene Firmware wird geprüft …', reboot: 'Tastatur startet neu …' };
function renderOffline() {
  $('#recover').hidden = !(S.boot && !S.flash);
  if (S.flash) { $('#access').hidden = true; $('#offtitle').textContent = T('Firmware wird geändert. Kabel nicht ziehen.'); $('#offtext').textContent = T(STEPS[S.flash.step] || 'Bitte warten …') + (S.flash.n > 1 ? ` ${Math.round(S.flash.i / S.flash.n * 100)} %` : ''); return; }
  if (S.boot) { $('#access').hidden = true; $('#offtitle').textContent = T('Die Air96 ist im Bootloader-Modus'); $('#offtext').textContent = T('Die Firmware ist nicht aktiv, z. B. nach einem abgebrochenen Schreibvorgang. „Firmware zurückschreiben“ prüft die Tastatur und schreibt die letzte gesicherte Firmware zurück.'); return; }
  const mac = S.denied && api.platform === 'darwin' && S.err.startsWith('[ZUGRIFF]'); $('#access').hidden = !mac;
  $('#offtitle').textContent = mac ? T('macOS blockiert den Zugriff auf die Air96') : S.denied ? T('Die Air96 antwortet nicht') : T('Air96 per USB-Kabel anschließen');
  $('#offtext').textContent = mac ? T('Die Tastatur ist angeschlossen. Schalte unter Datenschutz & Sicherheit → Eingabeüberwachung „Air96 Studio“ ein und starte die App danach neu. Ist der Eintrag schon eingeschaltet, entferne ihn mit „–“ und füge die App mit „+“ neu hinzu. Das Programm zeichnet keine Tastendrücke auf.')
    : S.denied ? S.err.replace(/^\[\w+\] /, '') + ' ' + T('Es wird automatisch erneut versucht.')
    : S.other ? T('Gefunden wurde „{0}“. Dieses Programm schreibt nur auf die Air96 (erste Version).', S.other) : T('Der Schalter hinten muss in der mittleren Stellung (Kabelbetrieb) stehen. Über Bluetooth und 2,4 GHz lässt sich die Tastatur nicht einstellen. Gespeicherte Einstellungen gelten aber auch dort.');
}
function render() {
  renderOffline();
  $('#offline').hidden = !S.flash && (S.online || S.busy && !S.dev); $('#status').className = 'status' + (S.online ? ' on' : ''); $('#status span').textContent = S.online ? T('Air96 verbunden') : T('Nicht verbunden');
  if (!S.dev || !S.online) return;
  document.querySelectorAll('#profile button').forEach(b => pressed(b, +b.dataset.p === S.profile));
  document.querySelectorAll('#tabs button').forEach(b => pressed(b, b.dataset.t === S.tab));
  const other = S.dev.light.active !== S.profile ? T('Der Schalter an der Tastatur steht auf {0}. Du bearbeitest das andere Profil.', S.dev.light.active ? 'Windows' : 'Mac') + ' ' : '';
  $('#hint').textContent = other + (S.tab === 'keys' && isX(S.layer) ? (modKeyMissing(S.layer) ? T('In diesem Profil sendet keine Taste {0}. Lege {0} unter „Normal“ auf eine Taste, damit diese Ebene greift.', modName(S.layer)) + ' ' : '') + T('Leere Tasten verhalten sich mit gedrückter {0}-Taste wie gewohnt. Eine Belegung dieser Ebene kommt ohne {0} an, außer sie enthält {0} selbst.', modName(S.layer)) : '') + T(S.tab === 'keys' ? (isX(S.layer) ? '' : S.layer === 'fn' ? 'Leere Tasten verhalten sich mit gedrückter Fn-Taste wie ohne.' : S.sel === null ? 'Taste anklicken und neue Belegung wählen.' : 'Ein Punkt markiert Tasten, die vom Werkszustand abweichen.') : S.tab === 'light' && light().custom ? 'Tasten anklicken oder überstreichen, um sie einzufärben.' : S.tab === 'light' ? 'Änderungen am Licht werden sofort in der Tastatur gespeichert.' : 'Änderungen an den Streifen werden sofort in der Tastatur gespeichert.');
  renderBoard(); const f = document.activeElement?.dataset?.f; $('#panel').replaceChildren(...({ keys: keysPanel, light: lightPanel, side: sidePanel })[S.tab]()); if (f) document.querySelector(`[data-f="${f}"]`)?.focus();
  const n = changedIn(0) + changedIn(1); $('#savebar').hidden = !n; $('#count').textContent = n === 1 ? T('1 Taste geändert') : T('{0} Tasten geändert', n); $('#save').disabled = S.busy;
}
let painting = false; addEventListener('pointerup', () => { painting = false; });
function renderBoard() {
  const L = light(), custom = S.tab === 'light' && L.custom, caps = $('#caps');
  const colors = custom ? S.dev.keyColors[L.group] : null;
  caps.replaceChildren(...LAYOUT.map(k => {
    const v = getV(S.profile, k[5], S.layer) ?? null, i = k[5], empty = v === null || isX(S.layer) && v === 0, text = S.tab === 'keys' ? (empty ? '' : Keys.label(v, !S.profile, S.german)) : keyName(k);
    const b = el('button', { className: 'cap' + (/^([A-Z0-9]|[^A-Za-z0-9]|F([1-9]|1[0-2])|Num[0-9] ?|Num ?\.)$/.test(k[0]) ? '' : ' dark') + (text.length > (k[3] > 40 ? 12 : 4) ? ' small' : ''), title: keyName(k) });
    b.lang = T.lang(); b.append(text);
    b.style.cssText = `left:${(k[1] - 14) / 6.36}%;top:${(k[2] - 27) / 2}%;width:${k[3] / 6.36}%;height:${k[4] / 2}%`;
    b.setAttribute('aria-label', T('Taste {0}, Belegung {1}', keyName(k), text || T(isX(S.layer) ? 'wie gewohnt' : 'wie ohne Fn')));
    if (S.tab === 'keys') {
      if (v !== factoryV(i, S.layer)) b.classList.add('mod');
      if (v === 0 && !isX(S.layer)) b.classList.add('none'); if (S.sel === i) b.classList.add('sel');
      b.onclick = () => { S.sel = i; S.capture = false; render(); };
    } else if (custom) {
      const c = colors[k[6]]; if (c.some(Boolean)) { b.style.background = hex(c); b.style.color = c[0] * .3 + c[1] * .59 + c[2] * .11 > 120 ? '#111' : '#fff'; }
      const paint = () => { S.dev.keyColors[L.group][k[6]] = rgb(S.paint); b.style.background = S.paint; queueLight({ keyColors: { group: L.group, colors: { [k[6]]: rgb(S.paint) } } }); };
      b.onpointerdown = e => { b.releasePointerCapture?.(e.pointerId); painting = true; paint(); }; b.onpointerenter = () => painting && paint();
      b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') paint(); };
    } else b.tabIndex = -1;
    return b;
  }));
  const s = L.side, c = SIDE_COLORS[s.color]?.[1] || '#fff', rain = 'linear-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)';
  for (const e of [$('#stripL'), $('#stripR')]) {
    e.style.cssText = s.effect === 0 || s.brightness === 0 ? '' : { 1: `background:${rain} 0 0/100% 200%;animation:flow 3s linear infinite`, 2: 'background:red;animation:hue 6s linear infinite', 3: `background:${c}`, 4: `background:${c};animation:breathe 2.6s ease-in-out infinite`, 5: `background:linear-gradient(transparent,${c},transparent) 0 0/100% 200%;animation:flow 2s linear infinite` }[s.effect] || '';
  }
}

// ---------- Tasten ----------
function assign(v) { try { if (isX(S.layer)) S.lay[S.layer][S.profile][S.sel] = (v || 0) >>> 0; else S.maps[S.profile] = Keys.set(map(), S.sel, S.layer, v); } catch (e) { toast(e.message, true); } S.capture = false; render(); }
function keysPanel() {
  const layer = el('div', { className: 'seg', role: 'group', ariaLabel: T('Ebene') }, ...[['base', T('Normal')], ['fn', T('Mit Fn')], ...EXTRA.map(l => [l, T('Mit {0}', modName(l))])].map(([id, n]) => { const off = isX(id) && !has(id); const b = el('button', { textContent: n, title: off ? T('Diese Ebene braucht eine Erweiterung der Firmware. Klicken zum Installieren.') : '', onclick: () => { if (off) return setFirmware('layers'); S.layer = id; render(); } }); b.dataset.f = 'layer' + id; pressed(b, S.layer === id); return b; }));
  const lang = el('button', { className: 'quiet', textContent: S.german ? T('Layout: Deutsch') : T('Layout: US'), title: T(LAYOUT_HINT), onclick: () => setLayout(!S.german) }); lang.dataset.f = 'lang';
  const reset = isX(S.layer) ? el('button', { className: 'quiet', textContent: T('Ebene leeren'), onclick: () => { S.lay[S.layer][S.profile] = S.lay[S.layer][S.profile].map(() => 0); render(); } })
    : el('button', { className: 'quiet', textContent: T('Alle auf Werk'), onclick: () => { S.maps[S.profile] = FACTORY[S.profile].slice(); render(); } });
  if (S.sel === null) return [el('div', { className: 'row' }, el('h2', { textContent: T('Belegung') }), layer, el('div', { className: 'grow' }), lang, reset)];
  const k = LAYOUT.find(k => k[5] === S.sel), v = getV(S.profile, S.sel, S.layer), fac = factoryV(S.sel, S.layer), mac = !S.profile, sh = isX(S.layer);
  const head = el('div', { className: 'row' }, el('h2', { textContent: T('Taste {0}', keyName(k)) }), el('span', { className: 'now', textContent: v === null ? T('Keine eigene Fn-Belegung') : sh && v === 0 ? T('Keine eigene Belegung in dieser Ebene') : '→ ' + Keys.label(v, mac, S.german) }), layer, el('div', { className: 'grow' }),
    el('button', { textContent: S.capture ? T('Jetzt Taste drücken …') : T('Taste drücken'), onclick: () => { S.capture = !S.capture; render(); } }),
    el('button', { textContent: T('Belegung löschen'), title: sh ? T('Die Taste verhält sich in dieser Ebene wieder wie gewohnt') : S.layer === 'fn' ? T('Die Taste tut mit gedrückter Fn-Taste nichts mehr') : T('Die Taste tut nichts mehr'), disabled: v === 0, onclick: () => assign(0) }),
    ...(sh ? [] : [el('button', { textContent: T('Auf Werk'), disabled: v === fac, onclick: () => assign(fac) })]));
  const groups = Keys.groups(mac, S.german), g = groups.find(x => x.id === S.group);
  const tabs = el('div', { className: 'tabs' }, ...groups.map(x => { const b = el('button', { textContent: x.name, onclick: () => { S.group = x.id; S.mods = 0; render(); } }); b.dataset.f = 'g' + x.id; pressed(b, x.id === S.group); return b; }));
  const items = list => el('div', { className: 'items' }, ...list.map(([n, code]) => { const b = el('button', { textContent: n, onclick: () => assign(code) }); pressed(b, code === v); return b; }));
  const out = [head, tabs];
  if (g.combo) {
    out.push(items(g.items));
    const names = mac ? ['⌃ Ctrl', '⇧ Shift', '⌥ Option', '⌘ Cmd'] : [T('Strg'), 'Shift', 'Alt', 'Win'];
    const sel = el('select', { ariaLabel: T('Taste für das Kürzel') }, el('option', { textContent: T('Taste wählen'), value: '' }), ...groups.filter(x => ['zeichen', 'steuer', 'f', 'num'].includes(x.id)).flatMap(x => x.items).filter(([, c]) => c < 0xe0).map(([n, c]) => el('option', { textContent: n, value: c })));
    sel.onchange = () => { if (sel.value) assign(((S.mods << 8) | +sel.value) >>> 0); };
    out.push(el('div', { className: 'row' }, el('span', { textContent: T('Eigenes Kürzel:') }), el('div', { className: 'items' }, ...names.map((n, i) => { const b = el('button', { textContent: n, onclick: () => { S.mods ^= 1 << i; render(); } }); b.dataset.f = 'm' + i; pressed(b, S.mods >> i & 1); return b; })), sel));
  } else out.push(items(g.items));
  if (g.id === 'umlaute') out.push(el('p', { className: 'mute', textContent: T(S.german ? DE_HINT : mac ? UMLAUT_HINT_MAC : UMLAUT_HINT_WIN) }));
  if (g.id === 'zeichen' && !S.german) out.push(el('div', { className: 'row' }, el('button', { className: 'quiet', textContent: T('Ä, Ö, Ü und ß anzeigen (Layout Deutsch)'), onclick: () => setLayout(true) })));
  out.push(el('div', { className: 'row' }, el('div', { className: 'grow' }), lang, reset));
  return out;
}
let heldMod = null;
addEventListener('keydown', e => {
  if (!S.capture) return; e.preventDefault(); e.stopPropagation();
  if (Keys.MODCODES[e.code]) { heldMod = e.code; return; }
  const c = Keys.CODES[e.code]; if (!c) return toast(T('Diese Taste lässt sich nicht übernehmen. Bitte aus der Liste wählen.'), true);
  heldMod = null; assign((((e.ctrlKey | e.shiftKey << 1 | e.altKey << 2 | e.metaKey << 3) << 8) | c) >>> 0);
}, true);
addEventListener('keyup', e => { if (S.capture && heldMod === e.code) { heldMod = null; e.preventDefault(); assign((0x06000000 | Keys.MODCODES[e.code]) >>> 0); } }, true);

// ---------- Licht (schreibt gesammelt, um den Speicher der Tastatur zu schonen) ----------
let pend = null, pendP = 0, timer;
function queueLight(s) {
  if (pend && pendP !== S.profile) flushLight();
  const o = pend || {}; pendP = S.profile;
  for (const [k, v] of Object.entries(s)) o[k] = k === 'keyColors' && o[k]?.group === v.group ? { group: v.group, colors: { ...o[k].colors, ...v.colors } } : (k === 'side' || k === 'params' && o[k]?.effect === v.effect) ? { ...o[k], ...v } : v;
  pend = o; clearTimeout(timer); timer = setTimeout(flushLight, 450);
}
async function flushLight() {
  clearTimeout(timer); if (!pend) return;
  const s = pend, p = pendP; pend = null;
  try { const r = await api.light(p, s); if (!pend) { S.dev.light = r; } }
  catch (e) { toast(e.message, true); try { S.dev = await api.read(); } catch { } render(); }
}
function slider(name, value, max, off, fmt, set) {
  const out = el('span', { className: 'mute', textContent: off ? '–' : fmt(value) }), r = el('input', { type: 'range', min: 0, max, step: 1, disabled: off, ariaLabel: name }); r.value = value; r.dataset.f = name;
  r.oninput = () => { out.textContent = fmt(+r.value); set(+r.value); };
  return el('div', { className: 'field' + (off ? ' off' : '') }, el('span', { textContent: name }), r, out);
}
const pct = max => v => v ? Math.round(v / max * 100) + ' %' : T('Aus');
function choice(list, cur, set) { return el('div', { className: 'items' }, ...list.map(([n, id]) => { const b = el('button', { textContent: T(n), onclick: () => set(id) }); b.dataset.f = 'e' + id; pressed(b, id === cur); return b; })); }
function lightPanel() {
  const L = light(), e = EFFECTS.find(x => !L.custom && x[1] === L.effect), P = L.effects[L.effect];
  const list = EFFECTS.map(x => [x[0], x[1]]).concat([['Eigene Farben je Taste', 'custom']]); if (!L.custom && !e) list.push([T('Effekt {0}', L.effect), L.effect]);
  const left = el('div', {}, el('h2', { textContent: T('Effekt') }), el('div', { className: 'row' }), choice(list, L.custom ? 'custom' : L.effect, id => {
    if (id === 'custom') { L.custom = true; L.effect = 0; queueLight({ custom: true, effect: 0, group: L.group }); } else { L.custom = false; L.effect = id; queueLight({ custom: false, effect: id }); } render(); }));
  const right = el('div', {});
  if (L.custom) {
    right.append(el('h2', { textContent: T('Farben') }));
    const pick = el('input', { type: 'color', value: S.paint, ariaLabel: T('Malfarbe') }); pick.onchange = () => { S.paint = pick.value; render(); };
    const all = c => { const colors = {}; for (const k of LAYOUT) { colors[k[6]] = c; S.dev.keyColors[L.group][k[6]] = c; } queueLight({ keyColors: { group: L.group, colors } }); render(); };
    right.append(el('div', { className: 'row' }, el('div', { className: 'sw' }, ...['#ffffff', '#ff0000', '#ff7a00', '#ffe000', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#000000'].map(c => { const b = el('button', { title: c === '#000000' ? T('Licht aus') : c, onclick: () => { S.paint = c; render(); } }); b.style.background = c; pressed(b, S.paint === c); return b; }), pick)));
    right.append(el('div', { className: 'row' }, el('button', { textContent: T('Alle Tasten färben'), onclick: () => all(rgb(S.paint)) }), el('button', { textContent: T('Alle aus'), onclick: () => all([0, 0, 0]) })));
    right.append(el('div', { className: 'row' }, el('span', { textContent: T('Farbsatz') }), choice([0, 1, 2, 3, 4].map(i => [String(i + 1), i]), L.group, g => { L.group = g; queueLight({ group: g }); render(); })));
  } else {
    const off = !P, hw = L.effect, upd = o => { Object.assign(P, o); queueLight({ params: { effect: hw, ...o } }); };
    right.append(el('h2', { textContent: T('Einstellung') }), slider(T('Helligkeit'), P?.brightness ?? 0, 4, off, pct(4), v => upd({ brightness: v })), slider(T('Tempo'), P?.speed ?? 0, 4, off || !e?.[2], v => v + 1 + ' / 5', v => upd({ speed: v })));
    const pal = S.dev.palette[S.profile][hw], canColor = !off && (e ? e[4] : true) && pal;
    const sw = el('div', { className: 'sw' });
    if (canColor) {
      pal.forEach((c, i) => { const b = el('button', { title: hex(c), onclick: () => { upd({ color: i }); render(); } }); b.style.background = hex(c); b.dataset.f = 'c' + i; pressed(b, P.color === i); sw.append(b); });
      const r = el('button', { className: 'rain', title: T('Bunt'), onclick: () => { upd({ color: 7 }); render(); } }); r.dataset.f = 'c7'; pressed(r, P.color === 7); sw.append(r);
      if (P.color < 7) { const pick = el('input', { type: 'color', value: hex(pal[P.color]), ariaLabel: T('Gewählte Farbe ändern'), title: T('Gewählte Farbe ändern') }); pick.onchange = () => { pal[P.color] = rgb(pick.value); queueLight({ paletteColor: { effect: hw, slot: P.color, rgb: rgb(pick.value) } }); render(); }; sw.append(pick); }
    } else sw.append(el('span', { className: 'mute', textContent: off ? '–' : T('Dieser Effekt ist immer bunt.') }));
    const f = el('div', { className: 'field' }, el('span', { textContent: T('Farbe') }), sw); sw.style.gridColumn = '2 / -1'; right.append(f);
  }
  return [el('div', { className: 'grid' }, left, right)];
}
function sidePanel() {
  const s = light().side, upd = o => { Object.assign(s, o); queueLight({ side: o }); }, set = o => { upd(o); render(); }, off = s.effect === 0;
  const left = el('div', {}, el('h2', { textContent: T('Effekt') }), el('div', { className: 'row' }), choice(SIDE_EFFECTS, s.effect, id => set({ effect: id })));
  const sw = el('div', { className: 'sw' }, ...SIDE_COLORS.map(([n, c], i) => { const b = el('button', { title: T(n), ariaLabel: T(n), onclick: () => set({ color: i }) }); b.style.background = c; b.dataset.f = 'c' + i; pressed(b, s.color === i); return b; })); sw.style.gridColumn = '2 / -1';
  const uses = [3, 4, 5].includes(s.effect);
  const right = el('div', {}, el('h2', { textContent: T('Einstellung') }), slider(T('Helligkeit'), s.brightness, 5, off, pct(5), v => { upd({ brightness: v }); renderBoard(); }), slider(T('Tempo'), Math.min(4, s.speed), 4, off || s.effect === 3, v => v + 1 + ' / 5', v => upd({ speed: v })), el('div', { className: 'field' + (uses ? '' : ' off') }, el('span', { textContent: T('Farbe') }), sw));
  return [el('div', { className: 'grid' }, left, right)];
}

// ---------- Kopfzeile ----------
$('#profile').onclick = e => { if (e.target.dataset.p) { S.profile = +e.target.dataset.p; render(); } };
$('#tabs').onclick = e => { if (e.target.dataset.t) { S.tab = e.target.dataset.t; S.capture = false; render(); } };
$('#discard').onclick = () => { S.maps = S.dev.keymaps.map(m => m.slice()); S.lay = clone(S.dev.layers); render(); };
$('#save').onclick = () => work(async () => {
  const ch = layersChanged(); if (ch.length) { await api.saveLayers(Object.fromEntries(ch.map(l => [l, S.lay[l]]))); for (const l of ch) S.dev.layers[l] = S.lay[l].map(m => m.slice()); }
  for (const p of [0, 1]) if (LAYOUT.some(k => getV(p, k[5], 'base') !== getV(p, k[5], 'base', true) || getV(p, k[5], 'fn') !== getV(p, k[5], 'fn', true))) {
    if (!LAYOUT.some(k => Keys.get(S.maps[p], k[5], 'base') === 0x20000000)) throw new Error(T('Im {0}-Profil gibt es keine Fn-Taste mehr. Bitte eine Taste mit Fn belegen.', p ? 'Windows' : 'Mac'));
    await api.saveKeymap(p, S.maps[p]); S.dev.keymaps[p] = S.maps[p].slice();
  }
  toast(T('In der Tastatur gespeichert'));
});
$('#export').onclick = () => work(async () => { await flushLight(); const f = await api.exportFile(); if (f) toast(T('Gesichert: {0}', f)); });
$('#import').onclick = () => work(async () => { await flushLight(); const f = await api.importFile(); if (f) { S.maps = null; S.dev = null; S.online = false; await load(); toast(T('Eingespielt: {0}', f)); } });

// ---------- Firmware ----------
api.onProgress(p => { S.flash = p; renderOffline(); $('#offline').hidden = false; });
async function afterFlash(r, ok) { S.flash = null; S.online = false; S.dev = null; S.maps = null; S.lay = null; S.boot = false; for (let i = 0; ; i++) { try { await load(); break; } catch (e) { if (i > 8) throw e; await new Promise(r => setTimeout(r, 1000)); } } if (r) toast(T(ok)); }
function setFirmware(want) {
  if (window.hasUnsaved()) return toast(T('Bitte zuerst die geänderten Tasten speichern oder verwerfen.'), true);
  work(async () => { try { const r = await api.firmware(want); if (r) { await afterFlash(r, r.state === 'layers' ? 'Ebenen Shift, Alt und AltGr installiert' : 'Originalfirmware wiederhergestellt'); if (r.state === 'layers') S.layer = 'shift'; } } finally { S.flash = null; } });
}
$('#recover').onclick = () => work(async () => { try { S.flash = { step: 'read', i: 0, n: 1 }; render(); const r = await api.recover(); await afterFlash(r, 'Firmware zurückgeschrieben'); } finally { S.flash = null; } });

// ---------- Einstellungen ----------
function translatePage() { document.documentElement.lang = T.lang(); document.querySelectorAll('[data-i]').forEach(e => { e.textContent = T(e.dataset.i); }); document.querySelectorAll('[data-a]').forEach(e => e.setAttribute('aria-label', T(e.dataset.a))); }
function store(k, v) { try { localStorage.setItem(k, v); } catch { } }
async function setLang(l) { T.set(l); store('lang', l); await api.setLang(l); translatePage(); render(); settings(); }
function setLayout(german) { S.german = german; store('german', german ? '1' : '0'); render(); settings(); }
function settings() {
  const seg = (name, list, cur, set) => el('div', { className: 'setting' }, el('span', { textContent: name }), el('div', { className: 'seg', role: 'group', ariaLabel: name }, ...list.map(([n, id]) => { const b = el('button', { textContent: n, onclick: () => set(id) }); b.dataset.set = id; pressed(b, id === cur); return b; })));
  const f = document.activeElement?.dataset?.set;
  $('#settings').replaceChildren(el('h2', { textContent: T('Einstellungen') }), seg(T('Sprache'), [['English', 'en'], ['Deutsch', 'de']], T.lang(), setLang),
    seg(T('Tastaturlayout'), [[T('US'), false], [T('Deutsch (Ä Ö Ü ß)'), true]], S.german, setLayout), el('p', { className: 'mute', textContent: T(LAYOUT_HINT) }),
    ...(S.online && S.dev ? [el('div', { className: 'setting' }, el('span', { textContent: T('Firmware') }), el('span', { className: 'mute', textContent: [T('1.07 (Original)'), T('1.07 mit Shift-Ebene (alte Version)'), T('1.07 mit Ebenen Shift, Alt und AltGr')][S.dev.patch || 0] })),
      el('div', { className: 'row' }, el('div', { className: 'grow' }), ...(S.dev.patch ? [el('button', { textContent: T('Originalfirmware wiederherstellen …'), onclick: () => { $('#settings').close(); setFirmware('original'); } })] : []),
        ...(S.dev.patch < 2 ? [el('button', { className: 'primary', textContent: T('Ebenen Shift, Alt und AltGr installieren …'), onclick: () => { $('#settings').close(); setFirmware('layers'); } })] : []))] : []),
    el('div', { className: 'row' }, el('div', { className: 'grow' }), el('button', { className: 'primary', textContent: T('Fertig'), onclick: () => $('#settings').close() })));
  if (f) document.querySelector(`[data-set="${f}"]`)?.focus();
}
document.querySelectorAll('.opensettings').forEach(b => { b.onclick = () => { S.capture = false; settings(); $('#settings').showModal(); }; });
$('#backups').onclick = () => api.openBackups();
$('#privacy').onclick = () => api.openPrivacy();
$('#restart').onclick = () => api.restart();
translatePage(); poll();
