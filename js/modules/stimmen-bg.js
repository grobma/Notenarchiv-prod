// Modul Stimmen im Hintergrund: Die zeitaufwändige Texterkennung läuft schon vorab, still im Hintergrund, für Stücke,
// die neu angelegt, einsortiert oder in ein Konzert gelegt werden, und beim Start für Stücke in kommenden Konzerten.
// «Alle vorbereiten» (bgAll) nimmt sich danach alle übrigen Stücke ohne erkannte Stimmen vor (BG.all), bis man anhält oder die App schliesst.
// Ergebnis: _app/entwurf-<ID des Stückordners>.json (gleiches Format wie _stimmen.json, aber noch nicht gespeichert).
// «Stimmen erkennen» (stStart) öffnet dann die Vorauswahl sofort; erst «Speichern» schreibt _stimmen.json und die
// Einzel-PDFs und löscht den Entwurf (bgDrop). Ein eigener Texterkennungs-Worker, eine Seite nach der anderen, damit
// die App flüssig bleibt; läuft eine Erkennung im Vordergrund, wartet der Hintergrund. Nicht auf dem Handy.
// Name des Entwurfs: die OneDrive-ID des Stückordners bleibt auch beim Umbenennen und Verschieben gleich
const bgFile=x=>`entwurf-${String(x.dir.id).replace(/[^\w-]/g,'_')}.json`;
// q: wartende Stück-IDs; cur: {id, done, total, p}; has: Stück-ID → Entwurf vorhanden und aktuell; fg: Vordergrund-Erkennung läuft
// all: Stücke aus «Alle vorbereiten», kommen nach q dran; sum: {n, ok} davon; nm: Namen der Entwürfe im App-Ordner; tr: Versuche ohne Verbindung
const BG={q:[],all:[],sum:null,nm:null,tr:new Map(),cur:null,run:false,has:new Map(),vn:new Map(),w:null,on:null,fg:false,scan:false,look:new Set()};
const bgOk=()=>!matchMedia('(max-width:900px)').matches&&!(navigator.deviceMemory&&navigator.deviceMemory<4);
const bgSleep=t=>new Promise(o=>setTimeout(o,t));
// Text für die Anzeige unten (chip in data.js)
const bgTxt=()=>BG.cur?`Stimmen werden vorbereitet: ${m(byId(BG.cur.id)||{id:BG.cur.id}).title||''} (Seite ${BG.cur.done} von ${BG.cur.total||'…'})${BG.q.length+BG.all.length?`, ${BG.q.length+BG.all.length} weitere`:''}`:'';
const bgChip=()=>{if(typeof chip==='function')chip();const e=$('#bgn');if(e&&BG.cur&&e.dataset.id===BG.cur.id)e.textContent=`Wird im Hintergrund gelesen: Seite ${BG.cur.done} von ${BG.cur.total||'…'}`;const l=$('#bgl');if(l)l.innerHTML=bgLine(l.dataset.h)};
// Entwurf lesen; null, wenn keiner da ist oder er nicht mehr zu den PDFs passt
async function bgDraft(x){if(!x||!x.dir)return null;let j=null;try{j=(await appRead(S.root,bgFile(x))).j}catch{}if(!j){BG.has.set(x.id,false);return null}
 const fs=j.files||[],ok=fs.length===x.pdfs.length&&x.pdfs.every(f=>{const fi=fs.find(q=>q.n===f.n);return fi&&(!fi.mod||!f.h.mod||f.h.mod<=fi.mod+60000)});
 BG.has.set(x.id,ok);if(ok)BG.vn.set(x.id,(j.voices||[]).length);return ok?j:null}
async function bgDrop(x){BG.has.set(x.id,false);if(BG.nm)BG.nm.delete(bgFile(x));try{await appDel(S.root,bgFile(x))}catch{}}
// Stücke vormerken (ohne erkannte Stimmen, mit PDFs)
function bgAdd(xs){if(!bgOk())return;for(const x of[].concat(xs).filter(Boolean)){if(!x.pdfs||!x.pdfs.length||stOf(x)||BG.has.get(x.id)||BG.q.includes(x.id)||(BG.cur&&BG.cur.id===x.id))continue;BG.all=BG.all.filter(i=>i!==x.id);BG.q.push(x.id)}
 bgChip();bgRun()}
// beim ersten Laden: Stücke in Konzerten von heute an (oder ohne Datum)
function bgScan(){if(BG.scan||!S.C||!bgOk())return;BG.scan=true;const today=new Date().toLocaleDateString('sv-SE');
 for(const c of S.C)if(!c.date||c.date>=today)bgAdd(c.items.map(i=>byId(srcOf(c,i))))}
