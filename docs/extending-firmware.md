# Extending the custom firmware

This guide is for anyone who wants to change the layer patch or build something new on top of it. Read [firmware/README.md](../firmware/README.md) first for what the patch does.

> **Safety first.** Only the firmware area (0x0000–0xEFFF) is ever written; the bootloader (0xF000–0xFFFF) stays untouched, so a bad firmware can always be rewritten over USB. Still: keep the full backup Air96 Studio makes, test every change in the emulator before flashing, and never flash a keyboard you can't afford to lose for an evening.

## 1. Tools and setup
- **A dump of your own firmware.** Either take the latest backup from Air96 Studio (backup folder → `Firmware/`, 64 KB `.bin`; cut it with `head -c 61440`) or read it with [sinowisp](https://github.com/carlossless/sinowealth-kb-tool): `sinowisp read -d nuphy-air96 dump.hex`. Dumps are ignored by git (`firmware/*.hex`, `*.bin`); never commit or share them, they contain NuPhy's code.
- **Python 3** for `patch.py`, `test_patch.py` and `d51.py`.
- **Node.js** for the app and `npm test`.
- Optional: Rust and `cargo install sinowisp` to flash without the app.

## 2. Memory map (firmware 1.07)
| Range | Use |
|---|---|
| 0x0000–0xD17F | stock firmware code and data |
| 0x67D9 | `LCALL 3B3D` (key processing), redirected to the patch |
| 0xD180–0xD3FF | **free flash, 640 bytes.** Patch v2 uses 383 bytes (0xD180–0xD2FE), about 257 bytes are left |
| 0xDC00–0xEBFF | macro slots 0–31, 128 bytes each (1 KB = 8 macros per page group DC, E0, E4, E8) |
| 0xE000 / 0xE400 / 0xE800 | AltGr / Alt / Shift tables (macros 8–15 / 16–23 / 24–31) |
| 0xF000–0xFFFF | bootloader, never written |

Firmware variables the patch relies on (XDATA unless noted):

| Address | Meaning |
|---|---|
| 0x0337 | index of the key being processed (0–131; ≥ 128 is ignored by the patch) |
| 0x0AC6–0x0AC9 | the key value being processed: code, modifiers, usage page, type (the patch rewrites it before calling 3B3D) |
| 0x0575 | modifier byte of the outgoing HID report |
| 0x0AE8 | active profile (0 = Mac, 1 = Windows) |
| bit 0x1A | 1 = key released |
| bit 0x1C | 1 = Fn **not** held |
| code 0x01F7 | 8-byte table of bit masks (1 << n), read with MOVC |

RAM used by the patch: 0x0D80–0x0DAF (three 16-byte bitmaps “key pressed on Shift/Alt/AltGr layer”), 0x0DB0 held modifiers, 0x0DB3/0x0DB4 scratch, 0x0DB5/0x0DB6 magic bytes (0x5A, 0xC4) for first-time initialisation. This area was unused by the stock firmware in testing. If you need more RAM, verify first (dump XDATA in the emulator or watch it on the device) that the stock firmware never touches it.

## 3. How the patch is written
`firmware/patch.py` contains a tiny assembler. The program `P` is a list of tuples, one per instruction:

```python
('mov_dptr', 0x0AC6), ('movx_a_dptr',),       # A = XDATA[0x0AC6]
('cjne_a_imm', 0xE1, 'C5'),                   # jump to label C5 if A != 0xE1
('label', 'C5'),
('lcall', 'TCLR'), ('ljmp', PROCESS),
```

- Labels are resolved in two passes; relative jumps fail with `jump too far` if they exceed −128…127 bytes.
- Only the instructions in `SIZES` exist. To add one, add its size to `SIZES`, its encoding to the dictionary in `assemble()`, and its behaviour to the emulator in `test_patch.py` (otherwise the tests stop with `instruction not emulated`).
- `build(raw)` checks the hook bytes and that 0xD180–0xD3FF is empty, inserts `CODE`, redirects the hook and clears the table pages.
- The patch must always end every path with `ljmp PROCESS` (or `lcall PROCESS` + `ret` on the release path), so the stock key processing still runs exactly once per event. The emulator asserts that.

Flow of the current patch:
1. First run after power-on: clear the patch RAM and set the magic bytes.
2. If the key is a modifier (type 00/06 with code E1/E5/E2/E6), update the held-modifier byte and continue to stock processing.
3. On press: clear the key's old marks; if Fn is held, do nothing; otherwise pick the strongest held layer (AltGr > Alt > Shift), load the 4-byte entry from `table page + 2 × profile` (`PROF`, `LOAD`), and if it is non-zero, mark the key in that layer's bitmap, replace the key value (`STORE`) and hide the layer modifier in the report unless the entry contains it.
4. On release: find the layer the key was pressed on (bitmaps), send the same entry, call stock processing, and restore held modifiers once no layer key is down any more.

## 4. Test in the emulator
`firmware/test_patch.py` loads your dump, applies `build()`, writes test entries into the tables and simulates key events through a minimal 8051 CPU and a model of 3B3D (which updates the report modifiers like the real firmware).

```bash
cd firmware
python3 test_patch.py ../dump.hex     # must end with "ALL TESTS OK"
python3 patch.py ../dump.hex patched.hex
python3 d51.py patched.hex d180 60    # inspect the result
```

Add a `check('description', condition)` scenario for every behaviour you change, especially press/release order and stuck modifiers.

## 5. Wire a new version into the app
The app embeds the patch so users don't need Python. After changing `patch.py`:

1. Bump `VERSION` in `patch.py` and change the magic bytes (`MAG1`/`MAG2` values) so the new code starts with a new 16-byte signature.
2. `app/isp.js`:
   - replace `CODE` with the output of `python3 -c "import patch; print(patch.CODE.hex())"` (run inside `firmware/`);
   - add the new state to `KNOWN` with its fingerprint: build an image from your dump and compute `fingerprint()` (sha256 over `CODE_RANGES`); keep the old states so existing installs are recognised and can be upgraded;
   - adjust `TABLE_PAGES` (and `MACRO_DEFAULT` for any new macro page you take over).
3. `app/air96.js`: add the signature to `SIGS`, the layers to `LAYERS_OF`, and a `CMD` entry (command 05, page address) for each new table.
4. `app/ui/app.js`: add the layer to `EXTRA`, its modifier codes to `MODCODE` and a name to `modName`; add UI texts and their German translations to `app/ui/i18n.js`.
5. `cd app && npm test`. The test compares the embedded `CODE` with `patch.CODE`, so a forgotten update fails here.

## 6. Flash and verify
- **With the app:** `npm start`, Settings → install. The app backs up the full firmware, writes, reads back and compares every byte, then restarts the keyboard. Your previous firmware stays in the backup folder.
- **Without the app:** `sinowisp write -d nuphy-air96 patched.hex`.
- After flashing, test on a text editor: every changed layer, press/release in both orders, Fn combinations, both switch positions, and that nothing stays stuck.
- To go back: Settings → “Restore original firmware …”, or write a backup with sinowisp.

## Ideas
- **More layers** (e.g. Ctrl or Cmd): a fourth table could use macro page 0xDC00 (macros 0–7) and RAM right after 0x0DB6; there are about 257 bytes of code space left.
- **Per-layer macros** or tap/hold behaviour would need timer access; look for the firmware's tick counter with `d51.py` first.
- Support for other firmware versions needs a new hook address and fingerprint; the installer deliberately refuses unknown firmware.

Please open an issue or pull request if you build something. Keep NuPhy's firmware out of the repository: only patches, tools and tests.
