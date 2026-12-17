// Texts are written in German in the source; this table holds the English ones (default language).
// Missing entries are shown in German; npm test fails if one is missing.
(function (root) {
  'use strict';
  const EN = {
    // Ebenen Shift, Alt, AltGr und Installer
    'Ebenen Shift, Alt und AltGr in die Tastatur installieren?': 'Install the Shift, Alt and AltGr layers on the keyboard?',
    'Die Firmware der Tastatur wird ausgelesen, geprüft, angepasst und neu geschrieben (etwa 30 Sekunden). Belegung und Licht bleiben erhalten, die Makroplätze 8–31 werden geleert. Währenddessen das Kabel nicht ziehen. Der Bootloader wird nicht verändert; bricht etwas ab, lässt sich die Firmware hier erneut schreiben. Nur für die Air96 V1 mit Firmware 1.07, auf eigenes Risiko.': 'The keyboard firmware is read, checked, modified and written back (about 30 seconds). Key assignments and lighting are kept, macro slots 8–31 are cleared. Do not unplug the cable meanwhile. The bootloader is not changed; if anything fails, the firmware can be written again here. Only for the Air96 V1 with firmware 1.07, at your own risk.',
    'Die Firmware der Tastatur kennt diese Ebene nicht. Es wurde nichts geschrieben.': 'The keyboard firmware does not know this layer. Nothing was written.',
    'Option rechts': 'Right Option',
    'wie gewohnt': 'as usual',
    'Leere Tasten verhalten sich mit gedrückter {0}-Taste wie gewohnt. Eine Belegung dieser Ebene kommt ohne {0} an, außer sie enthält {0} selbst.': 'Empty keys behave as usual while {0} is held. An assignment on this layer is sent without {0} unless it contains {0} itself.',
    'Mit {0}': 'With {0}',
    'Diese Ebene braucht eine Erweiterung der Firmware. Klicken zum Installieren.': 'This layer needs a firmware extension. Click to install.',
    'Ebene leeren': 'Clear layer',
    'Keine eigene Belegung in dieser Ebene': 'No own assignment on this layer',
    'Die Taste verhält sich in dieser Ebene wieder wie gewohnt': 'The key behaves as usual again on this layer',
    '1.07 mit Shift-Ebene (alte Version)': '1.07 with Shift layer (old version)',
    '1.07 mit Ebenen Shift, Alt und AltGr': '1.07 with Shift, Alt and AltGr layers',
    'Ebenen Shift, Alt und AltGr installieren …': 'Install Shift, Alt and AltGr layers …',
    'Ebenen Shift, Alt und AltGr installiert': 'Shift, Alt and AltGr layers installed',
    'Es läuft schon ein Vorgang.': 'Another operation is running.',
    'Firmware nicht erkannt ({0}). Es wurde nichts geändert.': 'Firmware not recognised ({0}). Nothing was changed.',
    'Keine Firmware-Sicherung gefunden. Bitte die Tastatur mit dem NuPhy-Updater oder sinowisp neu bespielen.': 'No firmware backup found. Please reflash the keyboard with the NuPhy updater or sinowisp.',
    'Die Tastatur meldet sich nach dem Schreiben nicht. Bitte kurz aus- und wieder einstecken.': 'The keyboard does not respond after writing. Please unplug it briefly and plug it back in.',
    'Installieren': 'Install',
    'Wiederherstellen': 'Restore',
    'Originalfirmware wiederherstellen?': 'Restore the original firmware?',
    'Auszug unvollständig': 'incomplete read',
    'Unbekannter Bootloader': 'unknown bootloader',
    'Unbekannte Firmware (nur 1.07 wird unterstützt)': 'unknown firmware (only 1.07 is supported)',
    'Abbild fehlerhaft': 'image check failed',
    'Bootloader der Tastatur meldet sich nicht.': 'The keyboard bootloader does not respond.',
    'Lesen im Bootloader fehlgeschlagen': 'Reading in the bootloader failed',
    'Zurücklesen weicht ab (Adresse {0}). Die Tastatur bleibt im Bootloader, die Firmware kann erneut geschrieben werden.': 'Read-back differs (address {0}). The keyboard stays in the bootloader; the firmware can be written again.',
    'Firmware wird geändert. Kabel nicht ziehen.': 'Changing firmware. Do not unplug the cable.',
    'Die Air96 ist im Bootloader-Modus': 'The Air96 is in bootloader mode',
    'Die Firmware ist nicht aktiv, z. B. nach einem abgebrochenen Schreibvorgang. „Firmware zurückschreiben“ prüft die Tastatur und schreibt die letzte gesicherte Firmware zurück.': 'The firmware is not active, for example after an interrupted write. "Write firmware back" checks the keyboard and writes back the last saved firmware.',
    'Bitte zuerst die geänderten Tasten speichern oder verwerfen.': 'Please save or discard the changed keys first.',
    'Firmware': 'Firmware',
    '1.07 mit Shift-Ebene': '1.07 with Shift layer',
    '1.07 (Original)': '1.07 (original)',
    'Originalfirmware wiederherstellen …': 'Restore original firmware …',
    'Firmware zurückschreiben': 'Write firmware back',
    'Bootloader wird gestartet …': 'Starting bootloader …',
    'Firmware wird gelesen und geprüft …': 'Reading and checking firmware …',
    'Firmware wird geschrieben …': 'Writing firmware …',
    'Geschriebene Firmware wird geprüft …': 'Verifying written firmware …',
    'Tastatur startet neu …': 'Keyboard is restarting …',
    'Bitte warten …': 'Please wait …',
    'Originalfirmware wiederhergestellt': 'Original firmware restored',
    'Firmware zurückgeschrieben': 'Firmware written back',
    // keys
    'Leertaste': 'Space', 'Druck': 'PrtSc', 'Rollen': 'ScrLk', 'Einfg': 'Ins', 'Pos1': 'Home', 'Bild ↑': 'PgUp', 'Bild ↓': 'PgDn', 'Entf': 'Del', 'Ende': 'End', 'Menü': 'Menu',
    'Strg': 'Ctrl', 'Strg R': 'Ctrl R', 'AltGr': 'Alt R', 'Strg+': 'Ctrl+', 'AltGr+': 'Alt R+',
    'Shift links': 'Left Shift', 'Shift rechts': 'Right Shift', 'Ctrl links': 'Left Ctrl', 'Ctrl rechts': 'Right Ctrl', 'Win links': 'Left Win', 'Opt links': 'Left Opt', 'Alt links': 'Left Alt', 'Cmd links': 'Left Cmd', 'Alt rechts': 'Right Alt', 'Cmd rechts': 'Right Cmd',
    // media, mouse, keyboard functions
    'Titel zurück': 'Previous track', 'Titel vor': 'Next track', 'Stopp': 'Stop', 'Stumm': 'Mute', 'Leiser': 'Volume down', 'Lauter': 'Volume up', 'Bildschirm dunkler': 'Screen dimmer', 'Bildschirm heller': 'Screen brighter', 'Diktat': 'Dictate',
    'Mediaplayer': 'Media player', 'E-Mail': 'Email', 'Rechner': 'Calculator', 'Dateimanager': 'File manager', 'Websuche': 'Web search', 'Startseite': 'Home page', 'Browser zurück': 'Browser back', 'Browser vor': 'Browser forward', 'Neu laden': 'Reload', 'Favoriten': 'Favorites',
    'Linksklick': 'Left click', 'Rechtsklick': 'Right click', 'Mittelklick': 'Middle click', 'Maus zurück': 'Mouse back', 'Maus vor': 'Mouse forward', 'Medien {0}': 'Media {0}', 'Maus {0}': 'Mouse {0}',
    'Licht heller': 'Light brighter', 'Licht dunkler': 'Light dimmer', 'Licht Effekt': 'Light effect', 'Licht Farbe': 'Light color', 'Licht Tempo +': 'Light speed +', 'Licht Tempo −': 'Light speed −', '2,4 GHz': '2.4 GHz', 'Akku anzeigen': 'Show battery', 'Akku dauerhaft': 'Battery always on', 'Suche (Mac)': 'Search (Mac)', 'Win-Taste sperren': 'Lock Win key',
    'Intern 11': 'Internal 11', 'Intern 18': 'Internal 18', 'Standby aus (mit X)': 'Sleep off (with X)', 'Standby an (mit X)': 'Sleep on (with X)', 'F-Tasten umschalten (mit X)': 'Toggle F keys (with X)', 'Keine Funktion': 'No function',
    // shortcuts
    'Kopieren': 'Copy', 'Einfügen': 'Paste', 'Ausschneiden': 'Cut', 'Rückgängig': 'Undo', 'Wiederholen': 'Redo', 'Alles markieren': 'Select all', 'Speichern': 'Save', 'Suchen': 'Find', 'Drucken': 'Print', 'Neuer Tab': 'New tab', 'Tab schließen': 'Close tab',
    'Bereich fotografieren': 'Capture area', 'Foto in Zwischenablage': 'Capture to clipboard', 'Aufnahme-Menü': 'Capture menu', 'Spotlight': 'Spotlight', 'Bildschirm sperren': 'Lock screen', 'Mission Control': 'Mission Control', 'App-Wechsler': 'App switcher', 'Emoji': 'Emoji', 'Programm beenden': 'Quit app',
    'Zwischenablage-Verlauf': 'Clipboard history', 'Desktop zeigen': 'Show desktop', 'Explorer': 'Explorer', 'Aufgabenansicht': 'Task view', 'Fenster schließen': 'Close window', 'Task-Manager': 'Task Manager',
    // groups
    'Zeichen': 'Characters', 'Steuerung': 'Control', 'F-Tasten': 'F keys', 'Ziffernblock': 'Numpad', 'Kürzel': 'Shortcuts', 'Medien': 'Media', 'Maus': 'Mouse', 'Tastatur': 'Keyboard', 'Umlaute': 'German', 'Sonderzeichen': 'Symbols',
    // effects, colors
    'Aus': 'Off', 'Dauerlicht': 'Solid', 'Atmend': 'Breathing', 'Regenbogenrad': 'Rainbow wheel', 'Regenbogen-Roulette': 'Rainbow roulette', 'Wegblitzen': 'Flash away', 'Wellenringe': 'Ripples', 'Sternenfunkeln': 'Twinkling stars', 'Neonstrom': 'Neon stream', 'Reaktion auf Tasten': 'Reactive', 'Sinuswelle': 'Sine wave', 'Windmühle': 'Windmill', 'Bunter Wasserfall': 'Colorful waterfall', 'Blüte': 'Blossom',
    'Regenbogen': 'Rainbow', 'Farbzyklus': 'Color cycle', 'Einfarbig': 'Single color', 'Farbe läuft': 'Running color', 'Rot': 'Red', 'Grün': 'Green', 'Blau': 'Blue', 'Gelb': 'Yellow', 'Pink': 'Pink', 'Hellblau': 'Light blue', 'Orange': 'Orange',
    // window
    'Suche Tastatur …': 'Looking for keyboard …', 'Schalterstellung der Tastatur': 'Keyboard switch position', 'Bereich': 'Section', 'Tasten': 'Keys', 'Tastenlicht': 'Key lights', 'Seitenstreifen': 'Side lights', 'Sichern …': 'Back up …', 'Einspielen …': 'Restore …', 'Auto-Sicherungen': 'Auto backups', 'Einstellungen': 'Settings',
    'Verwerfen': 'Discard', 'Auf Tastatur speichern': 'Save to keyboard', 'Eingabeüberwachung öffnen': 'Open Input Monitoring', 'App neu starten': 'Restart app', 'Fertig': 'Done',
    'Sprache': 'Language', 'Tastaturlayout': 'Keyboard layout', 'Deutsch (Ä Ö Ü ß)': 'German (Ä Ö Ü ß)', 'US': 'US',
    'Muss zum Tastaturlayout passen, das in macOS oder Windows eingestellt ist. Für Ä, Ö, Ü und ß „Deutsch“ wählen. Die Programmsprache spielt dafür keine Rolle.': 'Must match the keyboard layout set in macOS or Windows. Choose “German” for Ä, Ö, Ü and ß. The app language does not matter for this.',
    'Für das US-Layout: In Windows das Tastaturlayout „US-International“ einstellen. Die Zeichen kommen dann über AltGr, z. B. ä = AltGr+Q. Mit gedrückter Shift-Taste entstehen auch die Großbuchstaben.': 'For the US layout: set the Windows keyboard layout to “US-International”. The characters then come via AltGr, e.g. ä = AltGr+Q. Holding Shift gives the capital letters too.',
    'Für das Layout „US“ oder „ABC“ in macOS. Ä, Ö und Ü brauchen dort zwei Anschläge (Option+U, dann der Buchstabe) und lassen sich deshalb nicht auf eine Taste legen.': 'For the “U.S.” or “ABC” layout in macOS. Ä, Ö and Ü take two keystrokes there (Option+U, then the letter), so they cannot be put on a single key.',
    'Zeichen, für die man auf der deutschen Tastatur Shift oder AltGr (Mac: Option) braucht. Sie liegen dann ohne Zusatztaste auf einer Taste, z. B. Fn+Q = @.': 'Characters that need Shift or AltGr (Mac: Option) on a German keyboard. They then sit on a key without an extra modifier, e.g. Fn+Q = @.',
    'Layout: Deutsch': 'Layout: German', 'Layout: US': 'Layout: US', 'Ä, Ö, Ü und ß anzeigen (Layout Deutsch)': 'Show Ä, Ö, Ü and ß (German layout)',
    'Air96 verbunden': 'Air96 connected', 'Nicht verbunden': 'Not connected',
    'macOS blockiert den Zugriff auf die Air96': 'macOS is blocking access to the Air96', 'Die Air96 antwortet nicht': 'The Air96 is not responding',
    'Die Tastatur ist angeschlossen. Schalte unter Datenschutz & Sicherheit → Eingabeüberwachung „Air96 Studio“ ein und starte die App danach neu. Ist der Eintrag schon eingeschaltet, entferne ihn mit „–“ und füge die App mit „+“ neu hinzu. Das Programm zeichnet keine Tastendrücke auf.': 'The keyboard is connected. Turn on “Air96 Studio” under Privacy & Security → Input Monitoring, then restart the app. If it is already turned on, remove the entry with “–” and add the app again with “+”. This app does not record keystrokes.',
    'Es wird automatisch erneut versucht.': 'Trying again automatically.', 'Air96 per USB-Kabel anschließen': 'Connect the Air96 with a USB cable',
    'Gefunden wurde „{0}“. Dieses Programm schreibt nur auf die Air96 (erste Version).': 'Found “{0}”. This app only writes to the Air96 (first version).',
    'Der Schalter hinten muss in der mittleren Stellung (Kabelbetrieb) stehen. Über Bluetooth und 2,4 GHz lässt sich die Tastatur nicht einstellen. Gespeicherte Einstellungen gelten aber auch dort.': 'The switch on the back must be in the middle position (wired). The keyboard cannot be configured over Bluetooth or 2.4 GHz, but saved settings apply there too.',
    'Der Schalter an der Tastatur steht auf {0}. Du bearbeitest das andere Profil.': 'The keyboard switch is set to {0}. You are editing the other profile.',
    'Leere Tasten verhalten sich mit gedrückter Fn-Taste wie ohne.': 'Blank keys behave the same with and without Fn.', 'Taste anklicken und neue Belegung wählen.': 'Click a key and choose a new assignment.', 'Ein Punkt markiert Tasten, die vom Werkszustand abweichen.': 'A dot marks keys that differ from the factory setting.',
    'Tasten anklicken oder überstreichen, um sie einzufärben.': 'Click or drag across keys to color them.', 'Änderungen am Licht werden sofort in der Tastatur gespeichert.': 'Light changes are saved to the keyboard immediately.', 'Änderungen an den Streifen werden sofort in der Tastatur gespeichert.': 'Side light changes are saved to the keyboard immediately.',
    '1 Taste geändert': '1 key changed', '{0} Tasten geändert': '{0} keys changed', 'Taste {0}, Belegung {1}': 'Key {0}, assigned to {1}', 'wie ohne Fn': 'same as without Fn',
    'Ebene': 'Layer', 'Normal': 'Normal', 'Mit Fn': 'With Fn', 'Alle auf Werk': 'Reset all', 'Belegung': 'Assignment', 'Taste {0}': 'Key {0}', 'Keine eigene Fn-Belegung': 'No Fn assignment', 'Jetzt Taste drücken …': 'Press a key now …', 'Taste drücken': 'Press a key', 'Belegung löschen': 'Clear assignment',
    'Die Taste tut mit gedrückter Fn-Taste nichts mehr': 'The key will do nothing while Fn is held', 'Die Taste tut nichts mehr': 'The key will do nothing', 'Auf Werk': 'Reset key', 'Taste für das Kürzel': 'Key for the shortcut', 'Taste wählen': 'Choose key', 'Eigenes Kürzel:': 'Custom shortcut:',
    'Diese Taste lässt sich nicht übernehmen. Bitte aus der Liste wählen.': 'This key cannot be captured. Please choose it from the list.',
    'Eigene Farben je Taste': 'Custom color per key', 'Effekt {0}': 'Effect {0}', 'Effekt': 'Effect', 'Farben': 'Colors', 'Malfarbe': 'Paint color', 'Licht aus': 'Light off', 'Alle Tasten färben': 'Color all keys', 'Alle aus': 'All off', 'Farbsatz': 'Color set', 'Einstellung': 'Adjust', 'Helligkeit': 'Brightness', 'Tempo': 'Speed', 'Farbe': 'Color', 'Bunt': 'Multicolor', 'Gewählte Farbe ändern': 'Change selected color', 'Dieser Effekt ist immer bunt.': 'This effect is always multicolor.',
    'Im {0}-Profil gibt es keine Fn-Taste mehr. Bitte eine Taste mit Fn belegen.': 'The {0} profile has no Fn key left. Please assign Fn to a key.', 'In der Tastatur gespeichert': 'Saved to keyboard', 'Gesichert: {0}': 'Backed up: {0}', 'Eingespielt: {0}': 'Restored: {0}', 'Alle 10 freien Fn-Plätze sind belegt.': 'All 10 free Fn slots are in use.',
    // dialogs
    'Das ist keine Sicherung von Air96 Studio.': 'This is not an Air96 Studio backup.', 'Die Sicherung ist unvollständig ({0}).': 'The backup is incomplete ({0}).', 'Die Sicherung ist beschädigt ({0}: {1}).': 'The backup is damaged ({0}: {1}).', 'Ungültige Belegung.': 'Invalid assignment.',
    'Einstellungen sichern': 'Back up settings', 'Air96-Sicherung': 'Air96 backup', 'Sicherung einspielen': 'Restore backup', 'Einspielen': 'Restore', 'Abbrechen': 'Cancel', 'Sicherung auf die Tastatur schreiben?': 'Write backup to the keyboard?', 'Belegung und Licht der Tastatur werden ersetzt. Der jetzige Stand wird vorher automatisch gesichert.': 'Key assignments and lights on the keyboard will be replaced. The current state is backed up automatically first.',
    'Zurück': 'Go back', 'Geänderte Tasten sind noch nicht auf der Tastatur gespeichert.': 'Changed keys have not been saved to the keyboard yet.',
    // errors from the keyboard protocol
    'falsche Länge': 'wrong length', 'Prüfmarke fehlt': 'check mark missing', 'Belegung fast leer': 'assignments almost empty', 'unbekannte Tastatur': 'unknown keyboard', 'Keine Air96 per USB-Kabel gefunden.': 'No Air96 found over USB cable.', 'Tastatur lässt sich nicht öffnen: {0}': 'Cannot open keyboard: {0}', 'unerwartete Antwort': 'unexpected response', 'Daten nicht stabil': 'data not stable', 'Lesen fehlgeschlagen ({0}: {1})': 'Reading failed ({0}: {1})', 'Schreiben abgebrochen ({0}: {1})': 'Writing cancelled ({0}: {1})', 'Rücklesen weicht ab': 'read-back differs', 'Schreiben fehlgeschlagen ({0}: {1})': 'Writing failed ({0}: {1})',
    'Ungültiger Wert: {0}': 'Invalid value: {0}', 'Profil': 'profile', 'Streifen-Effekt': 'side light effect', 'Streifen-Farbe': 'side light color', 'Streifen-Helligkeit': 'side light brightness', 'Streifen-Tempo': 'side light speed', 'LED': 'LED', 'Farbwert': 'color value',
  };
  let lang = 'en';
  const T = (s, ...a) => (lang === 'en' && Object.hasOwn(EN, s) ? EN[s] : s).replace(/\{(\d)\}/g, (_, i) => a[i]);
  T.set = l => { lang = l === 'de' ? 'de' : 'en'; }; T.lang = () => lang; T.EN = EN;
  root.T = T;
  if (typeof module !== 'undefined') module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
