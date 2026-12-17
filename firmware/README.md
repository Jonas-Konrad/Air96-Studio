# Custom firmware: Shift, Alt and AltGr layers for the Air96 V1

The stock firmware 1.07 only knows “Normal” and “With Fn”. This patch adds three layers. Every key can get its own assignment per profile (Mac/Windows) for:
- held **Shift** (left or right),
- held **left Alt** (Mac: left Option),
- held **AltGr** = right Alt (Mac: right Option).

Example: Windows is set to German, but the keyboard should type like a US keyboard. Put “@” on Shift + 2, “&” on Shift + 7 and so on.

**Easiest way: Air96 Studio.** Settings → “Install Shift, Alt and AltGr layers …” reads your own firmware, checks it, patches it and writes it back. The layers then appear under “Keys”. “Restore original firmware …” undoes everything, including the factory macros.

**At your own risk.** Tested on 17 Dec 2026 on an Air96 V1 with firmware 1.07 (USB 05AC:024F, Sinowealth SH68F90 / BYK916, 8051 core, 64 KB flash). The installer rejects unknown firmware. This folder contains no NuPhy firmware, only the patch and tools. The firmware always comes from your own keyboard.

## How it works
- **Space:** The stock firmware leaves 0xD180–0xD3FF (640 bytes) of flash unused. The patch (383 bytes) lives there. One call is redirected: `0x67D9` (`LCALL 3B3D` = key processing) now calls the patch, which calls `3B3D` itself.
- **What it does:** The patch tracks which modifiers are held. If the matching layer has an entry for the key, that value is sent instead. The layer's modifier is hidden for this key unless the entry contains it itself (e.g. AltGr + Q). The same value is always released, even if the modifier is let go first.
- **Priority:** Fn > AltGr > Alt > Shift. If the layer of the strongest held modifier has no entry for the key, the key behaves normally.
- **Tables:** They sit on macro flash pages, 2 profiles × 128 keys × 4 bytes in keymap format (0 = no own assignment), Mac at the page start, Windows at +0x200:

  | Layer | Address | Replaces macro slots |
  |---|---|---|
  | Shift | `0xE800` | 24–31 |
  | Alt | `0xE400` | 16–23 |
  | AltGr | `0xE000` | 8–15 |

  Air96 Studio writes the tables with USB command 05, the same way NuPhy Console writes macros, so changing assignments needs no reflash. **Don't create macros 8–31 in NuPhy Console**, or the tables get overwritten. Macros 0–7 remain usable.
- **Bootloader:** `0xF000`–`0xFFFF` is never changed.
- **Version 1** (Shift only, code at `0xD180` starting with signature `0D91`) is detected. Upgrading keeps its Shift table.

## If something goes wrong
- **Interrupted write:** If writing stops (cable pulled), the keyboard stays in the bootloader. Air96 Studio then shows “The Air96 is in bootloader mode” with “Write firmware back”, which writes the last saved firmware.
- **Backups:** Air96 Studio saves the complete firmware before every change, in the backup folder under `Firmware/`.
- **Without Air96 Studio:** [sinowisp](https://github.com/carlossless/sinowealth-kb-tool) can write back any backup. Cut the backup to the firmware part first: `head -c 61440 backup.bin > fw.bin`, then `sinowisp write -d nuphy-air96 --format bin fw.bin`.

## Files
- `patch.py`: the patch as 8051 assembly in a small Python DSL. `python3 patch.py dump.hex patched.hex` builds the patched image from a firmware read with sinowisp.
- `test_patch.py`: 8051 emulator with 38 scenarios (press/release order, all modifiers, priority, Fn, both profiles, empty tables = original). Run `python3 test_patch.py dump.hex`.
- `d51.py`: small disassembler for checking, e.g. `python3 d51.py patched.hex 67d9 1`.

Want to change or extend the patch? See [../docs/extending-firmware.md](../docs/extending-firmware.md).

The bootloader access in Air96 Studio (`app/isp.js`) follows the protocol of sinowisp (Karolis Stasaitis, MIT license).
