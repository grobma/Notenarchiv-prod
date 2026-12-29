// Hilfe der Mitgliederseite: runder ?-Knopf unten rechts öffnet einen kleinen Assistenten, der nur erklärt, was Mitglieder
// hier tun können (Noten finden, drucken, speichern, Aufnahmen anhören). Sucht mit hFind (core/hilfe-suche.js), ohne Server.
// Unabhängig vom Aufbau der Seite: liest nur die Auswahl aus der Adresse (#k=Konzert&s=Stimme). Aussehen aus app.css (#hfab, #hlp).
const MHELP=[
{id:'m.was',t:'Was ist diese Seite?',k:'was ist das seite mitgliederseite noten wozu übersicht',
 txt:`<p>Hier findest du die Noten für die Konzerte der Musikgesellschaft: das <b>Programm</b>, die <b>Demoaufnahmen</b> zum Üben und deine <b>Stimme</b> als PDF zum Ansehen, Drucken oder Speichern.</p><p>Eine Anmeldung ist nicht nötig. Du kannst hier nichts kaputt machen oder verändern.</p>`},
{id:'m.finden',t:'Wie finde ich meine Noten?',k:'finden meine noten stimme wo suchen anleitung wie geht das',
 txt:`<ol><li>Das <b>Konzert</b> antippen (auf dem Handy zuerst in der Liste).</li><li>Unter <b>Noten</b> auf deine <b>Stimme</b> tippen, z. B. «2. Cornet». Die Seite merkt sich die Wahl auf diesem Gerät.</li><li><b>Ganzes Konzert</b> öffnet alle Stücke in Programmreihenfolge als eine PDF. Unter <b>Einzelne Stücke</b> kannst du jedes Stück auch einzeln öffnen.</li></ol><p>Die PDF öffnet sich in OneDrive. Dort kannst du sie ansehen, drucken oder herunterladen.</p>`},
{id:'m.stimme',t:'Meine Stimme fehlt oder ich weiss nicht, welche ich wählen soll',k:'stimme fehlt nicht da welche stimme wählen instrument falsch keine liste register',
 txt:`<p>Die Stimmen sind nach Register geordnet. Wähle die Stimme, die du im Konzert spielst. Wenn du unsicher bist, frag deinen Registerführer. Spielst du in einem Konzert eine andere Stimme, tipp einfach auf die andere.</p><p>Fehlt deine Stimme in der Liste, gibt es sie für dieses Konzert (noch) nicht. Melde dich bitte beim <b>Notenverwalter</b>.</p>`},
{id:'m.mappe',t:'«Ganzes Konzert» oder einzelne Stücke?',k:'ganzes konzert mappe einzeln einzelne stücke unterschied alle stücke eine pdf',
 txt:`<p><b>Ganzes Konzert</b> ist eine PDF mit all deinen Stücken in Programmreihenfolge, ideal zum einmaligen Ausdrucken für die Mappe. Steht dort z. B. «2 von 3 Stücken», nennt die Zeile darunter, welches Stück nicht dabei ist und warum.</p><p>Die <b>einzelnen Stücke</b> darunter brauchst du, wenn nur ein Stück neu dazugekommen ist oder du eines ersetzen willst. Die Nummer vorne ist die Nummer im Programm.</p>`},
{id:'m.drucken',t:'Wie drucke ich meine Noten?',k:'drucken ausdrucken drucker print papier',
 txt:`<p>Die PDF öffnen. Sie erscheint in <b>OneDrive</b>. Dort oben auf <b>Drucken</b> tippen (am Computer evtl. unter «…»). Falls kein Drucken-Knopf da ist: <b>Herunterladen</b> und die Datei mit dem eigenen PDF-Programm drucken.</p><ul><li><b>iPhone/iPad</b>: Teilen-Symbol › <b>Drucken</b>.</li><li><b>Android</b>: Menü ⋮ › <b>Drucken</b> oder Teilen › Drucken.</li></ul><p>Tipp: Im Druckfenster «An Seite anpassen» wählen, dann füllen die Noten das Papier gut aus und nichts wird abgeschnitten.</p>`},
{id:'m.a5',t:'Manche Noten sind klein oder auf A5',k:'a5 klein karte marschbuch format halbe seite grösse zu klein vergrössern',
 txt:`<p>Die Noten sind so gross wie das Original. Märsche und andere Karten-Noten sind darum oft auf <b>A5</b>. Druckst du A5-Seiten auf A4-Papier, im Druckfenster «An Seite anpassen» wählen, dann werden sie grösser. Für das Marschbuch lieber «Tatsächliche Grösse» und danach zuschneiden.</p>`},
{id:'m.speichern',vid:'tablet',t:'Wie öffne ich meine Noten ohne Internet?',k:'speichern herunterladen download tablet ipad handy offline ohne internet kein wlan probelokal gerät app dateien',
 txt:`<ol><li>Konzert und <b>Stimme</b> wählen.</li><li><b>Auf diesem Gerät speichern</b> antippen, solange du Internet hast. Zeigt die Seite zwei Schritte an, lädst du die PDF in OneDrive herunter und wählst sie danach hier mit <b>Datei wählen</b> aus.</li><li>Ohne Internet dieselbe Seite öffnen und auf <b>Noten öffnen</b> tippen.</li></ol><p><b>iPad und iPhone:</b> Füge die Seite zuerst zum Home-Bildschirm hinzu (Teilen-Symbol › «Zum Home-Bildschirm»), öffne sie von dort und speichere erst dann. Safari löscht Gespeichertes sonst, wenn du die Seite etwa eine Woche nicht öffnest.</p><p>Gespeichert wird nur auf diesem Gerät und in diesem Browser. Mit <b>Vom Gerät löschen</b> gibst du den Platz wieder frei.</p>`},
{id:'m.blaettern',vid:'tablet',t:'Wie blättere ich in den gespeicherten Noten?',k:'zoom zoomen vergrössern grösser klein blättern umblättern seite weiter zurück pedal fusspedal bluetooth vollbild zwei seiten querformat notenständer bildschirm',
 txt:`<p>Mit den <b>Pfeilen</b> links und rechts auf den Noten. Du musst den Pfeil nicht genau treffen, das ganze Drittel am Rand blättert. Wischen, die Pfeiltasten und Blätterpedale, die Pfeil- oder Bild-Tasten senden, gehen auch. Nach der letzten Seite kommt das nächste Stück im Programm.</p><ul><li><b>Vollbild</b> oben rechts blendet die Leiste aus, <b>Vollbild beenden</b> an derselben Stelle holt sie zurück. <b>✕</b> oben links schliesst die Noten ganz.</li><li><b>2 Seiten</b> zeigt zwei A4-Seiten nebeneinander, <b>1 Seite</b> eine einzelne. Die Noten sind immer ganz zu sehen. Die Seite merkt sich deine Wahl für Hoch- und Querformat getrennt.</li><li><b>Vergrössern:</b> mit zwei Fingern aufziehen, doppelt in die Mitte tippen oder oben auf <b>+</b>. Mit einem Finger verschiebst du die Noten. Doppelt tippen zeigt wieder die ganze Seite, Blättern auch.</li><li>Der Bildschirm bleibt an, solange die Noten offen sind (auf Geräten, die das können).</li></ul>`},
{id:'m.notenapp',t:'Kann ich die Noten in forScore oder MobileSheets verwenden?',k:'forscore mobilesheets noten app übernehmen importieren teilen',
 txt:`<p>Ja. PDF in OneDrive öffnen, <b>Herunterladen</b> antippen und die Datei in die Noten-App übernehmen (Teilen › App wählen). Dort wird sie nicht automatisch aktualisiert: vor dem Konzert hier kurz nachsehen, ob es eine neue Fassung gibt.</p>`},
{id:'m.ganzepdf',t:'Was heisst «Ganze PDF, alle Stimmen»?',k:'ganze pdf alle stimmen keine einzelstimmen partitur alles meine seite suchen seiten',
 txt:`<p>Bei manchen Stücken sind die Stimmen noch nicht einzeln aufbereitet. Dann bekommst du die <b>ganze PDF mit allen Stimmen</b>. Such darin deine Seiten und druck nur diese: im Druckfenster bei «Seiten» z. B. «5-6» eingeben.</p><p>Diese Stücke sind nicht in der PDF «Ganzes Konzert» enthalten.</p>`},
{id:'m.audio',t:'Wie höre ich die Demoaufnahmen an?',k:'audio aufnahme anhören hören demo musik mp3 abspielen üben anhalten pause spulen airplay lautsprecher',
 txt:`<p>Im <b>Programm</b> beim Stück auf <b>▶</b> tippen. Gibt es zu einem Stück keine Aufnahme, fehlt das Zeichen. Aufnahmen, die zu keinem Stück gehören, stehen darunter unter «Weitere Aufnahmen». Die Zeit daneben ist die Dauer.</p><p>Die Aufnahme spielt direkt auf dieser Seite. In der Leiste beim Stück kannst du anhalten, zu einer anderen Stelle springen und auf iPhone und iPad über <b>AirPlay</b> auf einem Lautsprecher abspielen. <b>Schliessen</b> beendet die Aufnahme. Klappt das Abspielen hier nicht, öffnet sich die Aufnahme in OneDrive und spielt dort ab.</p><p>Zum Üben ohne Internet: unter der Leiste auf <b>OneDrive ↗</b> tippen und dort herunterladen.</p>`},
{id:'m.programm',t:'Was zeigt das Programm?',k:'programm reihenfolge stücke dauer länge gesamt minuten komponist arrangeur',
 txt:`<p>Das <b>Programm</b> listet die Stücke in der Reihenfolge des Konzerts, mit Komponist, Arrangeur und Dauer. Darunter steht die <b>Gesamtdauer</b>. Die Nummern stimmen mit den Nummern bei den Noten überein.</p>`},
{id:'m.vergangen',t:'Wo finde ich frühere Konzerte?',k:'vergangen früher alt vorbei letztes konzert archiv',
 txt:`<p>Konzerte, die schon vorbei sind, stehen in der Liste unter <b>Vergangen</b> und sind mit «vorbei» markiert. Ihre Noten und Aufnahmen bleiben abrufbar, solange der Notenverwalter das Konzert nicht löscht.</p>`},
{id:'m.mappen',t:'Was sind «Mappen» in der Liste?',k:'mappen mappe marschbuch unterhaltungsmappe ohne datum',
 txt:`<p>Unter <b>Mappen</b> stehen Noten, die nicht zu einem bestimmten Konzert gehören, zum Beispiel das Marschbuch oder die Unterhaltungsmappe. Sie haben kein Datum. Stimme wählen, öffnen, drucken und speichern geht genau wie bei einem Konzert, statt «Ganzes Konzert» heisst es dort <b>Ganze Mappe</b>.</p>`},
{id:'m.aktuell',t:'Sind die Noten aktuell?',k:'aktuell neu neueste fassung geändert stand datum alt veraltet aktualisiert',
 txt:`<p>Ja, hier ist immer die neueste Fassung. Ändert der Notenverwalter ein Stück, ersetzt er die PDFs, die Links bleiben gleich. Unten in der Liste steht, wann die Seite zuletzt aktualisiert wurde.</p><p>Hast du Noten auf dem Gerät gespeichert, holt die Seite mit Internet eine neue Fassung selbst oder sagt dir, dass es eine gibt. Hast du sie ausgedruckt, vor dem Konzert kurz nachsehen, ob sich etwas geändert hat.</p>`},
{id:'m.merken',t:'Wie komme ich schnell wieder hierher?',k:'lesezeichen merken stimme merken gespeichert andere stimme wechseln favorit link home bildschirm startbildschirm app symbol speichern adresse',
 txt:`<p>Die Seite merkt sich deine <b>Stimme</b> auf diesem Gerät. Beim nächsten Besuch ist sie schon gewählt. Die Adresse enthält zudem Konzert und Stimme: als <b>Lesezeichen</b> gespeichert, landest du direkt bei deinen Noten.</p><p>Auf dem Handy: im Browser-Menü (iPhone: Teilen-Symbol) <b>«Zum Home-Bildschirm»</b> wählen. Dann hast du ein eigenes Symbol wie eine App.</p>`},
{id:'m.oeffnen',t:'Die PDF öffnet sich nicht oder OneDrive will eine Anmeldung',k:'öffnet nicht geht nicht anmeldung anmelden login onedrive passwort konto fehler link kaputt',
 txt:`<p>Eine Anmeldung ist <b>nicht nötig</b>. Fragt OneDrive trotzdem danach, das Fenster schliessen und es nochmals versuchen, oder den Link in einem anderen Browser öffnen.</p><p>Klappt es weiterhin nicht, melde dem <b>Notenverwalter</b> welches Konzert, welche Stimme und welches Stück.</p>`},
{id:'m.laden',t:'«Die Liste konnte nicht geladen werden»',k:'lädt nicht laden fehler liste leer keine noten freigegeben internet verbindung nochmals',
 txt:`<p>Die Seite braucht Internet, ausser du hast deine Noten vorher auf diesem Gerät gespeichert. Prüf die Verbindung und tipp auf <b>Nochmals versuchen</b>.</p><p>«Es sind noch keine Noten freigegeben» heisst: für die nächsten Konzerte sind noch keine Noten bereit. Schau später wieder vorbei.</p>`},
{id:'m.fehler',t:'In meinen Noten fehlt etwas oder ist falsch',k:'fehler falsch fehlt seite falsche stimme unvollständig melden problem schief unleserlich',
 txt:`<ol><li>Schau oben bei <b>Deine Stimme wählen</b>, ob die richtige Stimme markiert ist.</li><li>Hast du die Noten gespeichert oder ausgedruckt, öffne die PDF hier nochmals mit Internet. Vielleicht gibt es schon eine neue Fassung.</li><li>Stimmt es immer noch nicht, melde es dem <b>Notenverwalter</b>, mit Konzert, Stück und Stimme.</li></ol><p>Die Stimmen werden aus den Scans automatisch aufgeteilt. Dabei kann einmal eine Seite fehlen oder bei der falschen Stimme landen. Sobald es korrigiert ist, siehst du hier unter demselben Link die neue Fassung.</p>`},
{id:'m.ordner',t:'Was ist «Alle Ordner in OneDrive»?',k:'alle ordner onedrive ordner durchsuchen dateien direkt',
 txt:`<p>Unten in der Liste öffnet <b>Alle Ordner in OneDrive</b> die Ordner der Konzerte direkt in OneDrive. Dort findest du dieselben Noten und Aufnahmen als Dateien. Für die meisten ist diese Seite einfacher.</p>`},
{id:'m.geraete',t:'Funktioniert das auf Handy und Tablet?',k:'handy tablet ipad iphone android computer zurück liste',
 txt:`<p>Ja. Auf dem Handy siehst du zuerst die Liste der Konzerte, nach dem Antippen das Konzert. Mit <b>← Zur Liste</b> geht es zurück zur Liste.</p>`}
];
(()=>{const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const by=id=>MHELP.find(e=>e.id===id),narrow=()=>matchMedia('(max-width:600px)').matches,msgs=[];let open=false,key=null,pushed=false;
 const sel=()=>{const h=new URLSearchParams(location.hash.slice(1));return{k:h.get('k')||'',s:h.get('s')||''}};
 const chip=e=>e?`<button class="chip" data-mh="${E(e.id)}">${E(e.t)}</button>`:'';
 // passende Fragen zur Auswahl in der Adresse
 function ctx(){const{k,s}=sel();
  if(!k)return{h:[['Wie finde ich meine Noten?','m.finden']],ids:['m.was','m.vergangen','m.merken','m.geraete']};
  if(!s)return{h:[['Welche Stimme wähle ich?','m.stimme']],ids:['m.finden','m.programm','m.audio','m.ganzepdf']};
  return{h:[['Wie drucke ich meine Noten?','m.drucken']],ids:['m.speichern','m.mappe','m.blaettern','m.a5','m.ganzepdf','m.aktuell','m.fehler']}}
 const ctxMsg=()=>{const c=ctx();return`${c.h.map(([t,id])=>`<button class="hhint" data-mh="${id}">${E(t)}</button>`).join('')}<div class="hchips">${c.ids.map(id=>chip(by(id))).join('')}</div>`};
 const answer=(e,also)=>`<b class="ht">${E(e.t)}</b>${e.vid?`<button class="b sm hvb" data-mv="${e.vid}">${hVidL(e.vid)}</button>`:''}${e.txt}${also&&also.length?`<div class="hmore"><small class="mu">Oder meintest du:</small><div class="hchips">${also.map(chip).join('')}</div></div>`:''}`;
 function fab(){let f=document.getElementById('hfab');if(!f){f=document.createElement('button');f.id='hfab';f.type='button';f.title='Hilfe';f.setAttribute('aria-label','Hilfe öffnen');f.textContent='?';f.onclick=show;document.body.appendChild(f)}return f}
 function panel(){let p=document.getElementById('hlp');if(p)return p;p=document.createElement('div');p.id='hlp';p.hidden=true;p.setAttribute('role','dialog');p.setAttribute('aria-label','Hilfe');
  p.innerHTML=`<div class="hhd"><b>Hilfe</b><span class="f1"></span><button class="b sm" data-mall>Alle Themen</button><button class="mini hx" data-mx aria-label="Hilfe schliessen" title="Schliessen">✕</button></div><div class="hlog" id="hlog" aria-live="polite"></div><form class="hin"><input id="hq" placeholder="Frage stellen, z. B. «Wie drucke ich?»" enterkeyhint="send" autocomplete="off" aria-label="Frage an die Hilfe"><button class="b p" aria-label="Frage senden">➤</button></form>`;
  document.body.appendChild(p);
  p.querySelector('form').onsubmit=e=>{e.preventDefault();const i=p.querySelector('#hq'),t=i.value.trim();if(!t)return;i.value='';ask(t)};
  p.onclick=e=>{const t=e.target;const h=t.closest('[data-mh]');if(h){const x=by(h.dataset.mh);if(x){msgs.push({me:1,h:E(x.t)},{h:answer(x)});draw()}return}
   const vb=t.closest('[data-mv]');if(vb)return hVideo(vb.dataset.mv);
   if(t.closest('[data-mx]'))return hide();
   if(t.closest('[data-mall]')){msgs.push({me:1,h:'Alle Themen'},{h:`<b class="ht">Alle Themen</b><div class="hchips">${MHELP.map(chip).join('')}</div>`});draw()}};
  return p}
 function draw(){const l=document.getElementById('hlog');if(!l)return;if(msgs.length>40)msgs.splice(0,msgs.length-40);l.innerHTML=msgs.map(x=>`<div class="hm ${x.me?'me':'bot'}">${x.h}</div>`).join('');
  const ms=l.querySelectorAll('.hm.me'),a=ms[ms.length-1],last=l.lastElementChild;l.scrollTop=a&&a.nextElementSibling===last?a.offsetTop-8:last?last.offsetTop-8:0}
 function ask(t){msgs.push({me:1,h:E(t)});const r=typeof hFind==='function'?hFind(MHELP,t):[];
  if(r.length)msgs.push({h:answer(r[0].e,r.slice(1,3).filter(x=>x.s>=r[0].s*.5).map(x=>x.e))});
  else msgs.push({h:`<p>Dazu habe ich leider nichts gefunden. Versuch es mit anderen Worten, zum Beispiel «drucken» oder «Stimme fehlt», oder wähle ein Thema:</p><div class="hchips">${MHELP.slice(0,6).map(chip).join('')}<button class="chip" data-mall>Alle Themen …</button></div>`});draw()}
 function show(){const p=panel();if(!msgs.length)msgs.push({h:'<p>Hallo! Hier bekommst du deine Noten fürs Konzert. Stell eine Frage oder wähle ein Thema.</p>'});
  const k=location.hash;if(k!==key){key=k;msgs.push({h:ctxMsg()})}
  open=true;p.hidden=false;fab().hidden=true;draw();
  // Zurück-Taste des Handys schliesst die Hilfe statt die Seite zu verlassen
  if(narrow()&&!pushed){history.pushState({mh:1},'',location.href);pushed=true}
  if(!matchMedia('(pointer:coarse)').matches)p.querySelector('#hq').focus()}
 function hide(fromPop){if(!open)return;open=false;panel().hidden=true;fab().hidden=false;if(pushed){pushed=false;if(!fromPop)history.back()}}
 addEventListener('popstate',()=>{if(open&&pushed){pushed=false;hide(true)}});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&open){e.preventDefault();hide()}});
 addEventListener('hashchange',()=>{if(open&&location.hash!==key){key=location.hash;msgs.push({h:ctxMsg()});draw()}});
 fab()})();
