# Aufbau und Module

Die App besteht aus einer HTML-Datei, einer CSS-Datei und mehreren JavaScript-Dateien. Es gibt keinen Build-Schritt: Die Dateien werden in `index.html` der Reihe nach mit normalen `<script>`-Tags geladen und teilen sich einen gemeinsamen Gültigkeitsbereich. Eine Funktion aus einer Datei kann also direkt in einer anderen verwendet werden.

## Dateien

```
index.html                  Einstieg: lädt CSS und Skripte in fester Reihenfolge
css/app.css                 gesamtes Aussehen, inkl. Handy-Ansicht und Dunkelmodus
js/core/                    Kern, wird von allen Modulen gebraucht
  config.js                 Version (VER, VERD), Client-ID (CFG), Icon, Design-Umschaltung
                            Testumgebung: DEV, eigener Ordner (LOCK) und Zwischenspeicher (IDBN), Balken (devBar)
  util.js                   $, esc, toast, Rückfragen (ask, sure), Symbole (IC), Fortschritt (prog, busy, work), Suche (hits, fold),
                            IndexedDB (idb, idbClear), Dateiauswahl, Datum (fmt), Namenserkennung (parseName)
  state.js                  Zustand S, byId, byP, cur, genres, m (Metadaten eines Stücks), bad, fname (Ordnername),
                            base, srcOf/itemOf/inC (welches Stück zu einem Konzert-Eintrag gehört)
  noten.js                  Notenstimmen ohne Oberfläche: Bibliotheken laden (needLib), Besetzung (bes, BES_BB, vName,
                            vMissing), Stimmenerkennung (voiceOf, matchVoice), Seitenanalyse mit Texterkennung,
                            Bereiche/Schnitte, Sitzung NT, Speichern/Laden (ntSerialize, ntRestore), PDF einer Stimme (ntPdf),
                            druckfertig machen (ntMeasure: Schieflage und Rand, ntSheet: A4/A5, ntPlace), Druck (ntPrint)
  onedrive.js               Anmeldung (tok), Graph-Zugriff (gf, up), Ordner/Dateien (GD, GF; GD.copyTo kopiert
                            auf dem Server), Archiv verbinden, lesbarer Ort (rootPath)
  ablage.js                 App-Ordner _app im Archiv: appRead, appEdit (gleichzeitiges Schreiben), appPut, appDel;
                            appTidy räumt Dateien früherer Versionen dorthin um (kennt protokoll.js und stimmen-bg.js)
  data.js                   Archiv einlesen (scan, refresh), Metadaten speichern (save; saveM bündelt und versucht es bei Netzfehlern weiter,
                            saveF liefert den Fehler ans Formular), Umbenennen ohne Datenverlust (mvMeta, mvHeal), idRefs,
                            Hintergrund-Warteschlange (enq), Schnellstart-Index, moveDir, copyDir, folderFor
  hilfe-suche.js            Suche in Hilfetexten (hFind), auch von der Mitgliederseite gebraucht
  hilfe-video.js            kurze Videos zur Hilfe (HVID: Schlüssel → Titel, Sekunden; hVideo spielt hilfe/<Schlüssel>.mp4), auch von der Mitgliederseite gebraucht
  ui.js                     Anmeldeseite (gate), Grundgerüst (shell), render(), Kern-Aktionen A, Ereignisse
js/modules/                 Funktionen, die man einzeln weiterentwickeln kann
  uebersicht.js             Startseite
  archiv.js                 Stückliste, Filter, Cover, Stückseite mit Reitern, Bearbeiten, PDFs, neues Stück
  einsortieren.js           lose PDFs zu Stücken machen
  neues-stueck.js           ein Dialog für «Neues Stück» und «Einsortieren» (neuDlg)
  konzerte.js               Konzerte, Programm, Nummerierung, Stücke ins Konzert kopieren; Mappen ohne Datum (concerts[name].mb = 1,
                            isMb, kt und cOpts in state.js) sind sonst gleich wie Konzerte, auf der Mitgliederseite m: 1
  audio.js                  Demoaufnahmen pro Konzert
  mappen.js                 Mappen für Mitglieder im Konzertordner (Ordner Mappen, eine PDF pro Stimme und Stücke einzeln),
                            Freigabelinks pro PDF, Linkliste mitglieder.json auf GitHub (mgPublish, Token im Archiv cfg.mg.tk),
                            Bereich «Für Mitglieder» in der Konzertansicht (mapPan), Stand und Freigabe (relInfo, mgRelease, mgWithdraw), Einstellungen (mlPan, ghPan),
                            cfg.mg.due = Mitgliederseite noch nicht nachgeführt (mgDue versucht es wieder)
mitglieder.html             Mitgliederseite ohne Anmeldung; lädt nur css/app.css, js/core/config.js und die Dateien js/mitglieder*.js
js/mitglieder.js            liest mitglieder.json (Repository MG_REPO oder ?r= aus demselben GitHub-Konto; nur Links auf OneDrive/SharePoint) und zeigt Konzert › Stimme › PDFs
js/mitglieder-offline.js    Noten auf dem Gerät (OFF): Speicher (IndexedDB na_mg_noten, Testumgebung na_mg_noten_dev), Bereich unter der Stimme, Betrachter
js/mitglieder-ton.js        Demoaufnahmen direkt abspielen (TON), Adresse über offItem (mitglieder-offline.js); sonst öffnet sich OneDrive
mitglieder-sw.js            Service Worker nur für mitglieder.html (Start ohne Internet); neue Dateien der Mitgliederseite dort in FILES eintragen
mitglieder.webmanifest      Name und Symbol (bilder/) für den Home-Bildschirm
  vorschlaege.js            «Angaben suchen» im Stück-Formular: Funde aller Quellen sammeln (SG), gewichten (sgGroups), übernehmen
  online.js                 Online-Quellen dafür (ONLINE): Apple Music, YouTube, Wikipedia, Wind Repertory Project;
                            dazu «Verlage» über GitHub (startet werkzeug/verlage.mjs im Repository der Linkliste, Vorlage des Workflows: VLY)
  sicherung.js              tägliche Kopie der Angaben (_app/sicherung-JJJJ-MM-TT.json), Zurückholen; sperrt das Speichern (S.noM), wenn
                            _notenarchiv.json fehlt oder beschädigt ist (sichCheck)
  pflege.js                 PDF umbenennen/ersetzen, Genre umbenennen/löschen, Stücke zusammenführen, Inventarliste (CSV, Druck)
  einstellungen.js          Darstellung und Akzentfarbe (Farben in ACC, config.js), Besetzung (cfg.bes)
  einladung.js              Einladungslink für Verwalter (#archiv=…, cfg.inv): beim Start annehmen (invStart), Bereich in den Einstellungen (invPan)
  protokoll.js              Protokoll: wer hat wann was geändert (_app/protokoll-JJJJ-MM.json), Ansicht und Verlauf pro Stück/Konzert
  anwesend.js               wer das Archiv gerade offen hat (_app/anwesend.json, ein Eintrag pro Browser), Knopf #aw in der Kopfzeile; awWo() beschreibt, wo man arbeitet
  gleichzeitig.js           Änderungen anderer übernehmen (lvTick fragt ab, lvPull liest ein, lvFree: stört es gerade?), Warnungen (lvWarn),
                            Prüfung vor dem Speichern (lvFresh, lvAsk); erkennt Änderungen an _notenarchiv.json und am Protokoll
  motto.js                  «Programm vorschlagen» im Konzert: Motto → Themen (moThemes) → passende Stücke (moHit, moRate) → Programm in der
                            gewünschten Dauer (moPick, moOrder); Dialog mit Zustand MO, Motto in concerts[name].mo (cmeta behält es)
  motto-themen.js           die Themen dafür (MOTTO): Wörter im Motto (m, k), passende Titel, Komponisten, Genres; hier ergänzen, was nicht gefunden wird
  statistik.js              Aufführungen (history), Ansicht Statistik, Dauer aus Demoaufnahme, Programmdauer
  druck.js                  Druckzentrale (Ansicht druck): Auftrag DR, Stimmen pro Stück aus _stimmen.json (PJ),
                            PDF mit ntPrint (noten.js); Einstellungen im Browser (na_druck)
  hilfe-texte.js            alle Hilfetexte (HELP): ein Eintrag pro Thema, Aufbau oben in der Datei
  hilfe.js                  ?-Zeichen bei Überschriften, Maus-Hinweise, Hilfe-Assistent (Knopf unten rechts), Suche in HELP
  serie.js                  Mehrfachauswahl in der Stückliste (S.ms, msBar)
  stimmen.js                Stimmen erkennen und zuteilen (Editor: Ansicht stimmen mit S.st = 'edit'), Einzel-PDFs im
                            Unterordner Stimmen, Reiter «Noten» mit den Stimmen (stTab), Filter «Stimmen nicht erkannt/unvollständig»
  stimmen-bg.js             Stimmen im Hintergrund vorbereiten (bgAdd, bgScan): Texterkennung vorab, Entwurf _app/entwurf-<Ordner-ID>.json,
                            den stStart sofort öffnet; stSave löscht ihn (bgDrop). Auslöser: neues Stück, Einsortieren, addToC
lib/                        pdf.js, pdf-lib, Tesseract; nur über needLib() laden, nie fest in index.html. Ausnahme: msal-browser (Anmeldung)
js/mitglieder-hilfe.js      Hilfe der Mitgliederseite (MHELP, ?-Knopf), nur Mitglieder-Funktionen; braucht core/hilfe-suche.js
js/main.js                  Start der App, muss immer als letzte Datei geladen werden
```

