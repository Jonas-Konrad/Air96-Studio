# USB protocol of the Air96 V1

Worked out from NuPhy's Windows driver 1.0.3 and by measuring the keyboard (firmware 1.07, USB 05AC:024F, vendor usage page 0xFF00). Implemented in [`app/air96.js`](../app/air96.js).

## Reading and writing
- **Read:** send feature report 5 `05 <command|80> <address> 00 00 00`, then get feature report 6 (1032 bytes). The answer starts with `06 <command|80> <address> …`, data from byte 8.
- **Write:** feature report 6 (1032 bytes) `06 <command> <address> 00 40 00 00 00` + data. For the configuration block the fifth byte is `00` instead of `40`.
- While saving, the keyboard briefly returns partial data. Air96 Studio only accepts two identical, valid answers.
- On Windows each report collection is its own HID device (Col05 = commands, Col06 = data).

| Content | Command | Address | Size |
|---|---|---|---|
| Configuration (8 bytes global, 2 × 123 bytes profile) | 03 | B6 | 254 |
| Color palettes (7 colors per effect) | 08 | B8 | 1024 |
| Keymap Mac / Windows (256 × 4 bytes) | 04 | D4 / D8 | 1024 each |
| Custom color per key (5 sets) | 09 | BC, C0 | 1024 each |
| Macros (32 slots × 128 bytes) | 05 | DC … E8 (1 KB per 8 macros) | 1024 each |
| Firmware code, read only (1 KB from page × 256) | 04 | page | 1024 |

With the [custom firmware](../firmware/README.md), the macro pages E0, E4 and E8 hold the AltGr, Alt and Shift layer tables.

## Configuration profile
Offsets inside a 123-byte profile: 4 = custom colors on, 5 = effect, 6 = color set (0x20 + number), 14–19 = side lights (14 effect, 15 color, 18 brightness 0–5, 19 speed), from 22 two bytes per effect (color; speed and brightness).

## Key codes
4 bytes: type, (usage page high), modifiers, code.

| Type | Meaning |
|---|---|
| 00 | key (HID code + modifier bits) |
| 02 | reference to an Fn pair (normal entry 132 + n, Fn entry 180 + n, n = 0–47) |
| 04 | media / consumer |
| 06 | modifier key |
| 07 | mouse |
| 0B–0E, 12 | keyboard functions (light, Bluetooth, battery …) |
| 10, 11 | macro (code byte = macro number, modifier byte = repeat mode) |
| 20 | Fn |

Modifier bits: 0x01 Ctrl, 0x02 Shift, 0x04 Alt/Option, 0x08 Win/Cmd, 0x10–0x80 the same for the right side (0x40 = AltGr / right Alt).

Keymap entries 0–131 are the keys, 132–179 the normal halves and 180–227 the Fn halves of the 48 Fn slots (37–46 are free for own Fn assignments, 47 has a built-in function), 228–255 are unused.
