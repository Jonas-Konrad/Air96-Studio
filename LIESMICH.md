# Air96 Studio

Programm für die NuPhy Air96, erste Version (USB 05AC:024F). Es ändert Tastenbelegung, Tastenlicht und Seitenstreifen. Alles wird in der Tastatur selbst gespeichert und gilt danach an jedem Gerät, auch über Bluetooth und ohne dieses Programm.

## Mac (Apple-Chip)
1. `Air96-Studio-Mac.dmg` öffnen und „Air96 Studio“ auf „Programme“ ziehen. (Kein ZIP: Manche Entpacker entfernen die Ausführungsrechte, dann lässt sich die App nicht öffnen.)
2. App öffnen. macOS blockiert beim ersten Start den Zugriff auf die Tastatur. Über den angezeigten Knopf „Eingabeüberwachung“ öffnen, „Air96 Studio“ einschalten und die App neu starten.

## Windows 10/11 (64 Bit)
1. `Air96-Studio-Windows.zip` vollständig entpacken, z. B. nach `C:\Programme\Air96 Studio`.
2. `Air96 Studio.exe` starten. Das Programm ist nicht signiert. Meldet sich SmartScreen, „Weitere Informationen“ und dann „Trotzdem ausführen“ wählen.
3. NuPhy Console vorher beenden, damit nicht zwei Programme gleichzeitig schreiben.

## Sprache und Umlaute
- Das Programm startet auf Englisch. Unter „Settings“ lässt es sich auf Deutsch umstellen. Diese Anleitung nennt die deutschen Bezeichnungen.
- Davon unabhängig ist das Tastaturlayout (US oder Deutsch), ebenfalls in den Einstellungen. Mit „Deutsch“ lassen sich in beiden Sprachen Ä, Ö, Ü und ß belegen. Das Layout muss zu dem in macOS oder Windows passen, denn die Tastatur sendet nur Tastennummern.
- Mit dem Layout „US“ gibt es den Reiter „Umlaute“: ä, ö, ü, Ä, Ö, Ü, ß, €, §, °, ´, ², ³ und µ lassen sich auf jede Taste oder Fn-Taste legen, z. B. Fn+A = ä. Unter Windows muss dafür das Tastaturlayout „US-International“ eingestellt sein, die Zeichen kommen dann über AltGr. Unter macOS (Layout „US“ oder „ABC“) gehen nur ß, €, §, ° und µ, weil Umlaute dort zwei Anschläge brauchen.
- Mit dem Layout „Deutsch“ gibt es stattdessen den Reiter „Sonderzeichen“: Alle Zeichen, die auf der deutschen Tastatur Shift oder AltGr (Mac: Option) brauchen, lassen sich auf eine einzelne Taste legen, z. B. Fn+Q = @, außerdem € { [ ] } \ ~ | ² ³ µ ! " § $ % & / ( ) = ? ` ° * ' ; : _ und >. Auf dem Mac fehlen ° und >, weil ^ und < > dort andere Tastencodes haben, und ~, ² und ³.

## Gut zu wissen
- Einstellen geht nur im Kabelbetrieb (Schalter hinten in der Mitte).
- Mac- und Windows-Stellung haben getrennte Belegungen und Lichtwerte.
- „Belegung löschen“ nimmt der gewählten Taste jede Funktion, getrennt für „Normal“ und „Mit Fn“. Auf der Ebene „Mit Fn“ braucht das bei Tasten ohne Fn-Belegung einen der 10 freien Plätze. „Auf Werk“ holt die Werksbelegung zurück.
- Tasten werden erst mit „Auf Tastatur speichern“ übernommen, Licht sofort.
- Vor der ersten Änderung nach jedem Programmstart wird automatisch gesichert. Mit „Einspielen“ lässt sich jede Sicherung zurückholen.
- Notfall: Fn + X + B setzt die Tastatur auf Werkseinstellungen zurück (laut NuPhy-Kurzanleitung).
- Eigene Fn-Belegungen sind für bis zu 10 zusätzliche Tasten je Profil möglich.

## Ebenen Shift, Alt und AltGr (Firmware-Erweiterung)
Unter Einstellungen → „Ebenen Shift, Alt und AltGr installieren …“ ergänzt Air96 Studio die Firmware der Tastatur (nur Air96 V1 mit Firmware 1.07). Das dauert etwa 10–30 Sekunden, das Kabel bleibt dabei stecken. Belegung und Licht bleiben erhalten, die Makroplätze 8–31 entfallen. Danach gibt es unter „Tasten“ die Ebenen „Mit Shift“, „Mit Alt“ und „Mit AltGr“ (Mac-Profil: Option links / Option rechts). Jede Taste kann dort je Profil eine eigene Belegung bekommen, z. B. für US-Zeichen auf einem deutsch eingestellten Rechner. Leere Tasten verhalten sich wie gewohnt.

„Originalfirmware wiederherstellen …“ macht alles rückgängig. Bricht ein Schreibvorgang ab, zeigt das Programm „Firmware zurückschreiben“. Vor jeder Änderung wird die komplette Firmware gesichert („Auto-Sicherungen“ → `Firmware`). Technik, Vorrang der Ebenen und Werkzeuge: [firmware/LIESMICH.md](firmware/LIESMICH.md).

## Standardprofil
`Standardprofil.json` enthält das Windows-Profil (Y/Z und Komma-Taste im Ziffernblock für Deutsch angepasst) und die Mac-Belegung vom 16.12.2026. Tastenlicht und Seitenstreifen sind in beiden Stellungen aus. Mit „Einspielen“ auf die Tastatur schreiben.

## Aus dem Quellcode bauen
Node.js installieren, dann im Ordner `app`: `npm ci`, `npm test`, `npm start` (Probelauf), `node ../bauen.js` (beide Programme nach `fertig/`). Die Mac-App danach signieren: `codesign --force --deep -s - "fertig/Air96 Studio-darwin-arm64/Air96 Studio.app"`. Zum Weitergeben als DMG packen (`hdiutil create -srcfolder … -format UDZO`). macOS verlangt nach jedem Neubau erneut die Freigabe unter „Eingabeüberwachung“.

## Protokoll (aus dem NuPhy-Treiber 1.0.3 und Messungen an der Tastatur, Firmware 1.07)
Lesen: Feature-Report 5 `05 <Befehl|80> <Adresse> 00 00 00`, dann Report 6 abholen. Schreiben: Report 6 (1032 Byte) `06 <Befehl> <Adresse> 00 40 00 00 00` + Daten; bei der Konfiguration steht statt `40` eine `00`.

| Inhalt | Befehl | Adresse |
|---|---|---|
| Konfiguration (8 Byte global, 2 × 123 Byte Profil) | 03 | B6 |
| Farbpaletten (7 Farben je Effekt) | 08 | B8 |
| Belegung Mac / Windows (256 × 4 Byte) | 04 | D4 / D8 |
| Eigene Farben je Taste (5 Sätze) | 09 | BC, C0 |

Profil: 4 = eigene Farben an, 5 = Effekt, 6 = Farbsatz (20h + Nr.), 14 bis 19 = Streifen (14 Effekt, 15 Farbe, 18 Helligkeit 0–5, 19 Tempo), ab 22 je Effekt 2 Byte (Farbe; Tempo und Helligkeit).
Tastencode: Typ, –, Modifikatoren, Code. Typ 00 Taste, 02 Verweis auf Fn-Paar (normal 132+n, Fn 180+n), 04 Medien, 06 Modifikator, 07 Maus, 0B–0E und 12 Tastaturfunktion, 20 Fn.
