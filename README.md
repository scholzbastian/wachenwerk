# WachenWerk 3D – Version 1.1.0

Lernprogramm für die Notfallsanitäter-Ausbildung (BIZ Burghausen). Es deckt im Curriculum die Nummern **B.02.05** (OUE, 1 UE: DIN/EN-Normen der Fahrzeuge, Vorgaben des ÄLRD) und **B.02.06** (OUE, 1 UE: Einrichtung der Rettungswache, Desinfektionsräume, Fahrzeug-Vor- und Nachbereitung, Arbeitsschutz) ab.

**Adresse:** https://scholzbastian.github.io/wachenwerk/ (in Safari öffnen, nicht in der Dateien-App)

## Ablauf im Unterricht (90 Minuten, 32 Lernende, 8–16 Gruppen à 2–4)
| Phase | Zeit | In der App |
|---|---:|---|
| Einstieg (Lehrkraft) | 10 | – |
| 1 Fahrzeuge & Normen | 15 | Zuordnung RTW/KTW/NEF zu DIN EN 1789 bzw. DIN 75079, Normen-Kompass |
| 2 Bauen | 30 | freie Planung, Schnellbau, Räume, Objekte, Türen, Geschosse, 3D |
| 3 Check & Verbessern | 15 | Wachen-Check, Diskussion, Überarbeitung, Vorher-Nachher-Vergleich |
| 4 Präsentation | 15–20 | automatische Präsentation (kurz ca. 3 Min.) |

Jede Gruppe arbeitet auf ihrem eigenen iPad. Es gibt keine Konten und keinen Server. Die Präsentation läuft über AirPlay oder Bildschirmspiegelung direkt vom iPad.

## Funktionen
- **Fahrzeuge & Normen:** Zuordnungsaufgabe mit Rückmeldung, 11 Lernkarten im Normen-Kompass (Was ist eine Norm, DIN/EN/ISO, Verbindlichkeit, DIN EN 1789, DIN 75079, ÄLRD, DIN 13049, rein/unrein, Schwarz-Weiß, ASR, Fahrzeughalle).
- **Bauen:** 43 Raumtypen, 68 Objekte inkl. RTW/KTW/NEF, 14 möblierte Schnellbau-Vorlagen, Türen, Doppeltüren, Hallentore, Fenster, mehrere Geschosse mit Treppe/Aufzug, Raster 0,25 m, Undo/Redo.
- **3D:** echtes WebGL (three.js) aus demselben Modell, Puppenhaus, Dach, Geschossfilter, Beschriftung, Markierung von Problemen und Wegen.
- **Wachen-Check:** regelbasiert, Ampel (rot, gelb, grün, grau) mit Begründung, Folge, Diskussionsfrage, Lösungsidee und Quelle. Er berechnet echte Wege auf einem 0,25-m-Raster über Türen und Treppen: Alarmwege, Wege für kontaminiertes und sauberes Material und den Weg zur Umkleide. Außerdem prüft er zugestellte Türen, die Ausfahrt der Fahrzeuge, Bewegungsflächen, Abgasabsaugung, die Ausstattung der Desinfektion, Schwarz-Weiß-Trennung, Lärm, Sanitärräume und Feuerlöscher. Der erste Check wird als Entwurf gespeichert, danach gibt es einen Vergleich.
- **Kosten:** Lehrmodell nach Fläche und Objekten, mit und ohne Fahrzeuge.
- **Präsentation:** 10 bzw. 5 Folien aus den Projektdaten (3D-Bild, Zahlen, Normzuordnung, Grundrisse, Hygiene- und Alarmwege, Ideen, Verbesserungen, Kosten, Diskussionsfragen).
- **Speichern:** automatisch im Browser (localStorage), mehrere Projekte, Export/Import als JSON (Teilen-Dialog/AirDrop), Druckmappe (PDF über Drucken) und Grundriss als PNG.
- **Beispielwache:** mit absichtlichen Fehlern für die Lehrkraft (zugestellte Tür, kontaminierter Weg durch die Küche, blockierte NEF-Ausfahrt, fehlende Schwarz-Weiß-Trennung).