## Reihenfolge

Kern → Module → `main.js`. Ein Modul darf beim Laden nur auf Dinge aus dem Kern zugreifen. Innerhalb von Funktionen (die erst später aufgerufen werden) darf es alles verwenden, auch Funktionen anderer Module.

## Erweiterungspunkte

Ein neues Modul hängt sich über vier Stellen in die App ein, alle in `js/core/ui.js` definiert:

| Was | Wie |
|---|---|
| Eigene Ansicht im Hauptbereich | `VIEWS.meineansicht = () => '<div class="bar"><h1>…</h1></div>…'` |
| Eintrag in der Seitenleiste | `NAV.push({view:'meineansicht', label:'Mein Modul', count:()=>S.data.length, icon:'<path d="…"/>'})` (`count` und `icon` sind optional) |
| Aktionen für Knöpfe | `Object.assign(A, { meineAktion(v){ … render() } })`, im HTML `<button data-a="meineAktion" data-v="…">` |
| Reiter auf der Stückseite | `DETAIL.push({id:'meinreiter', label:'Mein Reiter', html:x=>'…', count:x=>3})` (`count` optional). Eine einfache Funktion `x=>html` erscheint im Reiter «Angaben». |
| Hilfethema (?-Zeichen und Assistent) | `HELP.push({id:'mein.thema', g:'Bereich', v:['meineansicht'], t:'Frage?', k:'stichwörter', tip:'kurz', txt:'<p>…</p>', at:['h3','Überschrift'], sel:'[data-a="meineAktion"]'})`, Aufbau siehe `hilfe-texte.js` |
| Aktion während Hintergrund-Aktualisierung erlauben | `SAFE.add('meineAktion')` (nur für Aktionen, die nichts verändern) |

