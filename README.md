# Notenarchiv Online (Entwicklung)

Eine Browser-App, mit der ein Musikverein sein Notenarchiv in OneDrive oder SharePoint verwalten kann: Stücke, PDFs, Cover, Konzerte und Demoaufnahmen. Sie läuft im Browser, es gibt keinen Server und keine Installation.

Die Notenverwalter melden sich mit einem Microsoft-Konto an. Normale Mitglieder brauchen die App nicht. Sie erhalten einen Nur-Lesen-Freigabelink auf den Ordner `Aktuelle Literatur` und drucken ihre Stimmen von dort.

## Funktionen

- **Archiv:** Genre-Ordner → Stückordner → PDFs, optional `cover.jpg`
- **Suchen und filtern:** Suche in Titel, Komponist, Arrangeur, Genre, Besetzung, Bemerkungen und PDF-Namen, auch bei noch nicht einsortierten Stücken; Filter nach Komponist, Arrangeur, Schwierigkeit, «Angaben fehlen», «Ohne PDF», Favoriten
- **Stückdaten:** Titel, Komponist, Arrangeur, Besetzung, Schwierigkeit, Bemerkungen
- **Angaben suchen:** ein Knopf sucht Titel, Komponist, Arrangeur, Genre, Besetzung, Schwierigkeit und Dauer in Ordner- und Dateinamen, Noten, Archiv, Demoaufnahmen und im Internet (Apple Music, YouTube, Wikipedia, Wind Repertory Project) und schlägt pro Feld das Beste mit Quelle vor. An die Dienste gehen nur Titel und Komponist.
- **Gleicher Titel, anderer Arrangeur:** möglich, der Ordner heisst dann z. B. `Radetzky (Müller)`
- **Lose PDFs:** PDFs direkt im Genre-Ordner erscheinen unter «Einsortieren», mit Vorschlag für Titel, Komponist und Arrangeur
- **Statistik:** Vergangene Konzerte werden automatisch als Aufführung gespeichert (in `_notenarchiv.json` unter `history`, unabhängig vom Konzertordner). Ältere Konzerte lassen sich nachtragen.
- **Konzerte:** Ordner unter `Aktuelle Literatur/<Konzert>/NN - <Stück>/`, die PDFs werden direkt auf OneDrive kopiert (ohne Cover). Die Nummerierung nach Programmreihenfolge läuft automatisch im Hintergrund. Unter jedem Stück steht, ob die Stimmen bereit sind.
- **Mappen:** wie ein Konzert, aber ohne Datum (z. B. Marschbuch), eigener Kasten auf der Seite «Konzerte»
- **Programm vorschlagen:** zu einem Motto (z. B. «Eine Nacht im Weltall») passende Stücke aus dem Archiv in der gewünschten Konzertlänge
- **Mitgliederseite** `mitglieder.html`: ohne Anmeldung Konzert und Stimme wählen und die Mappe oder einzelne Stücke als PDF öffnen (Links und Einrichtung siehe «4. Mitglieder»).
- **Noten ohne Internet:** Mitglieder speichern die Noten ihrer Stimme auf dem Tablet und blättern sie in einer Vollbild-Ansicht, auch ohne Verbindung.
- **Für Mitglieder freigeben:** ein Knopf pro Konzert kopiert geänderte Noten, erstellt die Mappen und aktualisiert die Mitgliederseite. Dabei entsteht der Ordner `Mappen` mit einer druckfertigen PDF pro Stimme (ganzes Programm) und einem Ordner pro Stimme mit den Stücken einzeln. Papier A4, A5 oder automatisch. Das Konzert zeigt, welchen Stand die Mitglieder sehen und welche Änderungen noch nicht freigegeben sind. Der Nur-Lesen-Link für die Mitglieder wird einmal in den Einstellungen hinterlegt (oder von OneDrive erstellt) und lässt sich in jedem Konzert kopieren.
- **Demoaufnahmen:** pro Konzert ein nicht nummerierter Ordner `Audio`, Wiedergabe startet sofort
- **Stückseite** mit Reitern: Noten, Angaben, Konzerte, Aufführungen; seltene Aktionen (Cover, Im Internet suchen, OneDrive-Ordner, Löschen) im Menü ⋯
- **Stimmen erkennen:** Die PDFs eines Stücks werden mit Texterkennung gelesen und in einzelne Stimmen aufgeteilt (Drehung, zwei Stimmen auf einer Seite, Fortsetzungsseiten, Partitur). Die Zuteilung lässt sich prüfen und korrigieren und wird in `_stimmen.json` im Stückordner gespeichert. Auf Wunsch entstehen Einzel-PDFs pro Stimme im Unterordner `Stimmen` (Format wie im Original, A5 bleibt A5). Sie werden beim Kopieren ins Konzert mitkopiert. Filter «Stimmen nicht erkannt» und «Stimmen unvollständig».
- **Druck (Druckzentrale):** Stimmen aus einem Konzert oder aus einzelnen Stücken zu einem Druck-PDF zusammenstellen. «Bestimmte Stimmen» (z. B. die eigene Euphonium-Stimme vom ganzen Konzert, pro Stück abwählbar) oder «Alle Stimmen» mit Anzahl pro Stimme (Standard aus der Besetzung). Sortierung nach Stimme (Mappen) oder nach Stück, Papier automatisch (A4, Karten A5) oder A4/A5/A3, 2 A5 auf ein A4-Blatt, Ränder weg und schiefe Scans gerade gestellt, doppelseitig, kleine Stimmen vergrössern, Übersicht mit fehlenden Stimmen. Erreichbar auch über «Drucken» auf der Stückseite und in der Konzertansicht.
- **Besetzung und Vorlagen** in den Einstellungen: Register und Stimmen bearbeiten, Suchwörter für eigene Stimmen, Vorlagen (z. B. Brass Band, Harmonie) erstellen, bearbeiten und übernehmen; gilt für das ganze Archiv
- **Lernen aus Korrekturen:** Wird bei der Stimmen-Erkennung eine Stimme von Hand korrigiert, merkt sich die App die gelesene Beschriftung (für alle, in `_notenarchiv.json` unter `cfg.learn`). Gelerntes lässt sich in den Einstellungen ansehen und vergessen.
- **Wer ist da:** oben steht, ob man allein im Archiv arbeitet oder wer es sonst noch offen hat
- **Gemeinsam arbeiten:** Änderungen anderer erscheinen nach etwa 10 Sekunden von selbst, mit Hinweis, wenn zwei dasselbe Stück oder Konzert bearbeiten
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
│       ├── cover.jpg           (optional)
│       ├── _stimmen.json       ← erkannte Stimmen (Modul Stimmen)
│       └── Stimmen/            ← Einzel-PDFs pro Stimme (optional)
├── Aktuelle Literatur/         ← Konzerte, hier haben die Mitglieder Lesezugriff
│   └── Frühjahrskonzert 2027/
│       ├── 01 - Radetzky/
│       ├── Mappen/             ← für Mitglieder: «Cornet 1 – Frühjahrskonzert 2027.pdf», «Cornet 1/01 - Radetzky.pdf» …
│       └── Audio/              ← Demoaufnahmen, nicht nummeriert
├── _notenarchiv.json           ← Metadaten und Konzertreihenfolge
└── _app/                       ← alles Übrige, was die App für sich ablegt
    ├── index.json                  Zwischenspeicher für den schnellen Start
    ├── protokoll-2026-12.json      wer hat was geändert, eine Datei pro Monat
    ├── anwesend.json               wer das Archiv gerade offen hat
    └── entwurf-….json              vorbereitete Stimmen, bis man sie speichert
