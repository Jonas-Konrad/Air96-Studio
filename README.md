# Air96 Studio

**Configuration app and custom firmware for the NuPhy Air96, first version (V1).** Remap every key, add **Shift, Alt and AltGr layers** that the stock firmware does not have, and set per-key colors and side lights. Everything is stored in the keyboard itself, so it keeps working on any computer, over Bluetooth and without this app.

![Air96 Studio](images/cover.png)

> **New in 1.6: custom firmware.** Air96 Studio can flash a small, open-source firmware extension onto a stock Air96 V1 (firmware 1.07). It adds three extra layers, so every key can send something different while Shift, Alt or AltGr is held. The original firmware can be restored with one click. See [Custom firmware](#custom-firmware-shift-alt-and-altgr-layers).

## Features
- Assign characters, shortcuts, media keys, mouse buttons, keyboard functions or nothing at all to any key
- Separate profiles for the Mac and Windows switch positions
- Layers: **Normal**, **With Fn** (stock firmware, up to 10 extra Fn keys per profile) and, with the custom firmware, **With Shift**, **With Alt** and **With AltGr** for every key
- Key backlight effects, brightness, speed, and individual colors per key
- Side light effect, color, brightness and speed
- US and German keyboard layouts (Ä, Ö, Ü, ß); English and German interface
- US layout: a “German” tab puts ä, ö, ü, Ä, Ö, Ü, ß, €, §, °, ´, ², ³ and µ on any key (Windows: “US-International” layout; macOS: ß, €, §, ° and µ)
- German layout: a “Symbols” tab puts every character that needs Shift or AltGr (Mac: Option) on a single key, e.g. @ € { [ ] } \ ~ |
- Backup and restore; an automatic backup is made before the first change after each start
- Built-in firmware installer with full firmware backup, read-back verification and one-click restore

| Keys | Key lights | Side lights |
|---|---|---|
| ![Keys](images/keys.png) | ![Key lights](images/lights.png) | ![Side lights](images/side-lights.png) |

## Download
**[Download the latest release](https://github.com/Jonas-Konrad/Air96-Studio/releases/latest)**: DMG or ZIP for macOS (Apple silicon) and a ZIP with `Air96 Studio.exe` for Windows (x64). Or build it yourself (see below). Installation and usage: [docs/user-guide.md](docs/user-guide.md).

## Custom firmware: Shift, Alt and AltGr layers
The stock firmware 1.07 only knows “Normal” and “With Fn”. The patch in [`firmware/`](firmware/) adds three layers:

| Layer | Active while holding | Mac profile |
|---|---|---|
| With Shift | left or right Shift | Shift |
| With Alt | left Alt | left Option |
| With AltGr | right Alt (AltGr) | right Option |

**Where does it fit?** The stock firmware has no room for extra layers, so I went looking: there is an unused block of flash at 0xD180–0xD3FF (640 bytes) that now holds the 383-byte patch, and the three layer tables (2 profiles × 128 keys × 4 bytes each) live on the flash pages of macro slots 8–31. That way the whole extension fits into the existing memory without touching anything the keyboard needs.

![Shift layer: US characters on a German system](images/shift-layer.png)

Priority is Fn > AltGr > Alt > Shift. Keys without an entry on the active layer behave as usual. A typical use: keep the computer on the German layout, but make the keyboard type what US keycaps show (Shift+2 = @, Shift+7 = & …).

**How to install:** Settings → “Install Shift, Alt and AltGr layers …”. The app enters the keyboard's bootloader, reads the whole flash, checks that it is the known firmware 1.07, saves a full backup, adds the patch, writes it back and verifies it by reading it back. Key assignments and lights are kept. Takes about 10–30 seconds; keep the cable plugged in. “Restore original firmware …” undoes everything, including the factory macros.

- The bootloader (0xF000–0xFFFF) is never written. If writing is interrupted, the keyboard stays in the bootloader and the app offers “Write firmware back”.
- No NuPhy firmware is distributed. The patch is applied to the firmware read from your own keyboard; unknown firmware is rejected.
- The layer tables use macro slots 8–31. Don't create macros 8–31 in NuPhy Console afterwards.
- Technical details: [firmware/README.md](firmware/README.md). Want to change or extend it? [docs/extending-firmware.md](docs/extending-firmware.md).

**At your own risk.** Tested on one Air96 V1 (USB 05AC:024F, Sinowealth SH68F90 / BYK916, firmware 1.07) from macOS. **Flashing from Windows has not been tested yet.**

## Status
- Vibe-coded with Claude and tested on one Air96 V1 on an Apple silicon Mac.
- The Windows build runs, but the Windows firmware installer is untested. Feedback is welcome.
- Only the Air96 V1 is supported. Configuration works over the USB cable only (switch in the middle position).
- Make a backup first. According to NuPhy's quick guide, Fn + X + B resets the keyboard to factory settings.

## Build from source
Requires Node.js (and Python 3 for the firmware tests).

```bash
git clone https://github.com/Jonas-Konrad/Air96-Studio.git
cd Air96-Studio/app
npm ci
npm test          # conversion, translation and patch checks, no keyboard needed
npm start         # run the app
node ../build.js  # build the Mac (Apple silicon) and Windows (x64) apps into dist/
```

On macOS, sign the app ad hoc after building: `codesign --force --deep -s - "dist/Air96 Studio-darwin-arm64/Air96 Studio.app"`. macOS blocks keyboard access at first: allow the app (or your terminal) under Privacy & Security → Input Monitoring and restart it. This is needed again after every rebuild.

## Repository layout
| Path | Content |
|---|---|
| `app/` | Electron app: `air96.js` (USB protocol), `isp.js` (bootloader and firmware installer), `main.js`, `ui/` (interface, key tables, German translation in `ui/i18n.js`) |
| `firmware/` | Patch source (`patch.py`), 8051 emulator tests (`test_patch.py`), disassembler (`d51.py`) |
| `docs/` | [User guide](docs/user-guide.md), [USB protocol](docs/protocol.md), [extending the firmware](docs/extending-firmware.md) |
| `default-profile.json` | Example backup: Windows profile adjusted for German, lights off. Load it with “Restore …” |
| `dev/` | Probing and UI test scripts used during development (need a connected keyboard) |
| `originals/` | Factory keymap, light and color dumps of the test keyboard (no firmware) |

## Contributing
Ideas and bugs: please open an [issue](https://github.com/Jonas-Konrad/Air96-Studio/issues). Pull requests and forks are welcome.

The USB protocol ([docs/protocol.md](docs/protocol.md)) was worked out from NuPhy's Windows software and by measuring the keyboard. The bootloader access follows [sinowisp](https://github.com/carlossless/sinowealth-kb-tool) by Karolis Stasaitis (MIT). No NuPhy code or firmware is included.

Not affiliated with NuPhy. Licensed under [MIT](LICENSE).
