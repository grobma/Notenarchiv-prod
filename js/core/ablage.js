// App-Ordner im Archiv: Alles, was die App für sich selbst ablegt, liegt in EINEM Ordner «_app», ohne Unterordner:
//   index.json                 Zwischenspeicher für den schnellen Start (data.js)
//   protokoll-JJJJ-MM.json     Protokoll (protokoll.js)
//   anwesend.json              wer das Archiv gerade offen hat, eine Datei für alle (anwesend.js)
//   entwurf-<Ordner-ID>.json   vorbereitete Stimmen-Erkennung, bis sie gespeichert wird (stimmen-bg.js)
//   sicherung-JJJJ-MM-TT.json  Kopien der Angaben, sicherung-vorher.json = vor dem letzten Zurückholen (sicherung.js)
// Neue Funktionen legen KEINE eigenen Ordner oder Dateien im Archiv an, sondern speichern in _notenarchiv.json (gemeinsame Daten) oder hier.
// _notenarchiv.json bleibt ausserhalb: Eine noch offene ältere App-Version würde sonst mit leeren Angaben weiterarbeiten.
const APD='_app';
const appPath=(r,n)=>`${r.base()}:/${APD}/${encodeURIComponent(n)}`;
// Ordner holen, falls nötig anlegen; gemerkt am Archivordner (r.app), damit gleichzeitige Aufrufe ihn nicht doppelt anlegen
function appDir(r=S.root){if(!r.app){const p=r.app=(async()=>{try{return await r.getDirectoryHandle(APD,{create:true})}catch(e){if(e.status!==409)throw e;return r.getDirectoryHandle(APD)}})();p.catch(()=>{if(r.app===p)r.app=null})}return r.app}
// JSON-Datei mit Versionskennung lesen; p = Pfad oder Element-Adresse. tag null = Datei fehlt
const jTag=async p=>{try{return await gf(p+'?$select=id,eTag')}catch(e){if(e.status===404)return null;throw e}};
async function jRead(r,p){const it=await jTag(p);if(!it)return{tag:null,j:null};return{tag:it.eTag,j:JSON.parse(await(await gf(`/drives/${r.drive}/items/${it.id}/content`,{},1)).text())}}
const appRead=(r,n)=>jRead(r,appPath(r,n));
// Datei ändern: f bekommt den aktuellen Inhalt (null = fehlt) und liefert den neuen. Schreibt gleichzeitig jemand anderes (412/409/423), neu lesen und nochmals
async function appEdit(r,n,f){const d=await appDir(r);
 for(let t=0;;t++){const o=await appRead(r,n),j=f(o.j);
  try{const k=await gf(`${d.base()}:/${encodeURIComponent(n)}:/content${o.tag?'':'?@microsoft.graph.conflictBehavior=fail'}`,{method:'PUT',headers:{'Content-Type':'application/octet-stream',...(o.tag?{'If-Match':o.tag}:{})},body:JSON.stringify(j)});return{j,tag:k.eTag,mod:Date.parse(k.lastModifiedDateTime)}}
  catch(e){if(e.status===404)r.app=null;if(![409,412,423].includes(e.status)||t>=5)throw e;await new Promise(k=>setTimeout(k,200+Math.random()*600))}}}
// Datei ohne Rücksicht auf andere überschreiben
async function appPut(r,n,s){try{return await up(r.drive,(await appDir(r)).id,n,new Blob([s]))}catch(e){if(e.status===404)r.app=null;throw e}}
const appDel=async(r,n)=>{try{await gf(appPath(r,n),{method:'DELETE'})}catch(e){if(e.status!==404)throw e}};

/* ---------- Umzug aus früheren Versionen ---------- */
// Bis 2.34.0 lagen diese Dateien verstreut: _protokoll/, _anwesend/ und _index.json im Archiv, _stimmen_entwurf.json in den Stückordnern.
// scan() meldet, was davon noch da ist (alt); läuft nach jedem Einlesen, weil eine noch offene ältere Version sie wieder anlegen kann.
const ALTS=/^(_protokoll|_anwesend|_index\.json)$/,ALTE='_stimmen_entwurf.json';
async function appTidy(r,alt,data){
 if(r.tidy&&!alt.top.length&&!alt.ent.length)return;
 const ab=await appDir(r),da=new Map(await rest(ab)),top=Object.fromEntries(alt.top),err=[];
 // jeder Schritt für sich: Schlägt einer fehl, bleibt die alte Datei liegen und kommt beim nächsten Mal dran. 404 = jemand anderes war schneller
 const step=async f=>{try{await f()}catch(e){if(e.status!==404&&e.name!=='NotFoundError'){err.push(e);console.warn('Aufräumen im Archiv:',e)}}};
 const pd=top._protokoll;
 if(pd&&pd.kind==='directory')await step(async()=>{
  for(const[n,h]of await rest(pd)){const mo=(n.match(/^(\d{4}-\d{2})\.json$/)||[])[1];if(mo&&h.kind==='file')await step(()=>prMove(r,h,mo,ab,da))}
  if(!(await rest(pd)).length)await pd.del();
  if(typeof PR!=='undefined'&&PR){PR=null;if(prVis())render()}});
 const ad=top._anwesend;
 if(ad&&ad.kind==='directory')await step(async()=>{if((await rest(ad)).every(([n,h])=>h.kind==='file'&&/^[a-z0-9]+\.json$/.test(n)))await ad.del()});
 const ix=top['_index.json'];if(ix&&ix.kind==='file')await step(()=>ix.del());
 for(const[x,h]of alt.ent)await step(async()=>{const n=bgFile(x);BG.has.delete(x.id);if(stOf(x)||da.has(n))return h.del();try{await h.move(ab,n)}catch(e){if(e.status!==409)throw e;await h.del()}});
 // Entwürfe ohne Stück (gelöscht) oder mit inzwischen gespeicherten Stimmen; einen Tag warten, falls jemand das Stück eben erst angelegt hat
 const need=new Set(data.filter(x=>!stOf(x)).map(bgFile));
 for(const[n,h]of da)if(/^entwurf-/.test(n)&&!need.has(n)&&h.mod&&Date.now()-h.mod>864e5)await step(()=>h.del());
 if(!err.length)r.tidy=true}
// Protokoll-Monat übernehmen: verschieben, oder an den schon vorhandenen Monat anhängen und erst danach löschen
async function prMove(r,h,mo,ab,da){const n=prFile(mo);
 if(!da.has(n))try{return await h.move(ab,n)}catch(e){if(e.status!==409)throw e}
 const p=`/drives/${h.drive}/items/${h.id}`,o=await jRead(r,p);if(!o.tag)return;await prWrite(r,mo,o.j.e||[]);
 await gf(p,{method:'DELETE',headers:{'If-Match':o.tag}})}
