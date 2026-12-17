# Shift-Ebene für die Air96 V1 (Firmware-Patch)

Die Originalfirmware 1.07 kennt nur „Normal“ und „Mit Fn“. Dieser Patch ergänzt eine dritte Ebene „Mit Shift“: Jede Taste kann je Profil (Mac/Windows) eine eigene Belegung für gehaltenes Shift bekommen, z. B. Shift + A = „1“. Air96 Studio zeigt die Ebene, sobald die gepatchte Firmware erkannt wird.

**Auf eigenes Risiko.** Getestet an einer Air96 V1 mit Firmware 1.07 (USB 05AC:024F, Chip Sinowealth SH68F90 / BYK916) am 17.12.2026. In diesem Ordner liegt keine NuPhy-Firmware, nur der Patch und Werkzeuge. Die Firmware kommt immer aus der eigenen Tastatur.

## So funktioniert es
- Der Patch umfasst 289 Byte in freiem Flash bei `0xD180`. Dazu kommt eine umgehängte Stelle: `0x67D9` (`LCALL 3B3D` = Tastenauswertung) zeigt danach auf den Patch.
- Der Patch merkt sich gehaltenes Shift links oder rechts. Bei gehaltenem Shift (und ohne Fn) ersetzt er die Belegung durch den Eintrag aus der Shift-Tabelle, sofern dort einer steht, und blendet Shift für diese Taste aus. Ein Eintrag, der selbst Shift enthält, behält Shift. Losgelassen wird immer derselbe Wert, auch wenn Shift zuerst losgelassen wird.
- Die Shift-Tabelle liegt auf der Makroseite `0xE800` (Mac `E800`, Windows `EA00`, je 128 × 4 Byte im Format der Belegung, 0 = keine Shift-Belegung). Dafür entfallen die Makroplätze 24–31. Air96 Studio schreibt die Tabelle mit Befehl 05 (wie die NuPhy Console Makros). **Mit der NuPhy Console keine Makros 24–31 anlegen**, sonst wird die Tabelle überschrieben.
- Der Bootloader (`0xF000`–`0xFFFF`) wird nie verändert.

## Dateien
- `patch.py`: der Patch als 8051-Assembler im Python-Format. `python3 patch.py ausgelesen.hex shift.hex` baut aus der eigenen Firmware das gepatchte Abbild und prüft vorher Einhängepunkt und freien Platz.
- `test_patch.py`: ein kleiner 8051-Emulator mit 22 Fällen (Reihenfolge Drücken/Loslassen, linkes/rechtes Shift, Fn, beide Profile, leere Tabelle = Original). Aufruf: `python3 test_patch.py ausgelesen.hex`.
- `d51.py`: Disassembler zum Nachprüfen, z. B. `python3 d51.py shift.hex 67d9 1`.

## Aufspielen (Mac oder Windows)
Werkzeug: [sinowisp](https://github.com/carlossless/sinowealth-kb-tool) (früher sinowealth-kb-tool, Air96 V1 dort als getestet geführt). Zum Bauen wird Rust gebraucht (`brew install rust`, dann `cargo build --release`). Die Tastatur hängt dabei am Kabel, Schalter in der Mitte.

1. Auslesen und gut aufheben (ändert nichts): `sinowisp read -d nuphy-air96 original.hex`
2. Patch bauen und prüfen: `python3 test_patch.py original.hex` und `python3 patch.py original.hex shift.hex`
3. Schreiben: `sinowisp write -d nuphy-air96 shift.hex`. Dabei nicht ausstecken. Der Bootloader löscht die Firmware, schreibt sie, liest sie zurück und schaltet sie erst ganz am Ende frei.
4. Kontrolle: `sinowisp read -d nuphy-air96 -s full nachher.hex`. Danach meldet sich die Tastatur wieder normal, und Air96 Studio zeigt „Mit Shift“.

## Zurück zum Original
`sinowisp write -d nuphy-air96 original.hex`

Das geht auch, wenn die Tastatur nicht mehr tippt, denn der Bootloader bleibt erhalten. Bricht ein Schreibvorgang ab, startet die Tastatur im Bootloader, und man schreibt einfach noch einmal. Belegung und Licht stehen im selben Flash. Mit `original.hex` kommt der Stand vom Auslesen zurück.
