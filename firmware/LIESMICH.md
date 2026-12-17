# Zusatzebenen Shift, Alt und AltGr für die Air96 V1 (Firmware-Patch)

Die Originalfirmware 1.07 kennt nur „Normal“ und „Mit Fn“. Dieser Patch ergänzt drei Ebenen. Jede Taste kann je Profil (Mac/Windows) eine eigene Belegung bekommen für:
- gehaltenes **Shift** (links oder rechts),
- gehaltenes **Alt** links (Mac: Option links),
- gehaltenes **AltGr** = Alt rechts (Mac: Option rechts).

Ein Beispiel: Windows steht auf Deutsch, die Tastatur soll aber wie eine US-Tastatur schreiben. Dann legt man Shift + 2 auf „@“, Shift + 7 auf „&“ und so weiter.

**Am einfachsten geht das mit Air96 Studio:** Unter Einstellungen → „Ebenen Shift, Alt und AltGr installieren …“ wird die eigene Firmware ausgelesen, geprüft, ergänzt und zurückgeschrieben. Danach stehen die Ebenen unter „Tasten“ bereit. „Originalfirmware wiederherstellen …“ macht alles rückgängig, einschließlich der Werks-Makros.

**Auf eigenes Risiko.** Getestet am 17.12.2026 an einer Air96 V1 mit Firmware 1.07 (USB 05AC:024F, Chip Sinowealth SH68F90 / BYK916). Unbekannte Firmware lehnt der Installer ab. In diesem Ordner liegt keine NuPhy-Firmware, nur der Patch und Werkzeuge. Die Firmware kommt immer aus der eigenen Tastatur.

## So funktioniert es
- **Patch:** 383 Byte in freiem Flash bei `0xD180`. Dazu kommt eine umgehängte Stelle: `0x67D9` (`LCALL 3B3D` = Tastenauswertung) zeigt danach auf den Patch.
- **Was er tut:** Der Patch merkt sich, welche Modifikatoren gehalten werden. Ist für die Taste in der passenden Ebene etwas eingetragen, wird dieser Wert gesendet. Der Modifikator der Ebene wird für diese Taste ausgeblendet, außer der Eintrag enthält ihn selbst (z. B. AltGr + Q). Losgelassen wird immer derselbe Wert, auch wenn der Modifikator zuerst losgelassen wird.
- **Vorrang:** Fn vor AltGr vor Alt vor Shift. Hat die Ebene des stärksten gehaltenen Modifikators für die Taste keinen Eintrag, verhält sich die Taste normal.
- **Tabellen:** Sie liegen auf Makroseiten, je 2 Profile × 128 Tasten × 4 Byte im Format der Belegung (0 = keine eigene Belegung):

  | Ebene | Adresse | ersetzt Makroplätze |
  |---|---|---|
  | Shift | `0xE800` | 24–31 |
  | Alt | `0xE400` | 16–23 |
  | AltGr | `0xE000` | 8–15 |

  Air96 Studio schreibt die Tabellen mit Befehl 05, wie die NuPhy Console ihre Makros. **Mit der NuPhy Console keine Makros 8–31 anlegen**, sonst werden die Tabellen überschrieben. Makros 0–7 bleiben nutzbar.
- **Bootloader:** `0xF000`–`0xFFFF` wird nie verändert.
- **Version 1** (nur Shift, Code ab `0xD180` mit Kennung `0D91`) wird erkannt. Beim Update bleibt ihre Shift-Tabelle erhalten.

## Wenn etwas schiefgeht
- **Abbruch beim Schreiben:** Bricht das Schreiben ab (Kabel gezogen), bleibt die Tastatur im Bootloader. Air96 Studio zeigt dann „Die Air96 ist im Bootloader-Modus“ mit dem Knopf „Firmware zurückschreiben“. Der Knopf nimmt die zuletzt gesicherte Firmware.
- **Sicherungen:** Air96 Studio legt vor jeder Änderung eine Sicherung der kompletten Firmware an, im Sicherungsordner unter `Firmware/`.
- **Ohne Air96 Studio:** [sinowisp](https://github.com/carlossless/sinowealth-kb-tool) kann jede Sicherung zurückschreiben. Die Sicherung dazu vorher auf die Firmware kürzen: `head -c 61440 Sicherung.bin > fw.bin`, dann `sinowisp write -d nuphy-air96 --format bin fw.bin`.

## Dateien
- `patch.py`: der Patch als 8051-Assembler im Python-Format. `python3 patch.py ausgelesen.hex gepatcht.hex` baut aus einer mit sinowisp gelesenen Firmware das gepatchte Abbild.
- `test_patch.py`: 8051-Emulator mit 38 Fällen (Reihenfolge Drücken/Loslassen, alle Modifikatoren, Vorrang, Fn, beide Profile, leere Tabellen = Original). Aufruf: `python3 test_patch.py ausgelesen.hex`.
- `d51.py`: kleiner Disassembler zum Nachprüfen, z. B. `python3 d51.py gepatcht.hex 67d9 1`.

Der Bootloader-Zugriff in Air96 Studio (`app/isp.js`) folgt dem Protokoll von sinowisp (Karolis Stasaitis, MIT-Lizenz).
