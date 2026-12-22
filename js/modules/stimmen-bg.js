// Modul Stimmen im Hintergrund: Die zeitaufwändige Texterkennung läuft schon vorab, still im Hintergrund, für Stücke,
// die neu angelegt, einsortiert oder in ein Konzert gelegt werden, und beim Start für Stücke in kommenden Konzerten.
// Ergebnis: _app/entwurf-<ID des Stückordners>.json (gleiches Format wie _stimmen.json, aber noch nicht gespeichert).
// «Stimmen erkennen» (stStart) öffnet dann die Vorauswahl sofort; erst «Speichern» schreibt _stimmen.json und die
// Einzel-PDFs und löscht den Entwurf (bgDrop). Ein eigener Texterkennungs-Worker, eine Seite nach der anderen, damit
// die App flüssig bleibt; läuft eine Erkennung im Vordergrund, wartet der Hintergrund. Nicht auf dem Handy.
// Name des Entwurfs: die OneDrive-ID des Stückordners bleibt auch beim Umbenennen und Verschieben gleich
const bgFile=x=>`entwurf-${String(x.dir.id).replace(/[^\w-]/g,'_')}.json`;
// q: wartende Stück-IDs; cur: {id, done, total, p}; has: Stück-ID → Entwurf vorhanden und aktuell; fg: Vordergrund-Erkennung läuft
const BG={q:[],cur:null,run:false,has:new Map(),w:null,on:null,fg:false,scan:false};
const bgOk=()=>!matchMedia('(max-width:900px)').matches&&!(navigator.deviceMemory&&navigator.deviceMemory<4);
const bgSleep=t=>new Promise(o=>setTimeout(o,t));
// Text für die Anzeige unten (chip in data.js)
const bgTxt=()=>BG.cur?`Stimmen werden vorbereitet: ${m(byId(BG.cur.id)||{id:BG.cur.id}).title||''} (Seite ${BG.cur.done} von ${BG.cur.total||'…'})${BG.q.length?`, ${BG.q.length} weitere`:''}`:'';
const bgChip=()=>{if(typeof chip==='function')chip();const e=$('#bgn');if(e&&BG.cur&&e.dataset.id===BG.cur.id)e.textContent=`Wird im Hintergrund gelesen: Seite ${BG.cur.done} von ${BG.cur.total||'…'}`};
// Entwurf lesen; null, wenn keiner da ist oder er nicht mehr zu den PDFs passt
async function bgDraft(x){if(!x||!x.dir)return null;let j=null;try{j=(await appRead(S.root,bgFile(x))).j}catch{}if(!j){BG.has.set(x.id,false);return null}
 const fs=j.files||[],ok=fs.length===x.pdfs.length&&x.pdfs.every(f=>{const fi=fs.find(q=>q.n===f.n);return fi&&(!fi.mod||!f.h.mod||f.h.mod<=fi.mod+60000)});
 BG.has.set(x.id,ok);return ok?j:null}
async function bgDrop(x){BG.has.set(x.id,false);try{await appDel(S.root,bgFile(x))}catch{}}
// Stücke vormerken (ohne erkannte Stimmen, mit PDFs)
function bgAdd(xs){if(!bgOk())return;for(const x of[].concat(xs).filter(Boolean)){if(!x.pdfs||!x.pdfs.length||stOf(x)||BG.has.get(x.id)||BG.q.includes(x.id)||(BG.cur&&BG.cur.id===x.id))continue;BG.q.push(x.id)}
 bgChip();bgRun()}
// beim ersten Laden: Stücke in Konzerten von heute an (oder ohne Datum)
function bgScan(){if(BG.scan||!S.C||!bgOk())return;BG.scan=true;const today=new Date().toLocaleDateString('sv-SE');
 for(const c of S.C)if(!c.date||c.date>=today)bgAdd(c.items.map(i=>byId(srcOf(c,i))))}
async function bgRun(){if(BG.run)return;BG.run=true;
 try{while(BG.q.length){const id=BG.q.shift(),x=byId(id);if(!x||stOf(x)||!x.pdfs.length)continue;
   if(await bgDraft(x))continue;
   BG.cur={id,done:0,total:0};bgChip();
   try{BG.cur.p=bgOne(x);await BG.cur.p}catch(e){console.warn('Stimmen im Hintergrund:',id,e)}
   BG.cur=null;bgChip()}}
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
  await appPut(S.root,bgFile(y),JSON.stringify(j));BG.has.set(x.id,true);
  if(S.view==='pieces'&&S.sel===x.id&&!S.edit)render()}
 finally{for(const d of docs)try{d.pdf.destroy()}catch{}}}
// vor «Stimmen erkennen»: läuft das Stück gerade im Hintergrund, darauf warten (mit Fortschritt); wartet es noch, aus der
// Warteschlange nehmen (die Erkennung im Vordergrund ist schneller)
async function bgWait(x){BG.q=BG.q.filter(i=>i!==x.id);if(!BG.cur||BG.cur.id!==x.id||!BG.cur.p)return;const p=BG.cur.p;
 await work('Stimmen werden vorbereitet …',async()=>{prog(`Seite ${BG.cur?BG.cur.done:0} von ${BG.cur?BG.cur.total:'…'} gelesen …`,0);BG.on=(d,t)=>prog(`Seite ${d} von ${t} gelesen …`,d/t);try{await p}catch{}finally{BG.on=null}})}
// Hinweis im Reiter «Noten» eines Stücks ohne erkannte Stimmen
function bgNote(x){if(!bgOk())return'';
 if(BG.cur&&BG.cur.id===x.id)return`<p class="mu" id="bgn" data-id="${esc(x.id)}">Wird im Hintergrund gelesen: Seite ${BG.cur.done} von ${BG.cur.total||'…'}</p>`;
 if(BG.q.includes(x.id))return'<p class="mu">Wartet auf die Erkennung im Hintergrund.</p>';
 if(BG.has.get(x.id))return'<p class="mu"><b>Vorauswahl bereit.</b> Sie öffnet sich sofort und muss nur noch geprüft und gespeichert werden.</p>';
 if(!BG.has.has(x.id)){BG.has.set(x.id,false);bgDraft(x).then(j=>{if(j&&S.view==='pieces'&&S.sel===x.id&&!S.edit)render()})}
 return''}