async function bgRun(){if(BG.run)return;BG.run=true;let k=0;
 try{while(BG.q.length||BG.all.length){const al=!BG.q.length,L=al?BG.all:BG.q,id=L.shift(),x=byId(id);if(!x||!x.dir||stOf(x)||!x.pdfs.length)continue;
   if(await bgDraft(x)){if(al&&BG.sum)BG.sum.ok++;continue}
   BG.cur={id,done:0,total:0};bgChip();
   try{BG.cur.p=bgOne(x);await BG.cur.p;if(al&&BG.sum&&BG.has.get(id))BG.sum.ok++}
   catch(e){console.warn('Stimmen im Hintergrund:',id,e);const n=(BG.tr.get(id)||0)+1;
    // keine Verbindung: warten und dasselbe Stück nochmals, statt die ganze Liste durchfallen zu lassen
    if(vorbei(e)&&n<=5){BG.tr.set(id,n);BG.cur=null;bgChip();if(!al||BG.sum)(al?BG.all:BG.q).unshift(id);await svWait(30000)}}
   BG.cur=null;bgChip();
   // die Texterkennung ab und zu neu starten, damit der Speicher bei vielen Stücken nicht vollläuft
   if(++k%20===0&&BG.w){const w=BG.w;BG.w=null;try{await(await w).terminate()}catch{}}}
  if(BG.sum){const{n,ok}=BG.sum;BG.sum=null;toast(ok?`${pl(ok,'Stück ist','Stücke sind')} vorbereitet. Jetzt prüfen und speichern.${n>ok?` ${n-ok} ${n-ok===1?'ging':'gingen'} nicht.`:''}`:'Die Stimmen konnten nicht vorbereitet werden.',!ok)}}
 finally{BG.run=false;BG.cur=null;bgChip();const w=BG.w;BG.w=null;if(w)try{await(await w).terminate()}catch{}}}
async function bgOne(x){
 while(BG.fg)await bgSleep(1500);
 await needLib('pdf');await needLib('ocr');const docs=[];
 try{
  for(const f of x.pdfs){const bytes=new Uint8Array(await(await f.h.getFile()).arrayBuffer());
   docs.push({n:f.n,mod:f.h.mod||0,pdf:await pdfjsLib.getDocument({data:bytes}).promise,layout:'auto',score:/partitur|score|direktion|conductor/i.test(f.n)})}
  const pages=[];docs.forEach((doc,d)=>{for(let i=1;i<=doc.pdf.numPages;i++)pages.push({d,i,pdf:doc.pdf,sc:doc.score,cutMode:'auto',regions:[],cuts:[],warn:[]})});
  BG.cur.total=pages.length;bgChip();if(!BG.w)BG.w=mkOcr();let err=0;
  for(const P of[...pages]){while(BG.fg)await bgSleep(1500);
   try{if(await ntAnalyze(P,BG.w,pages)){BG.cur.total++;bgChip()}}catch(e){err++;const pg=await P.pdf.getPage(P.i),vp=pg.getViewport({scale:1});Object.assign(P,{lines:[],H:0,wh:[],base:0,fix:0,rot:0,probe:null,err:true,w:vp.width,h:vp.height,paper:paper(vp.width,vp.height)})}
   P.th=P.mid=null;BG.cur.done++;bgChip();if(BG.on)BG.on(BG.cur.done,BG.cur.total)}
  if(err===pages.length)return;
  // Zuteilung berechnen: läuft ohne Unterbruch (synchron), deshalb darf die Sitzung NT kurz getauscht werden
  const keep=NT;let j;try{NT=ntNew();NT.docs=docs;NT.pages=pages;docs.forEach((_,d)=>resolveDoc(d));rebuild();j=ntSerialize()}finally{NT=keep}
  const y=byId(x.id)||x;if(stOf(y))return;   // inzwischen im Vordergrund erkannt und gespeichert
  await appPut(S.root,bgFile(y),JSON.stringify(j));BG.has.set(x.id,true);BG.vn.set(x.id,j.voices.length);
  if(S.view!=='pieces'||S.sel===x.id)bgShow()}
 finally{for(const d of docs)try{d.pdf.destroy()}catch{}}}
// vor «Stimmen erkennen»: läuft das Stück gerade im Hintergrund, darauf warten (mit Fortschritt); wartet es noch, aus der
// Warteschlange nehmen (die Erkennung im Vordergrund ist schneller)
async function bgWait(x){BG.q=BG.q.filter(i=>i!==x.id);BG.all=BG.all.filter(i=>i!==x.id);if(!BG.cur||BG.cur.id!==x.id||!BG.cur.p)return;const p=BG.cur.p;
 await work('Stimmen werden vorbereitet …',async()=>{prog(`Seite ${BG.cur?BG.cur.done:0} von ${BG.cur?BG.cur.total:'…'} gelesen …`,0);BG.on=(d,t)=>prog(`Seite ${d} von ${t} gelesen …`,d/t);try{await p}catch{}finally{BG.on=null}})}