```

Ordner, die mit `_` oder `.` beginnen, ignoriert die App beim Einlesen der Stücke. Was frühere Versionen verstreut abgelegt haben (`_protokoll/`, `_anwesend/`, `_index.json`, `_stimmen_entwurf.json`), räumt die App beim Start selbst nach `_app/` um.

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

1. `index.html` zusammen mit den Ordnern `css/`, `js/` und `lib/` veröffentlichen. Die Dateien gehören zusammen.
2. In den Repository-Einstellungen unter *Pages* den Branch auswählen.
3. Die Adresse des Ordners (z. B. `https://<name>.github.io/<repo>/`, mit Schrägstrich am Ende) als Umleitungs-URI bei der App-Registrierung eintragen. Die App verwendet diese Adresse auch dann, wenn sie über `…/index.html` aufgerufen wird.

### 3. Archiv verbinden

Nach der Anmeldung entweder den Freigabelink des Archivordners einfügen oder den Pfad im eigenen OneDrive eingeben (z. B. `Noten/Archiv`). Wer den Link verwendet, braucht Schreibrechte auf den Ordner. Weitere Verwalter lädt man mit dem Einladungslink ein (Einstellungen › Archiv und Konto); den Ordner dafür in OneDrive nur für hinzugefügte Personen freigeben.

**Testversion:** `…/Notenarchiv-dev/` und die Produktion liegen auf derselben Webadresse, merken sich ihren Ordner aber getrennt. Für die Testversion in OneDrive einen eigenen Testordner anlegen (z. B. einige Genres kopieren) und dort verbinden. Der Balken oben zeigt die Testumgebung und den verbundenen Ordner. Die Anmeldung bei Microsoft gilt für beide.

### 4. Mitglieder

Die Mitglieder öffnen die **Mitgliederseite** `…/mitglieder.html` (neben der App, Link unter Einstellungen › Mitglieder und Suche). Ohne Konto und ohne Anmeldung wählen sie Konzert und Stimme und öffnen die PDF in OneDrive, wo sie drucken oder herunterladen.

Einmal einrichten:

1. Auf GitHub ein **öffentliches** Repository `Notenarchiv-mitglieder` anlegen (mit README, damit es einen Branch hat). Es enthält nur die Linkliste `mitglieder.json`. Ein anderer Name lässt sich unter Einstellungen › Mitglieder und Suche › Linkliste ändern; die Mitgliederseite bekommt ihn dann mit `?r=besitzer/name`.
2. GitHub › Settings › Developer settings › Personal access tokens › **Fine-grained tokens** › Generate new token: *Repository access* «Only select repositories» → `Notenarchiv-mitglieder`; *Permissions* → Repository permissions → **Contents: Read and write**. Ablaufdatum nach Wunsch (danach neu erstellen).
3. In der App unter Einstellungen › Für das ganze Archiv › **GitHub-Zugang** den Token einfügen. Er wird in `_notenarchiv.json` gespeichert und gilt für alle Verwalter und Browser (die Mitglieder haben keinen Zugriff auf diese Datei).
4. In einem Konzert **Für Mitglieder freigeben**. Die App erstellt pro PDF einen Nur-Lesen-Link und veröffentlicht die Linkliste.

Wer die Adresse der Mitgliederseite kennt, kommt ohne Anmeldung an die Noten der freigegebenen Konzerte. Vergangene Konzerte bleiben auf der Seite, getrennt unter «Vergangen»; gelöschte Konzerte verschwinden.

## Technik

