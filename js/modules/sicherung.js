// Modul Sicherung: Kopien der Angaben (_notenarchiv.json) im App-Ordner und Zurückholen eines früheren Stands.
//   _app/sicherung-JJJJ-MM-TT.json   eine Kopie pro Tag, angelegt beim ersten Öffnen des Archivs: {v:1, d: Zeit (ISO), M: Angaben}
//   _app/sicherung-vorher.json       Stand unmittelbar vor dem letzten Zurückholen
// Behalten werden die letzten 14 Tage und die erste Kopie jedes Monats während eines Jahres.
// Fehlt _notenarchiv.json oder ist sie beschädigt (S.metaW aus loadMeta), sperrt S.noM jedes Speichern, bis der Verwalter entschieden hat.
const SIR=/^sicherung-(\d{4}-\d{2}-\d{2}|vorher)\.json$/,siFile=d=>`sicherung-${d}.json`,siHeute=()=>new Date().toLocaleDateString('sv-SE');
const siN=M=>Object.keys(M&&M.pieces||{}).length;
// Kopien auf OneDrive, neueste zuerst: [[Tag oder 'vorher', Datei], …]
async function siList(r){let d;try{d=await r.getDirectoryHandle(APD)}catch(e){if(e.name==='NotFoundError')return[];throw e}
 return(await rest(d)).map(([n,h])=>[(n.match(SIR)||[])[1],h]).filter(([t])=>t).sort((a,b)=>b[0].localeCompare(a[0]))}
// welche Tage dürfen weg? l: Tage, neueste zuerst
function siOld(l){const days=l.filter(t=>t!=='vorher'),lim=new Date();lim.setFullYear(lim.getFullYear()-1);const min=lim.toLocaleDateString('sv-SE'),mon=new Map();for(const t of days)mon.set(t.slice(0,7),t);
 return days.filter((t,i)=>i>=14&&!(mon.get(t.slice(0,7))===t&&t>=min))}
// einmal pro Tag, still im Hintergrund
function sichRun(r){const t=siHeute(),k='na_sich:'+r.id;if(S.noM||S.stale||!S.baseM||!(siN(S.baseM)||Object.keys(S.baseM.history||{}).length)||localStorage.getItem(k)===t||sichRun.on)return;sichRun.on=1;
 enq('Sicherung',async()=>{try{if(S.root!==r||S.noM)return;const n=siFile(t);
  if(!await jTag(appPath(r,n))){const d=await appDir(r);try{await gf(`${d.base()}:/${n}:/content?@microsoft.graph.conflictBehavior=fail`,{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:JSON.stringify({v:1,d:new Date().toISOString(),M:S.baseM})})}catch(e){if(e.status!==409)throw e}
   const l=await siList(r),weg=new Set(siOld(l.map(e=>e[0])));for(const[d,h]of l)if(weg.has(d))await h.del()}
  try{localStorage.setItem(k,t)}catch{}SI=null}finally{sichRun.on=0}},1)}

/* ---------- Zurückholen ---------- */
// Einträge aus der Kopie gelten; was seither neu dazugekommen ist, bleibt. Freigaben (mp) und der GitHub-Zugang bleiben auf dem heutigen Stand
function siMerge(M,B){const o={pieces:{...M.pieces,...B.pieces},concerts:{...M.concerts},history:{...M.history,...B.history},cfg:{...M.cfg,...B.cfg}};
 for(const[n,k]of Object.entries(B.concerts||{})){const c=M.concerts[n];o.concerts[n]=c?{...k,...(c.mp?{mp:c.mp}:{})}:k;if(c&&!c.mp)delete o.concerts[n].mp}
 if(M.cfg&&M.cfg.mg)o.cfg.mg={...(B.cfg&&B.cfg.mg),...M.cfg.mg};return o}
async function siHol(B,was){const r=S.root;await work('Angaben werden zurückgeholt …',async()=>{await Q.p;
  if(!S.noM)await appPut(r,siFile('vorher'),JSON.stringify({v:1,d:new Date().toISOString(),M:S.M}));
  S.M=siMerge({pieces:{},concerts:{},history:{},cfg:{},...S.M},B);S.noM='';if(!S.baseM)S.baseM={pieces:{},concerts:{},history:{},cfg:{}};await saveF();S.baseM=clone0(S.M);await refresh(false)});
 SI=null;lgE(1,'Sicherung','Angaben zurückgeholt: '+was);render();toast('Angaben zurückgeholt: '+was)}
