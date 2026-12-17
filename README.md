# Notenarchiv Online (Entwicklung)

Eine Browser-App, mit der ein Musikverein sein Notenarchiv in OneDrive oder SharePoint verwalten kann: Stücke, PDFs, Cover, Konzerte und Demoaufnahmen. Sie läuft im Browser, es gibt keinen Server und keine Installation.

Die Notenverwalter melden sich mit einem Microsoft-Konto an. Normale Mitglieder brauchen die App nicht. Sie erhalten einen Nur-Lesen-Freigabelink auf den Ordner `Aktuelle Literatur` und drucken ihre Stimmen von dort.

## Funktionen

- **Archiv:** Genre-Ordner → Stückordner → PDFs, optional `cover.jpg`
- **Suchen und filtern:** Suche in Titel, Komponist, Arrangeur, Genre, Besetzung, Bemerkungen und PDF-Namen; Filter nach Komponist, Arrangeur, Schwierigkeit, «Angaben fehlen», «Ohne PDF», Favoriten
- **Stückdaten:** Titel, Komponist, Arrangeur, Besetzung, Schwierigkeit, Bemerkungen
- **Vorschläge:** Komponist und Arrangeur aus dem Ordnernamen oder aus der ersten PDF-Seite
- **Gleicher Titel, anderer Arrangeur:** möglich, der Ordner heisst dann z. B. `Radetzky (Müller)`
- **Lose PDFs:** PDFs direkt im Genre-Ordner erscheinen unter «Einsortieren», mit Vorschlag für Titel, Komponist und Arrangeur
- **Statistik:** Vergangene Konzerte werden automatisch als Aufführung gespeichert (in `_notenarchiv.json` unter `history`, unabhängig vom Konzertordner). Ältere Konzerte lassen sich nachtragen.
- **Konzerte:** Ordner unter `Aktuelle Literatur/<Konzert>/NN - <Stück>/`, die PDFs werden direkt auf OneDrive kopiert (ohne Cover). Die Nummerierung nach Programmreihenfolge läuft automatisch im Hintergrund. Wurden PDFs im Archiv geändert, zeigt das Konzert einen Hinweis mit «Aktualisieren».
- **Demoaufnahmen:** pro Konzert ein nicht nummerierter Ordner `Audio`, Wiedergabe startet sofort
- **PDF-Ansicht** direkt in der App, Link zum Ordner in OneDrive
- **Schnell:** Änderungen erscheinen sofort, Speichern und Umbenennen laufen im Hintergrund. Beim Start wird der zuletzt bekannte Stand angezeigt und im Hintergrund aktualisiert.
- Hell, dunkel oder automatisch, für Handy und Computer

## Ordnerstruktur im OneDrive

```
Archiv/                         ← dieser Ordner wird in der App verbunden
├── Marsch/                     ← Genre
│   └── Radetzky/               ← Stück
│       ├── Partitur.pdf
│       ├── Trompete 1.pdf
│       └── cover.jpg           (optional)
├── Aktuelle Literatur/         ← Konzerte, hier haben die Mitglieder Lesezugriff
│   └── Frühjahrskonzert 2027/
│       ├── 01 - Radetzky/
│       └── Audio/              ← Demoaufnahmen, nicht nummeriert
├── _notenarchiv.json           ← Metadaten und Konzertreihenfolge
└── _index.json                 ← Zwischenspeicher für den schnellen Start
```

Ordner, die mit `_` oder `.` beginnen, ignoriert die App.

## Einrichten

### 1. App bei Microsoft registrieren

