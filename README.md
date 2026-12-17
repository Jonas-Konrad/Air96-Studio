# Air96 Studio

Unofficial configuration app for the **NuPhy Air96, first version (V1)**. It changes key assignments, key backlight and side lights. Everything is stored in the keyboard itself, so it keeps working on any computer and without this app.

![Air96 Studio](bilder/titelbild.png)

The app is in **English** by default and can be switched to German under Settings. The detailed guide ([LIESMICH.md](LIESMICH.md)) is in German.

## Features
- Assign characters, shortcuts, media keys, mouse buttons or nothing at all to any key
- Separate profiles for the Mac and Windows switch positions, plus an Fn layer (up to 10 additional keys per profile)
- Backlight effects, brightness, speed, and individual colors per key
- Side light effect, color, brightness and speed
- English and German interface; US and German keyboard layout (Ä, Ö, Ü, ß) in either language
- With the US layout: a “German” tab puts ä, ö, ü, Ä, Ö, Ü, ß, €, §, °, ´, ², ³ and µ on any key or Fn key (Windows: set the layout to “US-International”; macOS: ß, €, §, ° and µ)
- With the German layout: a “Symbols” tab puts every character that needs Shift or AltGr (Mac: Option) on a single key, e.g. @ € { [ ] } \ ~ | ² ³ µ ! " § $ % & / ( ) = ? ` ° * ' ; : _ >
- Backup and restore; an automatic backup is made before the first change after each start

## Shift, Alt and AltGr layers (firmware extension)
Settings → "Install Shift, Alt and AltGr layers …" reads the keyboard's own firmware through the bootloader, checks that it is the known 1.07, adds a small patch and writes it back, verified by read-back. The Keys tab then has the layers "With Shift", "With Alt" and "With AltGr". Each key can have its own assignment per profile while that modifier is held, for example to type US characters on a PC set to German. "Restore original firmware …" undoes everything. Macro slots 8–31 are used for the layer tables. The bootloader is never written. At your own risk. Details (German): [firmware/LIESMICH.md](firmware/LIESMICH.md). Bootloader protocol after [sinowisp](https://github.com/carlossless/sinowealth-kb-tool) (MIT).

## Status
- Vibe-coded with Claude and tested on one Air96 V1 (USB 05AC:024F, firmware 1.07) on an Apple silicon Mac.
- **The Windows version builds, but has not been tested yet.** Feedback is welcome.
- Only the Air96 V1 is supported. Configuration works over USB cable only.
- Use at your own risk. Make a backup first. According to NuPhy's quick guide, Fn + X + B resets the keyboard to factory settings.

## Run it
Requires Node.js.

```bash
git clone https://github.com/Jonas-Konrad/Air96-Studio.git
cd Air96-Studio/app
npm ci
npm start
```

macOS blocks access to keyboards at first: allow the app (or your terminal, when started from there) under Privacy & Security > Input Monitoring, then restart it. `node ../bauen.js` builds the Mac (Apple silicon) and Windows (x64) apps into `fertig/`.

## Contributing
Ideas and bugs: please open an [issue](https://github.com/Jonas-Konrad/Air96-Studio/issues). Pull requests and forks are welcome. I build in suggestions when I find the time.

The USB protocol is documented in [LIESMICH.md](LIESMICH.md). It was worked out from NuPhy's own Windows software and by measuring the keyboard. No NuPhy code is included.

Not affiliated with NuPhy. Licensed under [MIT](LICENSE).