// Stand aus dem Schnellstart (Zwischenspeicher oder _app/index.json), meist der neuste
const siSnap=()=>{try{const j=JSON.parse(S.localSnap||'{}');return j.M&&siN(j.M)?j.M:null}catch{return null}};
const siRead=async h=>JSON.parse(await(await h.getFile()).text()).M;
async function siBest(){const s=siSnap();if(s)return[s,'letzter bekannter Stand'];for(const[d,h]of await siList(S.root))if(d!=='vorher')try{const M=await siRead(h);if(siN(M))return[M,'Sicherung vom '+fmt(d)]}catch{}return null}
// nach dem Einlesen: Die Datei fehlt oder ist beschädigt, aber es gab schon Angaben → nichts überschreiben, sondern fragen
async function sichCheck(){if(S.noM||(S.metaW==='fehlt'&&!S.data.length&&!S.C.length))return;const b=await siBest().catch(()=>null);
 if(!b&&S.metaW==='fehlt')return;   // Archiv wird zum ersten Mal verbunden
 S.noM=S.metaW;setTimeout(()=>A.sichHol(),300)}
const sichBar=()=>`<div class="warn row sp"><span><b>${S.noM==='kaputt'?'Die Datei mit den Angaben ist beschädigt.':'Die Datei mit den Angaben fehlt.'}</b> Komponisten, Konzertdaten und Statistik werden darum nicht angezeigt. Bis das geklärt ist, kann nichts geändert werden.</span><button class="b sm" data-a="sichHol">Angaben zurückholen</button></div>`;
// Bereich in den Einstellungen, Reiter «Archiv und Konto». SI: gelesene Liste {r, l} | {r, err}
let SI=null;
function sichPan(){const r=S.root;if(!SI||SI.r!==r){const o=SI={r,l:null};siList(r).then(l=>o.l=l).catch(e=>o.err=e.message).finally(()=>{if(SI===o&&S.view==='settings')render()})}
 const nm=d=>d==='vorher'?'Stand vor dem letzten Zurückholen':new Date(d+'T12:00').toLocaleDateString('de-CH',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 return`<div class="pan"><h3>Sicherungen ${scope(1)}</h3><p class="mu mb10">Die App legt jeden Tag eine Kopie aller Angaben an: Stücke, Konzerte, Aufführungen und Einstellungen. Die PDFs sind nicht dabei, gelöschte liegen im Papierkorb von OneDrive.</p>${SI.err?`<div class="warn">${esc(SI.err)}</div>`:!SI.l?'<p class="mu">Wird geladen …</p>':SI.l.length?((a=>a.slice(0,5).join('')+(a.length>5?`<details><summary class="mu">${pl(a.length-5,'weitere Sicherung','weitere Sicherungen')}</summary>${a.slice(5).join('')}</details>`:''))(SI.l.map(([d])=>`<div class="it"><span>${esc(nm(d))}</span><button class="b sm" data-a="sichRest" data-v="${d}">Zurückholen</button></div>`))):'<p class="mu">Noch keine Sicherung. Die erste entsteht beim nächsten Öffnen.</p>'}</div>`}
Object.assign(A,{
 async sichHol(){if(!S.noM)return;const b=await work('Sicherungen werden gesucht …',siBest,1).catch(()=>null);
  const v=await ask(S.noM==='kaputt'?'Angaben beschädigt':'Angaben fehlen',`Die Datei «_notenarchiv.json» im Archivordner ${S.noM==='kaputt'?'ist beschädigt':'fehlt'}. Darin stehen Komponisten, Konzertdaten und Statistik. Die PDFs sind nicht betroffen.<br><br>${b?`Die App kann ${pl(siN(b[0]),'Stück','Stücke')} mit Angaben zurückholen (${esc(b[1])}).`:'Die App hat keine Sicherung gefunden. Vielleicht gibt es in OneDrive eine frühere Version der Datei oder sie liegt im Papierkorb.'}`,[[null,'Später'],['0','Leer anfangen'],...(b?[['1','Zurückholen','p']]:[])]);
  if(v==='1')return siHol(b[0],b[1]);
  if(v==='0'&&await sure('Wirklich leer anfangen?','Alle Komponisten, Konzertdaten, Aufführungen und Einstellungen müssten neu erfasst werden.','Leer anfangen')){S.noM='';saveM();render()}},
 async sichRest(d){const e=SI&&SI.l&&SI.l.find(q=>q[0]===d);if(!e)return;const M=await work('Sicherung wird gelesen …',()=>siRead(e[1]),1),was=d==='vorher'?'Stand vor dem letzten Zurückholen':'Sicherung vom '+fmt(d);
  if(!await sure('Früheren Stand zurückholen?',`Die Angaben zu ${pl(siN(M),'Stück','Stücken')}, die Konzertdaten, Aufführungen und Einstellungen werden durch die ${esc(d==='vorher'?'Fassung vor dem letzten Zurückholen':was)} ersetzt. Das gilt für alle Verwalter. Was seither neu dazugekommen ist, bleibt. Der jetzige Stand wird vorher gesichert.`,'Zurückholen'))return;
  return siHol(M,was)},
});