## Beispiel: neues Modul

`js/modules/statistik.js`:

```js
// Modul Statistik: Stücke pro Genre
VIEWS.statistik=()=>`<div class="bar"><h1>Statistik</h1></div><div class="pan">`+
  genres().map(g=>`<div class="it"><span>${esc(nice(g))}</span><small>${S.data.filter(x=>x.g===g).length}</small></div>`).join('')+
  `</div>`;
NAV.push({view:'statistik',label:'Statistik'});
```

Dann in `index.html` vor `main.js` eintragen:

```html
<script src="js/modules/statistik.js"></script>
```

## Regeln für Änderungen

- **Daten speichern:** Änderungen an Stückdaten in `S.M.pieces[id]`, an Konzerten in `S.M.concerts`, gemeinsame Einstellungen in `S.M.cfg`, danach `saveM()`. Das schreibt `_notenarchiv.json` im Hintergrund und prüft dabei, ob jemand anderes gleichzeitig gespeichert hat.
- **Nichts verlieren:** Zuerst die Datei oder den Ordner in OneDrive ändern, dann die Angaben. Umbenennen von Stück, Genre oder Konzert nur mit `mvMeta()` (data.js), das die Angaben auch dann rettet, wenn OneDrive ablehnt oder der Tab zugeht; Verweise in Konzerten und Statistik mit `idRefs()`. Löschen im Vordergrund mit `work()`, erst danach die Angaben entfernen. Formulare speichern mit `saveF()` (Fehler kommt zurück, das Formular bleibt offen), alles andere mit `saveM()`.
- **Keine neuen Dateien oder Ordner im Archiv:** Gemeinsame Daten gehören in `_notenarchiv.json`. Was dort nicht hineinpasst (gross, sehr häufig geschrieben oder nur zwischengespeichert), kommt als Datei in den Ordner `_app` über `appRead`/`appEdit`/`appPut` (ablage.js), ohne Unterordner und mit einem Eintrag in der Liste oben in `ablage.js`. Was nicht mehr gebraucht wird, löscht die Funktion selbst.
- **Protokoll:** jede Änderung am Archiv mit `lgS(saveM(), x, 'Text')` (Stück), `lgK(…, c, 'Text')` (Konzert) oder `lgE(…, 'Bereich', 'Text')` (Einstellungen) festhalten. Der erste Wert ist das Versprechen von `saveM()`/`enq()`, das bei Erfolg 1 liefert.
- **Gleichzeitig arbeiten:** Andere Verwalter sehen eine Änderung an Dateien nur, wenn sie im Protokoll steht (`lgS`/`lgK` mit der richtigen ID, bei Umbenennung `pv`). Objekte in `S.data` und `S.C` können sich zwischen zwei Aktionen ändern: nach einem `await` ausserhalb von `work()`/`enq()` mit `byId()`/`cur()` neu holen. Ein neues Formular ausserhalb von `#dlg`, das nicht gestört werden darf, in `lvFree()` aufnehmen.
- **Dateien und Ordner:** über die Methoden von `GD`/`GF` (`getDirectoryHandle`, `getFileHandle`, `move`, `rename`, `del`) bzw. `put()`; längere Vorgänge mit `work('Text …', async()=>{…})` für den Fortschrittsbalken, Hintergrundarbeit mit `enq('Text', async()=>{…})`.
- **Anzeigen:** Ansichten liefern HTML-Text; Werte aus dem Archiv immer mit `esc()` einsetzen. Nach einer Änderung `render()` aufrufen.
- **Einheitliche Bedienung:**
  - Rückfragen nur mit `await sure('Titel?', 'Text', 'Löschen')` (roter Knopf) oder `await ask(...)` mit eigenen Knöpfen, nie mit `confirm()` oder `prompt()`.
  - Löschen mit `IC.del` (Papierkorb), aus einer Liste entfernen mit `IC.rm`, Schliessen mit ✕. Knöpfe dafür: `<button class="mini del" … title="…" aria-label="…">`.
  - Dialoge in `#dlg`: Knöpfe unten rechts in `<div class="row dlgb">`, zuerst «Abbrechen» (`data-a="dclose"`), dann der Hauptknopf mit Klasse `b p`. Enter löst den Hauptknopf aus.
  - Meldungen mit `toast('Text')`, Fehler mit `toast('Text', 1)`; Fehler schliessen nach 15 Sekunden (`TERR`, mit Balken) oder beim Antippen.
  - Aktionen, die das Stück verlassen, in `LEAVE` (ui.js) aufnehmen; dann fragt die App bei ungespeicherten Änderungen nach.
  - Darstellung über Klassen in `css/app.css`, nicht mit `style="…"`. Rundungen und Schatten über `--r`, `--rs`, `--sh`, `--sh2` (Abschnitt 3.3.0 am Schluss der Datei).
  - **Ein Hauptknopf pro Ansicht** (`b p`): die wichtigste Aktion der Seite (z. B. «Neues Konzert», «PDF erstellen», «Stimmen erkennen»). Alles andere sind normale Knöpfe (`b`). «Neues Stück» oben ist ein normaler Knopf, damit der Hauptknopf der Seite hervorsticht.
  - **Knopf oder Link:** Was etwas auslöst oder zu einer Liste führt, ist ein Knopf (`b`, in Zeilen `b sm`), auch neben Hinweisen. Links (`<a>`) sind nur Namen, die sich öffnen lassen (Stück, Konzert, PDF, Stimme, Webseite). Knopftexte ohne «+» davor.
  - **Seitenkopf:** Übersichtsseiten mit `<div class="bar"><h1>Titel<small>Anzahl</small></h1>Hauptknopf</div>`. Detailseiten (Stück) und Editoren mit `<div class="ptop">` : links «← Zurück zu …» bzw. «← Abbrechen», rechts die Knöpfe. Ausnahme Stimmen-Editor: «← Abbrechen» links auf der festen Leiste `.stbar`, damit es beim Scrollen sichtbar bleibt.
  - **Seltene und löschende Aktionen** ins Menü ⋯ (`mwrap`, `mbtn`, `pmenu`, Zustand `S.pm`), Löschen zuletzt, rot (`dgt`), nach einer Linie. So bei Stück und Konzert.
  - **Anzahlen** immer mit `pl(n,'Stück','Stücke')`, nie «Stück(e)».
  - **Neu anlegen:** Hauptknopf im Dialog heisst «… anlegen» (z. B. «Konzert anlegen»), beim Bearbeiten «Speichern». «Neues Stück» und «Einsortieren» sind derselbe Dialog (`neuDlg`) mit «Speichern» und «Speichern und Stimmen erkennen».
  - **Auswahl:** Reiter (`ptabs`) wechseln Inhalte einer Seite, `seg` wählt eine von zwei bis drei Arten, `chip` sind Filter.
  - **Suchen** immer mit `hits(Suchtext)(Text)` (util.js), nie mit `includes()`: Akzente und Wortreihenfolge sind dann egal.
  - **Stück suchen und hinzufügen** überall mit `pkHtml()`, Programmlisten mit `pliHtml()` und einem Eintrag in `PLI` (archiv.js).
  - **Zurück-Knopf** der Stückseite: `S.bk` merkt sich, woher man kam (`bkName` in ui.js).
  - **Dialoge mit Eingaben:** jedes Feld braucht eine `id`; dann fragt `dclose` nach, bevor Eingaben verloren gehen (`dlgDirty`).
  - **Einstellungen:** gemeinsame Einstellungen (in `S.M.cfg`) unter «Für das ganze Archiv», Browser-Einstellungen (localStorage) unter «Dieser Browser».