- HTML, CSS und JavaScript in mehreren Dateien, ohne Build-Schritt. Aufbau und Anleitung für neue Module: [MODULE.md](MODULE.md)
- Anmeldung mit [MSAL Browser](https://github.com/AzureAD/microsoft-authentication-library-for-js), Dateizugriff über die Microsoft Graph API (v1.0)
- Mehrere Zugriffe werden gebündelt (`$batch`), grosse Uploads laufen in Stücken
- Zwei Benutzer gleichzeitig: Beim Speichern der Metadaten wird geprüft, ob die Datei inzwischen geändert wurde (ETag). Ist das der Fall, werden die eigenen Änderungen Feld für Feld auf den neuen Stand übertragen und nochmals gespeichert. Alle 10 Sekunden (allein alle 30) fragt die App die Versionskennungen der Metadaten und des Protokolls ab und liest nur ein, was andere geändert haben.
- Lesen der PDF-Texte mit pdf.js aus `lib/`, nur bei «Angaben suchen»; bei Scans mit Texterkennung (Tesseract aus `lib/`)
- Stimmen-Erkennung mit pdf.js, Tesseract.js (Texterkennung) und pdf-lib aus dem Ordner `lib/` (ca. 10 MB). Sie werden erst geladen, wenn man Stimmen erkennt oder eine Stimme ansieht, und laufen vollständig im Browser. Details: [lib/README.md](lib/README.md)
- Zwischenspeicher im Browser (IndexedDB) und als `_app/index.json` im Archiv

## Bekannte Grenzen

- «Programm vorschlagen» erkennt den Bezug zum Motto nur an Titel, Komponist, Genre und Bemerkungen. Sagt davon nichts etwas über das Thema aus, hilft ein Stichwort in den Bemerkungen des Stücks.
- «Angaben suchen»: Schwierigkeit und Dauer findet die Online-Suche vor allem bei bekannten Blasorchester-Werken, bei Brass-Band-Arrangements oft nicht. Die Dauer aus einer Aufnahme kann vom eigenen Arrangement abweichen.
- Die Vorschläge aus Datei- und Ordnernamen erwarten ein Muster wie `Titel_Komponist arr. Arrangeur_Stimme.pdf` (Erkennung in `parseName`, `js/core/util.js`).
- Auf dem iPhone verhindern manchmal Cookie-Einstellungen oder In-App-Browser die Anmeldung. Dann den Link direkt in Safari öffnen.
- Die lokale Variante `Notenarchiv.html` (Ordner auf dem Computer) ist nicht auf dem Stand dieser Version.
- Versionen vor 2.0.0 kennen die Besetzung (`cfg`) und die Stimmen-Zusammenfassung (`st`) in `_notenarchiv.json` nicht und entfernen sie beim Speichern. Deshalb nicht parallel mit einer älteren Version am selben Archiv arbeiten. `_stimmen.json` und der Ordner `Stimmen` bleiben in jedem Fall erhalten.
- Die Stimmen-Erkennung kennt nur die englische Texterkennung; deutsche Stimmennamen funktionieren trotzdem über die Namensliste. Auf dem Handy ist sie langsam.

## Version

Aktuell: **3.7.3** (29.12.2026)

- 3.7.3: Dialog «Neues Stück» und «Einsortieren» breiter, Felder am Computer in zwei Spalten.
- 3.7.2: Sind die Stimmen eines Stücks schon im Hintergrund vorbereitet, heisst der Knopf «Stimmen überprüfen» (Stückseite, Konzert, Druck), und die Stückseite zeigt «Stimmen im Hintergrund erkannt» mit der Anzahl gefundener Stimmen.
- 3.7.1: «Speichern und nächstes» wieder entfernt. «← Abbrechen» steht beim Zuteilen der Stimmen links auf dem Balken, der beim Scrollen sichtbar bleibt. Liste der vorbereiteten Stücke (Übersicht › «Vorbereitete anzeigen», Filter «Stimmen vorbereitet»). Fehlermeldungen schliessen nach 15 Sekunden, ein Balken zeigt die Restzeit. «Angaben suchen» zeigt, ob die Suche noch läuft, worauf sie wartet und wann sie fertig ist.
- 3.7.0: Weniger Klicks und neue Hilfe. «Speichern und nächstes» bei den Angaben und bei den Stimmen; «Alle vorbereiten» liest die Stimmen des ganzen Archivs im Hintergrund vor; «Auswählen» in der Stückliste setzt Besetzung und Schwierigkeit für mehrere Stücke oder legt sie zusammen in ein Konzert (Modul `serie.js`); neue Stücke erhalten die häufigste Besetzung als Vorschlag; im Konzert bleibt das Suchfeld nach «Hinzufügen» aktiv. Alle Hilfethemen überarbeitet (neu u. a. Seite teilen und Schnittlinie verschieben, PDFs benennen, gut scannen, Mitglied sieht falsche Noten, Tastenkürzel), mit «Siehe auch» und sechs kurzen Videos (`hilfe/*.mp4`, `core/hilfe-video.js`).
- 3.6.2: Mitgliederseite: Demoaufnahmen mit der Abspielleiste des Geräts wie in der App, auf iPhone und iPad mit AirPlay.
- 3.6.1: Mitgliederseite: Die Abspielleiste der Demoaufnahme erscheint direkt beim Stück statt unten am Bildschirm.
- 3.6.0: Mitgliederseite: Demoaufnahmen spielen direkt auf der Seite, mit Leiste zum Anhalten und Springen (`js/mitglieder-ton.js`). Klappt es nicht, öffnet sich die Aufnahme wie bisher in OneDrive.
- 3.5.2: Beim Verbinden löst die App den Freigabelink ein, damit auch ein allgemeiner Link («Jeder mit dem Link») dem angemeldeten Konto Zugriff gibt.
- 3.5.1: Verständliche Meldung, wenn bei der Microsoft-Anmeldung die Zustimmung zu den Berechtigungen fehlt (bisher «access_denied …» auf Englisch).
- 3.5.0: Mappen ohne Auftrittsdatum (z. B. Marschbuch, Unterhaltungsmappe): eigener Kasten «Mappen» unter den Konzerten, «Neue Mappe», bestehende Konzerte unter «Bearbeiten» umwandeln. Sonst wie ein Konzert; zählt nicht als Aufführung, auf der Mitgliederseite eigene Gruppe. Gespeichert als `concerts[name].mb`.

- 3.4.0: Stimmen-Editor: Schnittlinie in der Grossansicht mit Maus oder Finger verschiebbar, waagrecht (z. B. zwei A5 auf A4 oder zwei Stimmen untereinander) und senkrecht bei geteilten Querblättern (z. B. 2× A4 auf A3 oder 2× A5 auf A4 quer); geteilte Seiten zeigen dort das ganze Blatt, die andere Hälfte abgedunkelt. Von Hand gewählte Stimmen bleiben beim Verschieben erhalten; die Lage wird gespeichert (Seite `mc`).

- 3.3.1: Mitgliederseite, Ansicht der gespeicherten Noten: «1 Seite» zeigt immer die ganze Seite. Vergrössern mit zwei Fingern, Doppeltippen, «+» und «−» oder Ctrl und Mausrad (bis 4×, wird scharf nachgezeichnet); Blättern zeigt wieder alles.

- 3.3.0: Aufgefrischtes Aussehen für App und Mitgliederseite: nächstes Konzert als Banner auf der Übersicht, Symbole und Genre-Farbpunkte in der Seitenleiste, Datumskachel im Konzert, Notenlinien im Banner, Karten mit weichem Schatten, Hintergrund mit einem Hauch der gewählten Farbe. Mitgliederseite: Dauer im Programm steht auch bei Stücken ohne Demoaufnahme bündig rechts.

- 3.2.1: Mitgliederseite, Noten im Vollbild: oben rechts «Vollbild beenden» an der Stelle von «Vollbild», «Schliessen» (✕) immer oben links. Esc beendet zuerst das Vollbild.

- 3.2.0: Mitgliederseite, Ansicht der gespeicherten Noten: Auswahl «1 Seite» (gross, im Querformat etwa zwei Bildschirme hoch) oder «2 Seiten» nebeneinander, gemerkt pro Hoch- und Querformat (`na_mg_seiten_hoch`, `na_mg_seiten_quer`). Zurückblättern zeigt dieselben Seitenpaare wie Vorblättern.

- 3.1.3: Mitgliederseite, Noten auf dem Gerät speichern: Lässt sich eine PDF nicht gleich laden (OneDrive überlastet, kurzer Unterbruch), versucht es die Seite von selbst nochmals, bevor sie einen Fehler meldet. Die Meldung nennt das Stück und den Fehlercode.

- 3.1.2: Mitgliederseite, Ansicht der gespeicherten Noten: Pfeile links und rechts zeigen, wo man blättert (das ganze Randdrittel ist ein Knopf). Die Leiste verschwindet nur noch über «Vollbild», dabei bleiben «Schliessen» und ☰ (Leiste einblenden) sichtbar.

- 3.1.1: «Programm vorschlagen»: Bei jedem Stück legt «Ins Konzert» nur dieses Stück ins Programm. Der Vorschlag bleibt dabei offen, mehrere Stücke werden nacheinander kopiert. Der Knopf für den ganzen Vorschlag heisst jetzt «Alle … Stücke ins Konzert».

- 3.1.0: Stimmenerkennung und Editor (getestet mit dem Marsch «Arsenal», 20 A3-Seiten, jetzt alle 20 Stimmen richtig): «Eb Cornet» = Es-Sopran, römische Ziffern aus «|», «Il», «I1» gelesen (Bariton/Posaune I/II), «Bass»-Lesefehler, «Timp» = Percussion, schwach gelesene kurze Instrumentennamen links oben zählen (als unsicher). Fortsetzung über Seiten nur noch bei passender Beschriftung: Percussion I und II oder Timp und Percussion werden nicht mehr zusammengehängt. Editor: Speichern-Leiste oben, «Zurück»/«Weiter» oben bei den Werkzeugen der Grossansicht, Drehen sofort sichtbar (mehrmals tippen geht, gelesen wird erst danach), Stimmen-Auswahl als grosse Liste in Spalten (ohne Scrollen, auf kleinen Bildschirmen die normale Liste). Bereits erkannte Stücke mit «Neu erkennen» neu lesen

- 3.0.2: Stimmenerkennung: A3-Querblätter mit zwei Stimmen nebeneinander werden zuverlässiger erkannt und geteilt (feinere Auflösung, auch dünne Notenlinien, Falz oder Schatten in der Mitte, Stimmen links und rechts auf unterschiedlicher Höhe); bereits erkannte Stücke mit «Neu erkennen» neu lesen. Grossansicht im Editor zeigt die ganze Seite (Partituren wurden unten abgeschnitten)

- 3.0.1: Programm nach Motto vorschlagen kennt viel mehr Stichwörter: 110 statt 57 Themen, rund 16 000 Einträge (Mottowörter, Titel, Komponisten, Interpreten). Neu sind z. B. Frankreich, Skandinavien, Asien, Neunzigerjahre, Aktuelle Hits, Zwanzigerjahre, Country, Gospel, Beatles, Elvis, Harry Potter, Brass-Band-Originalwerke, Gegensätze, Heimat, Neujahr und Ostern. Wörter, die nur im Motto zählen, stehen neu im Feld `k`; Namen wie «Tom Jones» gelten auch im Titel.
- 3.0.0:
  - **Programm nach Motto vorschlagen** (Module `motto.js` und `motto-themen.js`): im Konzert Motto und Dauer eingeben, die App stellt aus dem eigenen Archiv ein Programm zusammen und sagt bei jedem Stück, weshalb es passt. Auf Wunsch nach Schwierigkeit und Genre; kürzlich gespielte oder anderswo eingeplante Stücke bleiben weg. Stücke lassen sich ersetzen, verschieben und ergänzen, bevor sie ins Konzert kommen. Ohne KI und ohne Internet: 57 hinterlegte Themen mit bekannten Titeln und Komponisten, dazu die Wörter des Mottos in Titel, Komponist, Genre und Bemerkungen. Das Motto wird beim Konzert gespeichert (`concerts[Name].mo`).
  - **Noten ohne Internet:** Mitglieder speichern auf der Mitgliederseite die Noten ihrer Stimme auf dem Tablet oder Handy (`js/mitglieder-offline.js`) und öffnen sie ohne Verbindung in einer Vollbild-Ansicht: Blättern durch Tippen, Wischen oder Pedal, zwei Seiten im Querformat, Stück direkt wählen, Bildschirm bleibt an. `mitglieder-sw.js` hält dafür die Seite selbst bereit, aber erst, wenn jemand etwas speichert, und nur für `mitglieder.html`. Die Linkliste enthält neu pro PDF ein Kennzeichen der Fassung (`h`), damit die Seite geänderte Noten erkennt; dafür ein Konzert einmal neu freigeben. Die PDFs lädt die Seite über den Besucher-Zugang der OneDrive-Webseite, den Microsoft nicht dokumentiert; fällt er weg oder liegt das Archiv in SharePoint, führt die Seite über «Herunterladen» und «Datei wählen».
- 2.39.0: Umsetzung des Prüfberichts.
  - **Nichts geht mehr verloren:** Umbenennen und Löschen ändern die Angaben erst, wenn OneDrive mitgemacht hat; ein abgebrochenes Umbenennen bringt die App beim nächsten Einlesen in Ordnung. Ohne Internet versucht sie das Speichern von selbst weiter. Warnung beim Schliessen der Seite und beim Verlassen von Dialogen mit Eingaben. Tägliche Sicherung der Angaben in `_app/sicherung-JJJJ-MM-TT.json` (Modul `sicherung.js`) mit «Zurückholen» in den Einstellungen; fehlt `_notenarchiv.json` oder ist sie beschädigt, wird nichts überschrieben. Bei abgelaufener Anmeldung bleiben Eingaben erhalten.
  - **Neu** (Modul `pflege.js`): PDF umbenennen oder ersetzen, Genre umbenennen und löschen, zwei Stücke zusammenführen, Liste für Excel und zum Drucken. Im Konzert «Freigabe zurückziehen». Ablaufdatum des GitHub-Tokens mit Erinnerung; misslungenes Veröffentlichen wird nachgeholt.
  - **Bedienung:** Stücksuche und Programmliste in Konzert, Druck und Aufführung gleich, «←» führt dorthin zurück, woher man kam, verständliche Fehlermeldungen, Suche findet «Maersche».
  - Mitgliederseite zeigt nur Listen aus demselben GitHub-Konto und nur Links auf OneDrive oder SharePoint. Anmelde-Bibliothek liegt in `lib/` statt bei einem fremden Anbieter. Sortieren nach «Gespielt» viel schneller, mehrere Änderungen werden zusammen gespeichert.
- 2.38.0: Der Balken der Testumgebung zeigt die Version und hat den Knopf «↻ Neuste Version laden»: holt alle Dateien der App am Browser-Speicher vorbei neu und lädt die Seite neu (fragt bei ungespeicherten Änderungen nach, wartet auf laufendes Speichern).
- 2.37.0: Mitgliederseite auf der Vereins-Homepage einbetten: Einstellungen › Mitglieder › «Code kopieren» liefert einen iframe mit kleinem Skript (?embed=1). Eingebettet meldet die Seite ihre Höhe (kein zweiter Scrollbalken) und Sprungziele an die Homepage; die Hilfe steht oben rechts.
- 2.36.1: Solange noch jemand im Archiv ist, fragt die App alle 10 statt 30 Sekunden nach Änderungen. Allein oder mit verstecktem Tab bleibt es bei 30 Sekunden.

- 2.36.0: Änderungen anderer Verwalter erscheinen nach etwa 30 Sekunden von selbst (Modul `gleichzeitig.js`), ohne Formular, Dialog, Stimmen-Editor oder Wiedergabe zu stören. Hinweis, wenn jemand dasselbe Stück bearbeitet oder dasselbe Konzert offen hat. Gleichzeitige Änderungen werden pro Feld zusammengeführt statt pro Stück oder Konzert; haben beide dasselbe Feld geändert, fragt die App beim Speichern nach oder meldet, was überschrieben wurde. Auch beim Speichern der Stimmen-Zuteilung. Keine neuen Dateien im Archiv. Änderungen direkt in OneDrive brauchen weiterhin ↻.

- 2.35.1: «Neues Stück» und «Einsortieren» öffnen denselben Dialog (Modul `neues-stueck.js`): PDFs zuoberst, darunter alle Angaben, «Speichern» oder «Speichern und Stimmen erkennen». Beim Einsortieren sind PDFs und Angaben aus dem Dateinamen schon drin. Hinweis auf einen schon vorhandenen Titel jetzt auch bei «Neues Stück»

- 2.35.0: Aufgeräumtes Archiv: Neben `_notenarchiv.json` gibt es nur noch einen App-Ordner `_app/` (Modul `core/ablage.js`) mit Protokoll, Anwesenheit (eine Datei für alle statt eine pro Browser), Zwischenspeicher und vorbereiteten Stimmen. Die App zieht vorhandene Dateien beim ersten Start selbst um und löscht die alten Ordner; Protokoll-Einträge bleiben erhalten. Ist noch irgendwo eine ältere Version offen, legt sie ihre alten Ordner wieder an; sie werden beim nächsten Start wieder eingesammelt. Versionen vor 2.35.0 sehen die umgezogenen Protokoll-Einträge und die Anwesenheit nicht.

- 2.34.0: Sehen, wer das Archiv gerade offen hat: Knopf oben neben ↻ («Nur du», Name oder Anzahl), antippen zeigt die Liste mit dem, was die Personen gerade machen; kurze Meldung, wenn jemand dazukommt. Jeder Browser schreibt dafür eine kleine Datei in den Ordner `_anwesend/` im Archiv (Modul `anwesend.js`). Versionen vor 2.34.0 melden sich nicht.

- 2.33.1: «Neues Stück» wie beim Einsortieren: «Speichern» oder «Speichern und Stimmen erkennen» (sobald PDFs gewählt sind) statt des Häkchens

- 2.33.0: Einsortieren öffnet das ganze Stück-Formular wie bei «Neues Stück» (alle Angaben, «Angaben suchen», Genre, weitere PDFs) mit «Speichern» oder «Speichern und Stimmen erkennen», auch aus der Stücksuche und im Konzert. Gibt es den Titel schon, lässt sich wählen: zum vorhandenen Stück oder eigenes Stück

- 2.32.0: Stimmen-Editor zum Durchgehen: «Alle Seiten durchgehen» öffnet Seite für Seite die Grossansicht (Fortschritt, «Weiter» mit Enter oder →, ← zurück, «angesehen» pro Seite); Werkzeuge dort mit Text (Drehen, In Hälften teilen, Quer teilen, Gerade stellen, Ränder weg); Übersicht rechts nach Besetzung mit gefunden ✓ / unsicher ⚠ / fehlt, Klick öffnet die Seite; «+» statt «Weitere Stimme auf diesem Blatt»; Filter ohne leere Knöpfe; feste Leiste unten mit Stand und «Speichern»; «Aufbau» statt «Vorlage»

- 2.31.1: Editor: Knöpfe ∠ und ⬚ zeigen in der Grossansicht, ob sie eingeschaltet sind (vorher dort ohne Markierung); unter der Seite steht «wird gerade gestellt» bzw. «Ränder werden weggeschnitten»

- 2.31.0: Einzel-PDFs wieder unverändert: jede Seite bzw. jeder Ausschnitt genau wie im Original (gleiche Grösse, kein Massstab, keine Qualitätsänderung). Gerade stellen (∠) und Ränder wegschneiden (⬚) nur noch auf Wunsch, pro Seite im Editor; im Druck zusätzlich für alle Seiten wählbar (Standard aus). Druck passt Seiten ohne Rand und ohne Vergrösserung ein. Partituren: Lage nur aus den Notenlinien, kein Raten mehr per 180°-Drehung

- 2.30.0: Stimmen im Hintergrund vorbereiten: Für neu angelegte, einsortierte und ins Konzert gelegte Stücke (beim Start auch für Stücke in kommenden Konzerten) läuft die Texterkennung still im Hintergrund und legt eine Vorauswahl `_stimmen_entwurf.json` in den Stückordner. «Stimmen erkennen» zeigt sie sofort; erst «Speichern» erstellt `_stimmen.json` und die Einzel-PDFs. Nicht auf dem Handy. A3-Blätter mit zwei A4-Stimmen nebeneinander werden automatisch in linke und rechte Hälfte geteilt (im Editor mit ⇤⇥ / ⇥⇤ teilen oder als ganze Seite behalten); A3-Seiten bleiben beim Druck «Automatisch» A3

- 2.29.0: Einheitliche Bedienung: was etwas auslöst, ist überall ein Knopf (z. B. «Stimmen erkennen» im Konzert und im Druck, «Zu pflegen» auf der Übersicht), Links öffnen nur noch Stücke, Konzerte und PDFs. Link zur Mitgliederseite hervorgehoben, daneben «Link kopieren». Konzertseite am Handy nicht mehr seitlich verschoben.
- 2.28.1: Protokoll als Reiter in den Einstellungen. Mitgliederseite: Noten wieder nur unter dem Programm (kein «Meine Noten» oben). «Verwalter einladen» erkennt, wenn der hinterlegte Freigabelink zu einem anderen Ordner führt (kopiertes Archiv).
- 2.28.0: Protokoll (Modul `protokoll.js`): wer hat wann was geändert, bei Stücken, Konzerten und Einstellungen, mit Suche und Filter; «Verlauf anzeigen» im Menü ⋯ von Stück und Konzert. Gespeichert pro Monat in `_protokoll/` im Archiv. Änderungen direkt in OneDrive oder mit älteren Versionen erscheinen nicht.
- 2.27.0: Einladungslink für Verwalter (Einstellungen › Archiv und Konto › «Verwalter einladen», Modul `einladung.js`): öffnet die App und verbindet nach der Anmeldung gleich das Archiv. Die App prüft den Freigabelink und warnt, wenn er für alle offen ist.
- 2.26.0: Einfachere Bedienung. Konzert: ein Knopf «Für Mitglieder freigeben» statt «Aktualisieren», «Mappen aktualisieren» und «Mitgliederseite aktualisieren»; darüber steht, welchen Stand die Mitglieder sehen und was noch nicht freigegeben ist (`mp.pr`, `relInfo`). Unter jedem Stück im Programm steht, ob die Stimmen bereit sind, mit Link zum Erkennen oder Prüfen. Suche immer im ganzen Archiv, unabhängig von Wortreihenfolge und Akzenten. «Angaben fehlen» zählt den Arrangeur nicht mehr. Übersicht: Kennzahlen anklickbar, «Neues Konzert» direkt dort. Mitgliederseite: «Meine Noten» für die gemerkte Stimme ganz oben, bei «Ganzes Konzert» steht «2 von 3 Stücken» und was nicht dabei ist.
- 2.25.1: Mitgliederseite sofort aktuell: liest die Linkliste über die GitHub-Schnittstelle (raw.githubusercontent.com hielt bis 5 Minuten eine alte Fassung, bleibt als Ersatz). Stimmen mit nur einem Stück: keine Mappe, die Stimme selbst wird verlinkt; die Mitgliederseite zeigt dann nur dieses Stück. Nach dem Bearbeiten eines Stücks in einem veröffentlichten Konzert (z. B. Dauer) wird die Mitgliederseite automatisch neu veröffentlicht.
- 2.25.0: PDFs hineinziehen geht auch beim Bearbeiten eines Stücks (Hochladen beim Speichern) und im Reiter «Noten» (sofort).
- 2.24.0: Bei «Neues Stück» lassen sich PDFs auch ins Fenster ziehen. Gewählte Dateien stehen als Liste und lassen sich einzeln entfernen.
- 2.23.1: Reiter «Mitglieder» in den Einstellungen heisst neu «Mitglieder und Suche».
- 2.23.0: «Angaben suchen» ohne MusicBrainz (zu oft nicht erreichbar), dafür mit YouTube (Dauer, Arrangeur; kostenloser Schlüssel in den Einstellungen). Links «Selbst schauen» öffnen die Suche von YouTube, Spotify, SoundCloud, Ruh, HeBu, Frank und Lake Music mit dem Titel.
- 2.22.0: «Angaben suchen» fragt auch Brass-Band-Verlage ab (Obrasso, brassband.co.uk, Lindner, Just Music). Weil deren Seiten im Browser gesperrt sind, läuft die Suche als GitHub-Workflow «Verlagssuche» im Repository der Mitglieder-Linkliste (`werkzeug/verlage.mjs`, Ergebnis unter `verlage/`). Einmalige Einrichtung unter Einstellungen › Mitglieder.
- 2.21.0: Ein Knopf «Angaben suchen» ersetzt «Vorschlag aus Ordnername» und «Aus PDF lesen». Er durchsucht Namen, Noten, Archiv, Demoaufnahmen und das Internet und schlägt Titel, Komponist, Arrangeur, Genre, Besetzung, Schwierigkeit und Dauer vor, mit Quelle und Sicherheit. Ausgefüllte Felder bleiben, bis man etwas anderes wählt. Online-Quellen im neuen Modul `online.js`.
- 2.20.0: Testumgebung klar von der Produktion getrennt. Die Testversion (`…/Notenarchiv-dev/`) merkt sich einen eigenen Ordner (`na_dev_loc`) und Zwischenspeicher und fragt beim ersten Start danach; die Produktion behält ihren. Oranger Balken «Testumgebung» mit Ordnername, «TEST» in Symbol und Tab-Titel. Rückfrage und roter Balken, wenn trotzdem der Produktions-Ordner verbunden wird. Eigene Linkliste `mitglieder-dev.json`, damit Tests die echte Mitgliederseite nicht überschreiben; Freigabelinks der Produktion werden aus einem kopierten Testarchiv nicht aufgehoben.
- 2.19.4: Die Stücksuche im Konzert findet auch noch nicht einsortierte Stücke. «Einsortieren …» öffnet das Formular, «Einsortieren und hinzufügen» legt den Stückordner an und kopiert das Stück gleich ins Konzert.
- 2.19.3: Mitgliederseite lädt ihre Dateien immer frisch (Zusatz ?v=, wechselt alle 5 Minuten), damit Mitglieder nach einem Update keine alte Version aus dem Browser-Speicher sehen.
- 2.19.2: Die Suche findet auch Stücke, die noch nicht einsortiert sind (PDFs ohne Stückordner). Sie erscheinen über der Stückliste unter «Noch nicht einsortiert», mit PDF-Ansicht und Einsortieren direkt aus der Suche.
- 2.19.1: Mitgliederseite: Farbwahl als dezente Auswahlliste («Vereinsfarbe» oder eigene Farbe) statt Farbpunkten.
- 2.19.0: Einstellungen neu aufgebaut in Reitern (Allgemein, Besetzung, Mitglieder, Archiv und Konto); jeder Bereich zeigt, ob er nur für diesen Browser oder für alle gilt. Farbe: «Standard» als erste Wahl, die Standardfarbe des Archivs als Auswahlliste darunter.
- 2.18.3: Standardfarbe für das ganze Archiv (Einstellungen › Für das ganze Archiv, cfg.acc): gilt für alle Verwalter ohne eigene Farbe, für Logo und Mitgliederseite. Eigene Farbe pro Browser bleibt möglich und lässt sich zurücksetzen.
- 2.18.2: Schlichteres Logo («N» auf einer Fläche) in der gewählten Akzentfarbe (auch Favicon und Home-Bildschirm). Die Mitgliederseite übernimmt die Farbe des Verwalters (Feld `ac` in mitglieder.json, wird beim Farbwechsel neu veröffentlicht); Mitglieder können dezent unten links eine eigene Farbe für ihr Gerät wählen.
- 2.18.1: Mitgliederseite: Programm und Demoaufnahmen in einer Liste, die Aufnahme steht als Abspielknopf in der Zeile ihres Stücks (Zuordnung aus der App, sonst über den Namen); nicht zugeordnete unter «Weitere Aufnahmen».
- 2.18.0: Hilfe überarbeitet und ergänzt (69 Themen, neu u. a. erste Schritte, Ordneraufbau, Fehlermeldungen, Mappen und «veraltet», Mitgliederseite und ihr Link, GitHub-Zugang Schritt für Schritt, Aufnahmen zuordnen, Programmdauer, Qualität der Einzel-PDFs); der Assistent erkennt neu u. a. fehlende Mappen, veraltete Mappen, nicht veröffentlichte Konzerte und einen fehlenden GitHub-Zugang. Neu eine eigene Hilfe auf der Mitgliederseite (`js/mitglieder-hilfe.js`, ?-Knopf unten rechts): nur was Mitglieder tun können (Noten finden, drucken, auf Tablet speichern, A5, ganze PDFs, Aufnahmen, Lesezeichen, Probleme melden), mit passenden Fragen zur gewählten Ansicht. Die Suche liegt gemeinsam in `js/core/hilfe-suche.js`.
- 2.17.4: Mitgliederseite: Programm und Demoaufnahmen zuerst, Stimmenwahl kompakter (Register nebeneinander, kleinere Knöpfe).
- 2.17.3: Mitgliederseite neu gestaltet: Konzertkarten mit Datum, farbiger Kopf mit Countdown, Stückzahl, Dauer und Aufnahmen; Noten in zwei Schritten (Stimme wählen, öffnen und drucken); Programm und Demoaufnahmen nebeneinander. Die gewählte Stimme wird auf dem Gerät gemerkt.
- 2.17.2: Demoaufnahmen von Hand einem Stück zuordnen (Auswahl neben der Aufnahme, gespeichert pro Konzert als `am`); die Länge wird dann als Dauer übernommen.
- 2.17.1: Demoaufnahmen zeigen ihre Länge, im Konzert und auf der Mitgliederseite.
- 2.17.0: Im Konzertprogramm öffnet ein Tipp auf den Titel das Stück im Archiv (Zurück führt ins Konzert). Stücke ohne Dauer erhalten sie automatisch aus der passenden Demoaufnahme des Konzerts (Dateiname enthält den Titel), beim Öffnen des Konzerts und nach dem Hochladen.
- 2.16.3: Entschlüsseln repariert (z. B. Verlags-PDFs aus Adobe Acrobat mit AES-256): die alten Querverweise der Originaldatei werden entfernt, sonst blieb die Datei für pdf-lib verschlüsselt. Einzel-PDFs sind jetzt wieder so scharf wie das Original (Notenschrift als Vektor). Betroffene Einzel-PDFs neu erstellen.
- 2.16.2: Korrektur zu 2.16.1: Bei manchen Notensatz-PDFs ging beim Entschlüsseln die Notenschrift kaputt. Die App vergleicht jetzt die entschlüsselte Datei mit dem Original (erste Seiten mit pdf.js gezeichnet); weicht sie ab, wird die Seite als Bild mit 300 dpi übernommen. Betroffene Einzel-PDFs neu erstellen.
- 2.16.1: Einzel-PDFs und Druck in voller Qualität auch bei verschlüsselten Verlags-PDFs (Bearbeiten gesperrt, Öffnen ohne Passwort): sie werden vorher entschlüsselt, statt als unschärferes Bild (200 dpi) übernommen zu werden. Bilder als Notlösung neu mit 300 dpi. Betroffene Einzel-PDFs neu erstellen.
- 2.16.0: Mitglieder werden nie ins Archiv verlinkt: Mappen und Links entstehen nur aus der Kopie im Konzertordner (`_stimmen.json`, Einzel-PDFs im Ordner `Stimmen`, Original-PDFs). Nach «Aktualisieren» eines Stücks im Konzert werden Mappen, Links und Mitgliederseite automatisch erneuert. Links auf nicht mehr verwendete Dateien (auch Archiv-Links aus 2.15.0) werden aufgehoben. «Veraltet» nur noch bei Änderungen an Programm, Besetzung oder Konzertname.
- 2.15.0: Mappen verwenden die Einzel-PDFs der Stimmen-Erkennung (Ordner `Stimmen` im Stückordner, schon druckfertig) direkt: Links auf diese Dateien, die ganze Mappe pro Stimme wird nur noch aus ihnen zusammengesetzt. Gezeichnet wird nur noch für Stücke ohne Einzel-PDFs. Stücke ohne Erkennung: Links auf die Original-PDFs im Archiv (bleiben auch nach «Aktualisieren» im Konzert gültig). Kein Dialog mehr (Darstellung wie die Einzel-PDFs: A4, Karten A5).
- 2.14.0: Mitgliederseite neu aufgeteilt: links die Konzerte (anstehend, vergangen), rechts das gewählte Konzert mit Programm (Komponist, Arrangeur, Dauer, Gesamtdauer), Demoaufnahmen (Freigabelinks, spielen in OneDrive) und Noten (Stimme wählen, Mappe und Stücke). Auf dem Handy zuerst die Liste, dann das Konzert. Nach dem Hochladen oder Löschen einer Aufnahme wird die Mitgliederseite aktualisiert. Linkliste Version 2 (`p`, `au`).
- 2.13.0: Mappen aktualisieren viel schneller: nur Stücke mit geänderter Erkennung oder Darstellung werden neu gezeichnet, unveränderte PDFs bleiben und werden bei neuer Nummer nur umbenannt; die ganze Mappe einer Stimme entsteht nur neu, wenn sich ihre Stücke geändert haben; Freigabelinks nur für neue Dateien (`mp.pc`, `mp.vh`, `mp.lk`). Stücke ohne Erkennung: Links direkt auf die PDFs im Konzertordner statt Kopie nach `Mappen/Originale` (nach «Aktualisieren» eines solchen Stücks gelten die Mappen als veraltet). Der Nur-Lesen-Link auf «Aktuelle Literatur» wird beim Veröffentlichen automatisch erstellt; der Eintrag in den Einstellungen entfällt.
- 2.12.0: Stücke ohne Stimmen-Erkennung kommen mit ihren ganzen Original-PDFs in die Mappen (`Mappen/Originale/NN - Titel/`, `concerts[name].mp.og`) und auf die Mitgliederseite (in der Stückliste jeder Stimme; ein Konzert ganz ohne Erkennung zeigt direkt die PDFs). Knopf «Öffnen ↗» neben «Link kopieren» für die Mitgliederseite.
- 2.11.3: Mitgliederseite zeigt auch vergangene Konzerte, getrennt in «Anstehend» und «Vergangen» (vorbei markiert).
- 2.11.2: Mappen schneller (bis zu 4 Dateien gleichzeitig hochladen, während die nächsten PDFs entstehen); Hinweis, wenn Mappen aus 2.10 noch keine Links für die Mitgliederseite haben.
- 2.11.1: GitHub-Zugang für die Mitgliederseite im Archiv gespeichert (`cfg.mg.tk`, Einstellungen › Für das ganze Archiv) statt pro Browser; ein in 2.11.0 im Browser gespeicherter Token wird weiter verwendet, bis er neu hinterlegt wird.
- 2.11.0: Mitgliederseite `mitglieder.html` (ohne Anmeldung): Konzert und Stimme wählen, ganze Mappe oder einzelne Stücke als PDF in OneDrive öffnen und drucken; Auswahl in der Adresse (Lesezeichen). Beim Erstellen der Mappen entsteht pro PDF ein Freigabelink (Nur ansehen, jeder mit dem Link); die Dateien werden überschrieben statt neu angelegt, die Links bleiben gleich. Die App schreibt die Linkliste `mitglieder.json` mit einem Fine-grained Token (nur im Browser, Einstellungen › Dieser Browser) ins Repository `grobma/Notenarchiv-mitglieder` (änderbar). Vergangene und gelöschte Konzerte verschwinden von der Mitgliederseite.
- 2.10.1: Link für Mitglieder in den Einstellungen unter «Für das ganze Archiv» (einmal hinterlegen, gilt für alle Konzerte); im Konzert nur noch «Link kopieren».
- 2.10.0: Mappen für Mitglieder (Modul `mappen.js`): im Konzert «Für Mitglieder» → «Mappen erstellen» legt im Konzertordner `Mappen` an, pro Stimme eine PDF mit dem ganzen Programm und einen Ordner mit den Stücken einzeln, druckfertig (A4, A5 oder automatisch). Hinweis «veraltet» bei Änderungen an Programm, Stimmen oder Besetzung (`concerts[name].mp` in `_notenarchiv.json`). Link für Mitglieder (`cfg.ml`) hinterlegen, von OneDrive erstellen lassen, kopieren. Der Ordner `Mappen` zählt nicht als Stück im Konzert.
- 2.9.0: Hilfe: kleine ?-Zeichen bei Überschriften (antippen zeigt eine kurze Erklärung, «Mehr dazu» die ganze), Maus-Hinweise an wichtigen Knöpfen und ein Hilfe-Assistent (runder ?-Knopf unten rechts). Der Assistent kennt die aktuelle Seite, schlägt passende Fragen vor (z. B. bei Seiten ohne Stimme), beantwortet freie Fragen aus den Hilfetexten (tolerant gegenüber Tippfehlern, ohne Server und ohne KI) und bietet Knöpfe wie «Zuteilung prüfen» oder «Zeig es mir». Alle Texte in `js/modules/hilfe-texte.js`. Auf Handy und Tablet bedienbar (Assistent im Vollbild, Hinweise von unten). ?-Zeichen ausschaltbar in den Einstellungen unter «Dieser Browser».
- 2.8.0: Stimmen druckfertig: Einzel-PDFs und Druck schneiden weisse Ränder weg, stellen schiefe Scans anhand der Notenlinien gerade (bis ±3°) und passen jede Seite auf A4 oder A5 ein (halbe Seiten und A5-Seiten auf A5, sonst A4; hoch oder quer wie der Inhalt, z. B. Partitur quer), oben bündig mit 5 mm Rand. Druck: Papier «Automatisch» (neu Standard) und «2 A5-Seiten auf ein A4-Blatt» mit Schnittlinie

- 2.7.0: Stimmen erkennen direkt beim Erfassen: im Dialog «Neues Stück» Häkchen «Danach Stimmen erkennen» (sobald PDFs gewählt sind, standardmässig an), beim Einsortieren Knopf «+ Stimmen» (einsortieren, erkennen, danach zurück zur Liste)

- 2.6.1: «Aus PDF lesen» bei Scans zuverlässiger: nur der Kopf über dem ersten Notensystem wird gelesen (nicht mehr Noten als Text), alle vier Lagen werden versucht (gedrehte Scans), unbrauchbare Zeilen werden verworfen; Stücke mit erkannten Stimmen verwenden den schon gelesenen Text (sofort); nach der Partitur werden auch die übrigen PDFs versucht; Name rechts oben wird als Komponist vorgeschlagen

- 2.6.0: «Aus PDF lesen» funktioniert auch bei Scans: ohne eingebetteten Text wird der obere Teil der ersten Seite mit Texterkennung gelesen; neu auch Vorschlag für den Titel (grösste Schrift oben) und Knopf «T» bei den gelesenen Zeilen; «Arranged by» wurde zu «anged by» gekürzt, behoben; pdf.js kommt aus lib/ statt aus dem Internet

- 2.5.1: Fehler «Expected instance of e, but got instance of undefined» beim Erstellen von Stimmen- und Druck-PDFs behoben: Seiten, die pdf-lib nicht übernehmen kann, werden mit pdf.js als Bild (200 dpi) eingesetzt; Fehlermeldungen nennen Datei und Seite

- 2.5.0: Einheitliche Bedienung: ein Hauptknopf pro Ansicht («Neues Stück» oben und «Bearbeiten» als normale Knöpfe), Konzert mit Menü ⋯ wie das Stück (Ordner in OneDrive öffnen, Konzert löschen), korrekte Einzahl/Mehrzahl überall statt «Stück(e)», «Konzert anlegen» statt «Speichern» beim neuen Konzert, Einstellungen gruppiert (für das ganze Archiv, dieser Browser, Archiv und Konto) und als Menüpunkt in der Seitenleiste, Übersicht mit «Stücke ohne erkannte Stimmen», kürzerer Suchtext auf dem Handy. Regeln in MODULE.md ergänzt

- 2.4.1: Druck: bei «Bestimmte Stimmen» stehen die gewählten Stimmen untereinander, jede mit eigener Anzahl; bei Stücken ohne erkannte Stimmen direkter Link «Stimmen erkennen», danach zurück in die Druckzentrale

- 2.4.0: Druckzentrale (Menü «Druck» unter Konzerte) mit «Bestimmte Stimmen» und «Alle Stimmen»; Standardanzahl pro Stimme in der Besetzung; Knöpfe «Drucken» auf der Stückseite und beim Konzert

- 2.3.0: Stimmen direkt im Reiter «Noten» der Stückseite (nach Register, Ansehen und Herunterladen), Original-PDFs aufklappbar darunter; eigene Stimmen-Ansicht entfällt. Beim Speichern der Zuteilung wird geprüft, ob alle Seiten einer Stimme zugeordnet sind; sonst Rückfrage mit den betroffenen Seiten und Hinweis auf der Stückseite

- 2.2.0: Stimmen-Erkennung etwa 20-mal schneller: Notensysteme werden übersprungen, gelesen werden nur der Kopf der Seite und grosse Lücken (Titel, Stimmen-Beschriftungen), alles in einem Durchgang pro Seite; Lage der Seite ohne zusätzliche Probe; bis zu 4 Erkennungen parallel; Seitenzahlen wie «- 2 -» gelten nicht als Stimmennummer, Folgeseiten mit gleicher Beschriftung werden angehängt. Menü: «Einsortieren» als Untermenü von «Alle Stücke» (nur wenn es lose PDFs gibt)

- 2.1.0: Vorlagen für die Besetzung (erstellen, bearbeiten, löschen, übernehmen; für alle); Brass-Band-Vorlage mit «Cornet»; Stimmen-Erkennung: «Fortsetzung der vorherigen Stimme» von Hand wählbar, Folgeseiten mit kleiner Kopfzeile oder gleicher Beschriftung werden automatisch als Fortsetzung erkannt, Seiten ohne Beschriftung gehören immer zur vorherigen Stimme; Lernen aus Korrekturen; Stückseite linksbündig, Reiter ohne Scrollbalken

- 2.0.0: Neue Stückseite mit Reitern statt Seitenpanel; Modul «Stimmen» (Stimmen erkennen und zuteilen, Einzel-PDFs im Ordner `Stimmen`, Stimmen-Ansicht, fehlende Stimmen, Filter); Besetzung in den Einstellungen; Stimmen werden beim Kopieren ins Konzert mitkopiert und bei Änderungen als «im Archiv geändert» gemeldet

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
