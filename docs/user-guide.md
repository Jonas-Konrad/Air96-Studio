# User guide

Air96 Studio configures the NuPhy Air96, first version (USB 05AC:024F). Everything is stored in the keyboard and works afterwards on any device, also over Bluetooth and without this app.

## Install
### Mac (Apple silicon)
1. Open the DMG and drag “Air96 Studio” to Applications. (Avoid ZIP files from other unpackers: some drop the execute permission and the app won't open.)
2. Open the app. macOS blocks keyboard access on first start. Use the button shown to open Input Monitoring, turn on “Air96 Studio” and restart the app. If it is already on, remove it with “–” and add it again with “+”.

### Windows 10/11 (64 bit)
1. Unzip the Windows ZIP completely, e.g. to `C:\Program Files\Air96 Studio`.
2. Start `Air96 Studio.exe`. The app is not signed. If SmartScreen appears, choose “More info” and “Run anyway”.
3. Quit NuPhy Console first so that two programs don't write at the same time.

## Language and keyboard layout
- The app starts in English. Settings → Language switches it to German.
- The keyboard layout (US or German) is a separate setting. It must match the layout set in macOS or Windows, because the keyboard only sends key numbers. With “German”, Ä, Ö, Ü and ß can be assigned in either language.
- US layout: the “German” tab puts ä, ö, ü, Ä, Ö, Ü, ß, €, §, °, ´, ², ³ and µ on any key or Fn key, e.g. Fn+A = ä. On Windows set the layout to “US-International” (the characters come via AltGr). On macOS (“U.S.” or “ABC”) only ß, €, §, ° and µ work, because umlauts need two keystrokes there.
- German layout: the “Symbols” tab puts every character that needs Shift or AltGr (Mac: Option) on a single key, e.g. Fn+Q = @. On the Mac, ° and > (^ and < > use other key codes there), ~, ² and ³ are missing.

## Good to know
- Configuration only works over the cable (switch on the back in the middle position).
- The Mac and Windows switch positions have separate key assignments and light settings.
- “Clear assignment” removes every function from the selected key, separately for each layer. On “With Fn” this needs one of the 10 free Fn slots for keys without an Fn assignment. “Reset key” restores the factory assignment.
- Keys are written with “Save to keyboard”; light changes are saved immediately.
- Before the first change after each app start, a backup is made automatically (“Auto backups”). “Restore …” loads any backup.
- Emergency: Fn + X + B resets the keyboard to factory settings (according to NuPhy's quick guide).

## Shift, Alt and AltGr layers
Settings → “Install Shift, Alt and AltGr layers …” extends the keyboard firmware (Air96 V1 with firmware 1.07 only). It takes about 10–30 seconds; keep the cable plugged in. Key assignments and lights are kept, macro slots 8–31 are used for the layer tables.

Afterwards the Keys tab has the layers “With Shift”, “With Alt” and “With AltGr” (Mac profile: “With Option” and “With Right Option”). Every key can get its own assignment per profile. Empty keys behave as usual. An assignment is sent without the layer's modifier unless it contains that modifier itself. The layer only works if some key sends that modifier under “Normal”; the app warns if none does (for example, in the Mac profile, set the key right of the space bar to “Right Option” for the AltGr layer).

“Restore original firmware …” undoes everything. If writing is interrupted, the app shows “The Air96 is in bootloader mode” with “Write firmware back”, which writes back the last saved firmware. A full firmware backup is saved before every change (Auto backups → `Firmware`). Technical details: [../firmware/README.md](../firmware/README.md).

## Default profile
`default-profile.json` contains a Windows profile with Y/Z and the numpad comma adjusted for German and all lights off in both switch positions. Load it with “Restore …”.