Das einmal im [Entra Admin Center](https://entra.microsoft.com) oder im Azure-Portal unter *App-Registrierungen* tun:

1. *Neue Registrierung*, unterstützte Kontotypen: *Konten in jedem Organisationsverzeichnis und persönliche Microsoft-Konten*.
2. Unter *Authentifizierung* eine Plattform **«Single-Page-Anwendung»** hinzufügen, nicht «Web». Als Umleitungs-URI die genaue Adresse eintragen, unter der die App läuft.
3. Unter *API-Berechtigungen* (Microsoft Graph, delegiert) `Files.ReadWrite.All` und `User.Read` ergänzen.
4. Die *Anwendungs-ID (Client)* kopieren und in `js/core/config.js` in `CFG.clientId` eintragen.

Es wird kein Client Secret benötigt und es darf auch keines in die Datei.

### 2. Hosten

Die App muss über **https** ausgeliefert werden, zum Beispiel mit GitHub Pages:

1. `index.html` zusammen mit den Ordnern `css/` und `js/` veröffentlichen. Die Dateien gehören zusammen.
2. In den Repository-Einstellungen unter *Pages* den Branch auswählen.
3. Die Adresse des Ordners (z. B. `https://<name>.github.io/<repo>/`, mit Schrägstrich am Ende) als Umleitungs-URI bei der App-Registrierung eintragen. Die App verwendet diese Adresse auch dann, wenn sie über `…/index.html` aufgerufen wird.

### 3. Archiv verbinden

Nach der Anmeldung entweder den Freigabelink des Archivordners einfügen oder den Pfad im eigenen OneDrive eingeben (z. B. `Noten/Archiv`). Wer den Link verwendet, braucht Schreibrechte auf den Ordner.

### 4. Mitglieder

Auf `Aktuelle Literatur` einen Freigabelink mit *Nur Ansicht* erstellen und weitergeben. Die Mitglieder brauchen die App nicht.

## Technik

- HTML, CSS und JavaScript in mehreren Dateien, ohne Build-Schritt. Aufbau und Anleitung für neue Module: [MODULE.md](MODULE.md)
- Anmeldung mit [MSAL Browser](https://github.com/AzureAD/microsoft-authentication-library-for-js), Dateizugriff über die Microsoft Graph API (v1.0)
- Mehrere Zugriffe werden gebündelt (`$batch`), grosse Uploads laufen in Stücken
- Zwei Benutzer gleichzeitig: Beim Speichern der Metadaten wird geprüft, ob die Datei inzwischen geändert wurde (ETag). Ist das der Fall, werden die eigenen Änderungen automatisch auf den neuen Stand übertragen und nochmals gespeichert.
- Lesen der PDF-Texte mit [pdf.js](https://mozilla.github.io/pdf.js/), nur bei «Aus PDF lesen»
- Zwischenspeicher im Browser (IndexedDB) und als `_index.json` im Archiv

## Bekannte Grenzen

- Gescannte PDFs ohne Text liefern bei «Aus PDF lesen» keinen Vorschlag.
- Die Vorschläge aus Datei- und Ordnernamen erwarten ein Muster wie `Titel_Komponist arr. Arrangeur_Stimme.pdf` (Erkennung in `parseName`, `js/core/util.js`).
- Auf dem iPhone verhindern manchmal Cookie-Einstellungen oder In-App-Browser die Anmeldung. Dann den Link direkt in Safari öffnen.
- Die lokale Variante `Notenarchiv.html` (Ordner auf dem Computer) ist nicht auf dem Stand dieser Version.

## Version

Aktuell: **1.13.2** (17.12.2026)

- 1.13.2: Einstellungen zeigen den ganzen Pfad des Archivordners

- 1.13.1: «Anderen Ordner verbinden» nur noch in den Einstellungen

- 1.13.0: Einstellungen (Link unten in der Seitenleiste): Darstellung automatisch/hell/dunkel und 10 Akzentfarben, gespeichert pro Browser; dazu Ordner, Konto und Version

- 1.12.0: Statistik neu gestaltet: Zeitraum wählbar (alle, 10, 5, 2 Jahre), Kennzahlen, Meistgespielt als breite Rangliste mit Balken, kompakte Aufführungsliste nach Jahr, neue Bereiche «Nach Genre», «Komponisten» und «Wiederentdecken» (seit über 5 Jahren nicht mehr gespielt)

- 1.11.0: Kompakte Filter (ein Knopf mit ausklappbarem Feld, aktive Filter als Chips mit ✕), Sortieren durch Klick auf die Spaltenüberschriften der Liste (nochmals klicken kehrt die Richtung um) oder über die Auswahl neben dem Filter, Umschalter Kacheln/Liste als Symbole

- 1.10.0: Dauer pro Stück (auch aus einer Demoaufnahme übernehmen) und Gesamtdauer im Konzert; neue Ansicht «Statistik» mit allen Aufführungen, Meistgespielt und «Aufführung nachtragen»; bei jedem Stück «x× gespielt, zuletzt am …»; Filter «Nie gespielt / Seit … Jahren nicht gespielt» und Sortierung nach Aufführungen und Dauer. Aufführungen bleiben erhalten, wenn ein Konzert gelöscht wird.

- 1.9.0: Stücke werden direkt auf dem OneDrive-Server ins Konzert kopiert (viel schneller), Hinweis und «Aktualisieren», wenn PDFs im Archiv geändert wurden, gemeinsame Namenserkennung für Einsortieren und Vorschläge, Abmelden leert den Zwischenspeicher, Darstellung vollständig in der CSS-Datei

- 1.8.0: Einheitliche Bedienung: Rückfragen im Stil der App, Papierkorb fürs Löschen, gleiches Formular für «Neues Stück» und «Bearbeiten», Stücke mit «+ Hinzufügen» ins Konzert, Warnung bei ungespeicherten Änderungen, Enter speichert, Esc schliesst, Zurück-Taste, Fehlermeldungen bleiben stehen, Datumsauswahl, Programm durch Ziehen sortieren, anklickbare Pflegeliste, erweiterte Suche, Filter «Ohne PDF», zuklappbare Filter auf dem Handy, Bedienung mit Tastatur

- 1.7.4: Beim Wechseln wird der Ort des Archivs im Klartext angezeigt (z. B. «Noten › Archiv», OneDrive von …)

- 1.7.3: «Anderen Ordner verbinden» zeigt zuerst den aktuell verbundenen Ordner, mit «Zurück» ohne Trennen

- 1.7.2: Fehlerkorrekturen: Platzhalter-Cover auf dem Handy, Cover immer als JPG (auch HEIC/GIF), kein Vermischen von Ordnern beim Verschieben, Sonderzeichen nur im Ordnernamen ersetzt, gleicher Stückname in verschiedenen Genres im Konzert, gleichzeitiges Speichern wird zusammengeführt, Datum «Nächstes Konzert», Speicher der PDF-Ansicht
- 1.7.1: Aufteilung in Module, Funktionen wie 1.7.0