## Fachliche Grenzen (bewusst)
- Normtexte (DIN 13049, DIN EN 1789, DIN 75079) sind kostenpflichtig und liegen nicht vor. Verwendet werden nur öffentlich einsehbare Angaben (Titel, Ausgabe, Inhaltsverzeichnis) und die allgemein bekannte Typeneinteilung der EN 1789.
- **Lehrannahmen, keine Normwerte:** Fahrzeugmaße, 1,0 m seitlich und 2,0 m an der Stirnseite um das Fahrzeug, 8 m frei vor dem Tor, ab 15 m gilt der Weg für kontaminiertes Material als lang, ab 40 m der Alarmweg. Die Preise haben den Stand 12/2026. Alle diese Annahmen sind in der App gekennzeichnet.
- KTW-Typ (A oder B) und Medikamentenlagerung: „gemäß lokaler Vorgabe/ÄLRD“.
- Mindestflächen, Barrierefreiheit, Brandschutz, Baurecht und Lüftung werden nicht geprüft (grau).

## Quellen
DIN 13049:2023-03 · DIN EN 1789:2024-07 · DIN 75079:2025-04 (jeweils dinmedia.de) · DIN: Normen und Recht · TRBA 250 · TRGS 554 · ASR A1.8, A2.2, A2.3, A4.1, A4.2 (baua.de) · Sicherer Rettungsdienst: Desinfektionsbereich, Sanitär- und Umkleideräume. Links stehen in der App unter „Projekt > Über WachenWerk“.

## Technik
- `index.html` (eine Datei, ca. 700 KB, enthält three.js r187, MIT-Lizenz) und `sw.js` (Offline-Cache: einmal online öffnen, danach auch ohne Netz nutzbar).
- `anleitung.html` / `anleitung.txt`: Anleitung für die Lernenden, `qr.png`: QR-Code zur Adresse.
- Quellcode zum Weiterbauen: `src/` (ES-Module), gebündelt mit esbuild.
- `techniktest/`: der Techniktest vom 14.12.2026 (auf iPad/Safari 18.7 bestanden).

## Neu in 1.1.0 (14.12.2026)
- 3D zeigt standardmäßig nur das gewählte Geschoss, mit Geschossdecke als Boden. Umschalten: „Bis zu diesem Geschoss“ und „Außenansicht mit Dach“ (ganzes Gebäude von außen).
- Ein neues Obergeschoss übernimmt den Grundriss des Geschosses darunter (Außenwände und Geschossfläche). Unter „Projekt > Geschosse verwalten“ lässt er sich erneut übernehmen.
- „Grundriss fixieren“ sperrt Lage und Größe aller Räume. Einrichtung, Türen und Fenster bleiben bearbeitbar.

## Teststand 1.0.0 (14.12.2026)
Getestet in Chromium (Desktop, 1080×740) mit Touch-Emulation über das Chrome-DevTools-Protokoll:
- Projekt anlegen, Schnellbau, Raum aufziehen (Touch), Pinch-Zoom, Raum verschieben, Undo/Redo
- Alle 14 Schnellbau-Vorlagen ohne Überlappungs- oder Türfehler
- Beispielwache: Der Check findet alle eingebauten Fehler. Treppe zwischen den Geschossen wird als Verbindung erkannt.
- 3D, alle 10 Präsentationsfolien. Keine JavaScript-Fehler.
- Check mit 3 Geschossen: ca. 0,4 s am Desktop

**Noch offen:** Abnahme auf dem echten iPad in Safari mit der vollen Version, ein Unterrichtspilot und der Test von Druck/PDF, AirPlay und Offline-Neuladen.