- **Hilfe-Videos:** `vid:'schlüssel'` in einem Hilfethema zeigt «▶ …» aus `HVID` (core/hilfe-video.js), `rel:['anderes.thema']` die Zeile «Siehe auch». Ändert sich eine gezeigte Oberfläche deutlich, das Video in `hilfe/` neu aufnehmen (nur erfundene Beispielnoten, Untertitel im Bild, kein Ton).
- **Hilfe:** wer eine Funktion hinzufügt oder ändert, passt das Thema in `hilfe-texte.js` an (oder bringt mit `HELP.push` ein eigenes mit). Neue Ansichten in `HCTX` (hilfe.js) mit ihren häufigen Fragen eintragen. Änderungen an der Mitgliederseite in `js/mitglieder-hilfe.js` nachführen.
- **Version:** bei jeder Änderung `VER` und `VERD` in `js/core/config.js` sowie den Abschnitt «Version» im README anpassen.
- **Abhängigkeiten zwischen Modulen:** `data.js` ruft beim Aktualisieren `loadAudio()` (audio.js) und `checkC()` (konzerte.js) auf, falls vorhanden. Die Stückseite im Archiv-Modul zeigt die Konzerte und verwendet `addToC()`; der Reiter «Noten» kommt von `stTab()` (stimmen.js), der Filter von `stFilt()`. `ui.js` fragt über `stDirty()`/`stLeave()` nach ungespeicherter Stimmen-Zuteilung. Das Konzert-Modul kopiert `_stimmen.json` und den Ordner `Stimmen` mit. `data.js` überspringt den Ordner `Mappen` im Konzertordner (kein Stück); die Konzertansicht zeigt `mapPan()` (mappen.js), und `cmeta()` behält `concerts[name].mp`. Wer ein Modul entfernt, muss diese Stellen prüfen.

## Testen

Die Skripte laufen nur über `http(s)`, nicht durch Doppelklick auf die Datei, weil die Microsoft-Anmeldung eine Webadresse braucht. Am einfachsten mit GitHub Pages dieses Repositorys. Dessen Adresse (`https://grobma.github.io/Notenarchiv-dev/`) muss als zusätzliche Umleitungs-URI in der App-Registrierung stehen.
