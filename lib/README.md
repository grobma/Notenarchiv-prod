# Bibliotheken für Stimmen-Erkennung und PDF-Erzeugung

Diese Dateien stammen unverändert aus dem Werkzeug «Notendruck» und werden erst geladen, wenn man Stimmen erkennt oder ein Stimmen-PDF erzeugt (`needLib()` in `js/core/noten.js`).

| Datei | Inhalt | Lizenz |
|---|---|---|
| `pdf.min.js`, `pdf.worker.min.js` | pdf.js 3.11.174 (Mozilla): PDFs lesen und anzeigen | Apache 2.0 |
| `pdf-lib.min.js` | pdf-lib (Andrew Dillon): PDFs erzeugen | MIT |
| `tesseract.min.js` | Tesseract.js: Texterkennung | Apache 2.0 |
| `ocr-worker.js` | Tesseract-Worker mit eingebautem Kern und englischem Sprachpaket in einer Datei | Apache 2.0 |

`ocr-worker.js` enthält das Sprachpaket und den Tesseract-Kern bereits; die Anfragen nach `https://local/...` werden im Worker selbst beantwortet und gehen nie ins Internet.
