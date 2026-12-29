// Kurze Videos zur Hilfe, gebraucht von der App (hilfe.js) und der Mitgliederseite (mitglieder-hilfe.js).
// Dateien: hilfe/<Schlüssel>.mp4 (ohne Ton, mit Untertiteln, erfundene Beispielnoten). HVID: Schlüssel → [Titel, Länge in Sekunden]
const HVID={konzert:['Konzert planen und freigeben',23],stimmen:['Einsortieren und Stimmen prüfen',30],teilen:['Seite teilen und Schnittlinie verschieben',19],angaben:['Angaben suchen und ergänzen',20],druck:['Stimmen drucken',18],tablet:['Noten auf dem Tablet speichern (für Mitglieder)',21]};
const hVidL=id=>`▶ ${HVID[id][0]} <small>${HVID[id][1]} Sek.</small>`;
// In einem eigenen Fenster über der Seite abspielen; eingebettet auf der Vereins-Homepage in einem neuen Tab, weil dort die Mitte des Fensters nicht sichtbar sein kann
function hVideo(id){if(!HVID[id])return;const u=`hilfe/${id}.mp4?v=${VER}`;if(document.documentElement.matches('.mgemb')||document.body.matches('.mgemb'))return void window.open(u,'_blank','noopener');
 const d=document.createElement('dialog');d.className='hvid';d.setAttribute('aria-label','Video: '+HVID[id][0]);
 d.innerHTML=`<div class="row sp mb10"><b>${HVID[id][0]}</b><button class="b" type="button">Schliessen</button></div><video src="${u}" controls autoplay muted playsinline></video><p class="mu" hidden>Das Video konnte nicht geladen werden. Es braucht eine Internetverbindung.</p>`;
 const v=d.querySelector('video');v.onerror=()=>{v.hidden=true;d.querySelector('p').hidden=false};d.querySelector('button').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};
 d.onclose=()=>{v.pause();d.remove()};document.body.appendChild(d);d.showModal()}