// Entwurf auf der Stückseite einmal wirklich lesen: passt er noch zu den PDFs, und wie viele Stimmen sind darin?
function bgLook(x){if(BG.look.has(x.id)||BG.has.has(x.id)&&(!BG.has.get(x.id)||BG.vn.has(x.id)))return;BG.look.add(x.id);const w=!!bgHas(x);bgDraft(x).then(j=>{if((j||w)&&S.sel===x.id)bgShow()}).finally(()=>BG.look.delete(x.id))}
// Anzeige nachführen, wo der Stand der Vorbereitung steht; nicht, während jemand etwas eingibt
function bgShow(){if(document.querySelector('dialog[open]')||S.fopen||document.activeElement&&document.activeElement.matches('input:not(#cs),textarea,select'))return;if(S.view==='pieces'?S.sel?!S.edit:S.nst:['concerts','druck'].includes(S.view))render()}
// Knopf: was schon gelesen ist, muss man nur noch überprüfen (auch in Konzert und Druck)
const bgL=x=>{bgNames();return bgReady(x)?'Stimmen überprüfen':'Stimmen erkennen'};
// Kasten auf der Stückseite für ein vorbereitetes Stück
function bgCta(x){bgLook(x);const n=BG.vn.get(x.id);return`<div class="stcta"><div><b><span class="bgok">✓</span> Stimmen im Hintergrund erkannt</b><p class="mu">Die App hat die PDFs schon gelesen${n?` und ${pl(n,'Stimme','Stimmen')} gefunden`:''}. Bitte überprüfe die Zuteilung und speichere sie. Erst dann stehen die Stimmen zum Drucken und für die Mitglieder bereit.</p></div><button class="b p" data-a="stNew">Stimmen überprüfen</button></div>`}
// Hinweis im Reiter «Noten» eines Stücks ohne erkannte Stimmen
function bgNote(x){bgLook(x);if(!bgOk())return'';
 if(BG.cur&&BG.cur.id===x.id)return`<p class="mu" id="bgn" data-id="${esc(x.id)}">Wird im Hintergrund gelesen: Seite ${BG.cur.done} von ${BG.cur.total||'…'}</p>`;
 if(BG.q.includes(x.id)||BG.all.includes(x.id))return'<p class="mu">Wartet auf die Erkennung im Hintergrund.</p>';
 return''}

/* ---------- Alle vorbereiten ---------- */
// Entwurf schon da? Geprüft (BG.has) oder wenigstens dem Namen nach im App-Ordner (BG.nm)
const bgHas=x=>BG.has.get(x.id)||!BG.has.has(x.id)&&!!(BG.nm&&x.dir&&BG.nm.has(bgFile(x)));
async function bgNames(){const r=S.root;if(BG.nmR===r||S.stale||!r)return;BG.nmR=r;BG.nm=null;let l=[];try{l=(await rest(await r.getDirectoryHandle(APD))).map(e=>e[0])}catch{}
 if(S.root!==r)return;BG.nm=new Set(l.filter(n=>/^entwurf-/.test(n)));bgChip();bgShow()}
// Filter «Stimmen vorbereitet»: Entwurf da, noch nicht geprüft und gespeichert
const bgReady=x=>!stOf(x)&&x.pdfs.length>0&&!!bgHas(x);
function bgLeer(){bgNames();return BG.nm?'Zurzeit ist kein Stück vorbereitet.':'Vorbereitete Stücke werden gesucht …'}
// Zeile auf der Übersicht (h: mit «Anzeigen») und über der Liste «Stimmen nicht erkannt»
function bgLine(h){bgNames();const only=S.nst==='rd'&&!h;const l=S.data.filter(x=>x.pdfs.length&&!stOf(x)),rd=l.filter(bgHas).length,b=(a,v,t)=>`<button class="b sm" data-a="${a}" data-v="${v}">${t}</button>`,
 st=BG.sum?`Wird vorbereitet, noch ${pl(BG.all.length+(BG.cur?1:0),'Stück','Stücke')}. Lass die App offen und sichtbar.`:rd?`${rd===l.length?'Alle':rd} davon vorbereitet, öffnen sich sofort zum Prüfen.`:'';
 if(only)return`<span>Diese Stücke sind gelesen, aber noch nicht geprüft und gespeichert.<small>Stück öffnen und «Stimmen überprüfen» wählen.</small></span><span class="row">${b('nstf','no','Alle nicht erkannten')}</span>`;
 return`<span>${pl(l.length,'Stück','Stücke')} ohne erkannte Stimmen${st?`<small>${st}</small>`:''}</span><span class="row">${BG.sum?b('bgStop','','Anhalten'):bgOk()&&rd<l.length?b('bgAll','','Alle vorbereiten'):''}${rd?b(h?'flt':'nstf','rd','Vorbereitete anzeigen'):''}${h?b('flt','nst','Alle anzeigen'):''}</span>`}
Object.assign(A,{
 bgAll(){if(!bgOk())return toast('Das geht nur am Computer, die Texterkennung braucht viel Leistung.',1);
  const l=(S.view==='pieces'?sorted(list()):S.data).filter(x=>x.pdfs.length&&!stOf(x)&&!bgHas(x)&&!BG.q.includes(x.id)&&!(BG.cur&&BG.cur.id===x.id)).map(x=>x.id);
  if(!l.length)return toast('Alle Stücke sind schon vorbereitet oder an der Reihe.');BG.all=l;BG.sum={n:l.length,ok:0};BG.tr.clear();bgChip();bgRun()},
 // das laufende Stück liest die App noch fertig
 bgStop(){BG.all=[];BG.sum=null;bgChip();toast('Angehalten. Was schon vorbereitet ist, bleibt.')},
});
SAFE.add('bgStop');
