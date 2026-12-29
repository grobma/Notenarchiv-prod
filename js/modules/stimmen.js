// Modul Stimmen: PDFs eines Stücks in einzelne Stimmen aufteilen (Erkennung aus js/core/noten.js), Zuteilung prüfen
// und bearbeiten, Einzel-PDFs im Unterordner «Stimmen» des Stücks.
// Daten: _stimmen.json im Stückordner (ganze Erkennung, damit Bearbeiten ohne neue Texterkennung geht),
//        S.M.pieces[id].st = {d: Datum, v: [Schlüssel], pdf: 1 wenn Einzel-PDFs erstellt, f: [[PDF-Name, Änderungszeit]]}
const STF='_stimmen.json',STD='Stimmen';
const stOf=x=>m(x).st||null;
let SJ=null;   // geladene Erkennung für die Stimmen-Ansicht: {id, j, vf: Map(Dateiname klein → Datei im Ordner Stimmen), err}
let ED=null;   // Editor: {id, mk, filt, dup, big, dirty}
const vfName=(x,v)=>`${fname(m(x).title)||x.p}_${fname(v.n)}.pdf`;
// PDFs seit der Erkennung geändert, hinzugekommen oder entfernt?
function stChanged(x){const st=stOf(x);if(!st||!st.f)return false;const a=new Map(st.f.map(([n,t])=>[n.toLowerCase(),t]));
 if(a.size!==x.pdfs.length)return true;return x.pdfs.some(f=>{const t=a.get(f.n.toLowerCase());return t===undefined||(f.h&&f.h.mod&&t&&f.h.mod>t+60000)})}
const stFilt=x=>{const st=stOf(x);return S.nst==='no'?!st&&x.pdfs.length>0:S.nst==='miss'?!!st&&vMissing(st.v).length>0:true};

/* ---------- Reiter «Noten» auf der Stückseite ---------- */
// Reiter «Noten»: ohne Erkennung die PDFs und «Stimmen erkennen»; mit Erkennung die Stimmen direkt (nach Register),
// darunter die Original-PDFs zum Aufklappen
function stTab(x){const st=stOf(x);
 if(!st)return`<h3>PDFs</h3>${pdfsHtml(x)}${x.pdfs.length?`<div class="stcta"><div><b>Stimmen erkennen</b><p class="mu">Die PDFs werden gelesen und in einzelne Stimmen aufgeteilt. Das Ergebnis lässt sich danach prüfen und korrigieren.</p>${typeof bgNote==='function'?bgNote(x):''}</div><button class="b p" data-a="stNew">Stimmen erkennen</button></div>`:''}`;
 const ms=vMissing(st.v),orig=`<details class="orig"><summary>Original-PDFs (${x.pdfs.length})</summary>${pdfsHtml(x)}</details>`;
 const head=`<div class="row sp stcard"><div class="f1"><b>${pl(st.v.length,'Stimme','Stimmen')}</b> <span class="mu">· erkannt am ${fmt(st.d)}${st.pdf?' · Einzel-PDFs im Ordner «Stimmen»':''}</span><p class="mu">${ms.length?'Fehlt: '+esc(ms.join(', ')):'Alle Stimmen der Besetzung sind vorhanden.'}</p></div><div class="row"><button class="b p" data-a="drPiece" data-v="${esc(x.id)}">Drucken</button><button class="b" data-a="stEdit">Zuteilung bearbeiten</button><button class="b" data-a="stNew">Neu erkennen</button>${st.pdf?'':'<button class="b" data-a="stMk">Einzel-PDFs erstellen</button>'}</div></div>
 ${st.x?`<div class="warn row sp"><span>${st.x===1?'1 Seite gehört':`${st.x} Seiten gehören`} zu keiner Stimme.</span><button class="b sm" data-a="stEdit">Zuteilung prüfen</button></div>`:''}
 ${stChanged(x)?'<div class="warn row sp"><span>Die PDFs wurden seit der Erkennung geändert.</span><button class="b sm" data-a="stEdit">Zuteilung prüfen</button></div>':''}`;
 if(!SJ||SJ.id!==x.id){stLoad(x);return head+'<p class="mu">Stimmen werden geladen …</p>'+orig}
 if(SJ.err)return head+`<div class="warn">${esc(SJ.err)}</div>`+orig;
 const vs=SJ.j.voices||[],used=new Set(),row=v=>{const i=vs.indexOf(v);used.add(i);
  return`<div class="it"><span><a data-a="stView" data-v="${i}">${esc(v.n)}</a><small>${esc(v.src)}</small></span><button class="mini" data-a="stDl" data-v="${i}" title="Herunterladen" aria-label="${esc(v.n)} herunterladen">⤓</button></div>`};
 const gs=bes().map(g=>({g:g.g,h:vs.filter(v=>g.v.some(b=>b.k===vBase(v.k))).map(row).join('')})).filter(g=>g.h),rest=vs.filter((v,i)=>!used.has(i)).map(row).join('');
 return head+`<div class="stvs">${gs.map(g=>`<div><h4>${esc(g.g)}</h4>${g.h}</div>`).join('')}${rest?`<div><h4>Weitere</h4>${rest}</div>`:''}</div>`+orig}

/* ---------- Ansicht «Stimmen» ---------- */
async function stLoad(x){if(stLoad.run===x.id||!x.dir)return;stLoad.run=x.id;const o={id:x.id,j:null,vf:new Map()};
 try{const h=await x.dir.getFileHandle(STF);o.tag=h.tag;o.j=JSON.parse(await(await h.getFile()).text())}catch(e){o.err=e.name==='NotFoundError'?'Die Datei «_stimmen.json» fehlt im Stückordner. Bitte die Stimmen neu erkennen.':'Die Erkennung konnte nicht gelesen werden: '+e.message}
 try{const vd=await x.dir.getDirectoryHandle(STD);for await(const[n,h]of vd.entries())if(h.kind==='file')o.vf.set(n.toLowerCase(),h)}catch{}
 SJ=o;stLoad.run=null;if(S.view==='pieces'&&S.sel===x.id&&!S.edit)render()}
// Bytes einer Original-Datei des Stücks
const srcOfX=x=>{const c={};return f=>c[f]||(c[f]=(async()=>{const p=x.pdfs.find(q=>q.n===f);if(!p)throw new Error(`Die Datei «${f}» ist nicht mehr im Stückordner. Bitte die Stimmen neu erkennen.`);return new Uint8Array(await(await p.h.getFile()).arrayBuffer())})())};
async function voiceFile(x,i){const v=SJ.j.voices[+i],n=vfName(x,v),st=stOf(x),h=st&&st.pdf&&SJ.vf.get(n.toLowerCase());
 if(h)return h.getFile();
 await needLib('pdflib');return new File([await ntPdf(v.parts,srcOfX(x))],n,{type:'application/pdf'})}
// Einzel-PDFs schreiben; liefert Dateien im Ordner Stimmen, die zu keiner Stimme mehr gehören
async function writeVoices(x,vs,src,P){await needLib('pdflib');const vd=await x.dir.getDirectoryHandle(STD,{create:true}),want=new Set(),cache={};x.vd=vd;
 for(let k=0;k<vs.length;k++){const v=vs[k],n=vfName(x,v);P(`${v.n} (${k+1} von ${vs.length})`,k/vs.length);want.add(n.toLowerCase());await put(vd,n,new Blob([await ntPdf(v.parts,src,cache)],{type:'application/pdf'}))}
 const old=[];for await(const[n,h]of vd.entries())if(h.kind==='file'&&!want.has(n.toLowerCase()))old.push(h);return old}
async function dropOld(old){if(old.length&&await sure('Alte Stimmen-PDFs löschen?',`Im Ordner «Stimmen» ${old.length===1?'gehört 1 Datei':`gehören ${old.length} Dateien`} zu keiner Stimme mehr:<br>${old.map(h=>'· '+esc(h.name)).join('<br>')}`,'Löschen'))await work('Alte Dateien werden gelöscht …',async()=>{for(const h of old)await h.del()})}

/* ---------- Editor: erkennen und zuteilen ---------- */
// Versionskennung von _stimmen.json auf OneDrive: '' = fehlt, null = nicht feststellbar
const stVer=async x=>{try{return(await x.dir.getFileHandle(STF)).tag}catch(e){return e.name==='NotFoundError'?'':null}};
// nach dem Editor zurück: zur Stückseite (Reiter Noten) oder dorthin, woher er geöffnet wurde (z. B. Druck)
const stBackTo=ret=>{S.st=null;if(ret){S.view=ret;S.sel=null;if(ret==='concerts')checkC(cur())}else{S.view='pieces';S.tab='noten'}};   // ret: Ansicht, z. B. 'druck' oder 'orph'
const stDirty=()=>!!(ED&&ED.dirty&&S.view==='stimmen'&&S.st==='edit');
function stLeave(){if(ED){ED=null;NT=null;ntFree()}}
async function stStart(x,force){
 if(!x.pdfs.length)return toast('Das Stück hat keine PDFs',1);
 if(typeof bgWait==='function')await bgWait(x);
 const tag=await stVer(x);let j=null,draft=false;if(!force){if(SJ&&SJ.id===x.id&&SJ.j&&(tag===null||SJ.tag===tag))j=SJ.j;else try{j=JSON.parse(await(await(await x.dir.getFileHandle(STF)).getFile()).text())}catch{}}
 // noch nicht erkannt: Vorauswahl aus der Erkennung im Hintergrund (stimmen-bg.js), falls vorhanden
 if(!j&&!stOf(x)&&typeof bgDraft==='function'){j=await bgDraft(x);draft=!!j}
 if(!j&&matchMedia('(max-width:900px)').matches&&!await ask('Stimmen auf dem Handy erkennen?','Die Texterkennung braucht viel Rechenleistung und dauert auf dem Handy deutlich länger als am Computer. Bitte die App währenddessen offen lassen.',[[false,'Abbrechen'],[true,'Trotzdem starten','p']]))return;
 stLeave();let n=0;if(typeof BG!=='undefined')BG.fg=true;
 try{await work('Stimmen werden vorbereitet …',async()=>{
  prog('Bibliotheken werden geladen …',.02);await needLib('pdf');NT=ntNew();
  for(let k=0;k<x.pdfs.length;k++){const f=x.pdfs[k];prog(`«${f.n}» wird geladen …`,.02+.08*k/x.pdfs.length);const file=await f.h.getFile(),bytes=new Uint8Array(await file.arrayBuffer());
   let pdf;try{pdf=await pdfjsLib.getDocument({data:bytes.slice()}).promise}catch(e){throw new Error(`«${f.n}» kann nicht gelesen werden: ${e.message}`)}
   NT.docs.push({n:f.n,mod:f.h.mod||0,bytes,pdf,layout:'auto',score:/partitur|score|direktion|conductor/i.test(f.n)})}
  const queue=[];
  NT.docs.forEach((doc,d)=>{const fi=j&&(j.files||[]).find(q=>q.n===doc.n),same=fi&&(!fi.mod||!doc.mod||doc.mod<=fi.mod+60000);if(same&&ntRestore(j,d))return;for(let i=1;i<=doc.pdf.numPages;i++){const P={d,i,sc:doc.score,cutMode:'auto',regions:[],cuts:[],warn:[]};NT.pages.push(P);queue.push(P)}});
  NT.pages.sort((a,b)=>a.d-b.d||a.i-b.i);if(j)ntOvr(j);
  const old=NT.pages.filter(P=>!queue.includes(P));for(let k=0;k<old.length;k++){prog(`Vorschau ${k+1} von ${old.length} …`,.1+.2*k/old.length);await ntThumb(old[k])}
  if(queue.length){prog('Texterkennung wird gestartet …',.3);await needLib('ocr');const q=[...queue];let total=q.length,done=0,err=0,last='';
   const wk=async wi=>{while(q.length){const P=q.shift();try{if(await ntAnalyze(P,wi,NT.pages))total++}catch(e){console.warn(e);err++;last=e&&e.message||String(e);Object.assign(P,{lines:[],H:0,wh:[],base:0,fix:0,rot:0,probe:null,err:true});const pg=await NT.docs[P.d].pdf.getPage(P.i),vp=pg.getViewport({scale:1});Object.assign(P,{w:vp.width,h:vp.height,paper:paper(vp.width,vp.height)});try{await ntThumb(P)}catch{}}
    done++;prog(`Seite ${done} von ${total} gelesen …`,.3+.7*done/total)}};
   await Promise.all(Array.from({length:NW},(_,i)=>wk(i)));
   if(err===total)throw new Error('Die Texterkennung hat nicht funktioniert: '+last)}
  NT.docs.forEach((_,d)=>resolveDoc(d));rebuild();n=queue.length})}finally{if(typeof BG!=='undefined')BG.fg=false}
 const st=stOf(x);ED={id:x.id,mk:st?!!st.pdf:true,filt:'all',dup:null,big:null,dirty:!j||n>0||draft,tag};S.view='stimmen';S.st='edit';render();srPre(x);
 if(j&&n)toast(`${pl(n,'Seite','Seiten')} aus geänderten PDFs neu gelesen`);else if(draft)toast('Vorauswahl aus der Erkennung im Hintergrund: bitte prüfen und speichern')}
const docShort=P=>NT.docs[P.d].n.replace(/\.pdf$/i,'');
const pUns=P=>P.regions.some(r=>(r.unsure||!(r.items||[]).length)&&!r.manual&&!isCont(r));
// Seite gehört zu keiner Stimme (Fortsetzung ohne vorherige Stimme oder Bereich ohne Stimme)
const pNone=P=>{const i=NT.pages.indexOf(P);return!NT.docs[P.d].score&&NT.segs.some(s=>!s.items.length&&s.parts.some(a=>a.p===i))};
// Bereiche und Schnittlinien über dem Seitenbild; big: Grossansicht, Schnittlinie mit der Maus/dem Finger verschiebbar
const regOv=(P,big)=>`${P.trun?'<div class="stturn">wird neu gelesen …</div>':P.regions.map((r,j)=>`<div class="reg${r.unsure&&!r.manual?' uns':''}${(r.items||[]).length?'':' none'}" style="top:${r.y0*100+.6}%;height:${(r.y1-r.y0)*100-1.2}%"><i>${j+1}</i></div>`).join('')}${P.trun?'':P.cuts.map((c,k)=>`<div class="cutl${big?' drag':''}" style="top:${c*100}%"${big?` data-ci="${k}" title="Schnittlinie verschieben: ziehen"`:''}></div>`).join('')}`;
const regHtml=(P,src)=>`<img src="${src||P.th||''}" alt="Seite ${pgName(P)}">${regOv(P)}`;
// Grossansicht: geteilte Seite (P.hx) als ganzes Blatt, andere Hälfte abgedunkelt, senkrechte Teilung verschiebbar
function bigSheet(P){const hx=P.hx;if(!hx)return`<div class="sheet" style="aspect-ratio:${P.w}/${P.h};--ar:${(P.w/P.h).toFixed(4)}"><img src="${P.big||P.mid||P.th||''}" alt="Seite ${pgName(P)}">${regOv(P,1)}</div>`;
 const fw=P.w/(hx[1]-hx[0]),s=hx[0]<.01?hx[1]:hx[0];
 return`<div class="sheet" style="aspect-ratio:${fw}/${P.h};--ar:${(fw/P.h).toFixed(4)}"><img class="full" src="${P.bigF||''}" alt="Seite ${P.i}"><div class="dim" style="left:0;width:${hx[0]*100}%"></div><div class="dim" style="left:${hx[1]*100}%;right:0"></div><div class="half" style="left:${hx[0]*100}%;width:${(hx[1]-hx[0])*100}%">${regOv(P,1)}</div><div class="vcut drag" style="left:${s*100}%" title="Teilung verschieben: ziehen"></div></div>`}
async function ntBigFull(P){if(P.bigF)return P.bigF;const page=await NT.docs[P.d].pdf.getPage(P.i),v=page.getViewport({scale:1,rotation:P.rot}),c=await renderTo(page,P.rot,1400/Math.max(v.width,v.height));
 const sib=NT.pages.find(Q=>Q!==P&&Q.d===P.d&&Q.i===P.i);return P.bigF=sib?(sib.bigF=c.toDataURL('image/jpeg',.85)):c.toDataURL('image/jpeg',.85)}
// eigene Namen, die in der Zuteilung vorkommen
const xNames=()=>{const s=new Set();NT.segs.forEach(g=>g.items.forEach(i=>{if(i.v.startsWith('x:'))s.add(i.v)}));for(const o of NT.ovr.values())o.items.forEach(i=>{if(i.v.startsWith('x:'))s.add(i.v)});return[...s].sort()};
// Auswahl der Stimme: «>» = Fortsetzung der vorherigen Stimme, leer = keine Stimme
function instOpts(cur){const ok=!cur||cur==='>'||bes().some(g=>g.v.some(v=>v.k===cur))||xNames().includes(cur);
 return`<option value=">"${cur==='>'?' selected':''}>↳ Fortsetzung der vorherigen Stimme</option><option value=""${!cur?' selected':''}>– keine Stimme –</option>`+bes().map(g=>`<optgroup label="${esc(g.g)}">${g.v.map(v=>`<option value="${esc(v.k)}"${cur===v.k?' selected':''}>${esc(v.n)}</option>`).join('')}</optgroup>`).join('')+
  (xNames().length?`<optgroup label="Eigene Namen">${xNames().map(k=>`<option value="${esc(k)}"${cur===k?' selected':''}>${esc(k.slice(2))}</option>`).join('')}</optgroup>`:'')+(!ok?`<option value="${esc(cur)}" selected>${esc(vName(cur))}</option>`:'')+'<option value="+">+ Eigener Name …</option>'}
function asnHtml(P,y0,R){const sg=sigR(P,y0),items=!R||isCont(R)?[{v:'>'}]:R.items||[],one=items.length===1&&items[0].v==='>';
 const plus=items.length&&!one&&ED.dup!==sg?`<button class="mini" data-a="stDup" data-v="${esc(sg)}" title="Weitere Stimme auf diesem Blatt (das Blatt gilt dann für zwei Stimmen)" aria-label="Weitere Stimme auf diesem Blatt">+</button>`:'';
 const row=(it,ix,last)=>`<div class="asn"><select data-str="${esc(sg)}" data-ix="${ix}" aria-label="Stimme">${instOpts(it?it.v:null)}</select>${items.length>1||ix==='n'?`<button class="mini" data-a="stRm" data-v="${esc(sg)}|${ix}" title="Zeile entfernen" aria-label="Zeile entfernen">✕</button>`:''}${last?plus:''}</div>`;
 let h=items.length?items.map((it,ix)=>row(it,ix,ix===items.length-1)).join(''):row(null,0,true);
 if(ED.dup===sg)h+=row(null,'n');
 return h}
function regList(P){
 if(NT.docs[P.d].score)return`<p class="mu">${P.regions.length?'Partitur':'Partitur, Fortsetzung'}</p>`;
 if(!P.regions.length)return`<ul class="rl"><li><div class="lab">Fortsetzung</div>${asnHtml(P,0,null)}<div class="note">${pNone(P)?'<b class="wl">Gehört zu keiner Stimme.</b> Bitte eine Stimme wählen.':'Keine Beschriftung erkannt: gehört zur vorherigen Stimme. Hier eine Stimme wählen, falls die Seite eine eigene Stimme ist.'}</div></li></ul>`;
 return`<ul class="rl">${P.regions.map((r,j)=>`<li><div class="lab">${j+1}${r.manual?' <span class="tg ok">von Hand</span>':isCont(r)?' <span class="tg ok">als Fortsetzung erkannt</span>':r.unsure?' <span class="tg">unsicher</span>':''}</div>${asnHtml(P,r.y0,r)}<div class="note">${r.lab?`gelesen: «${esc(r.lab)}»`:r.r?`gelesen: «${esc(r.r)}» (unbekannt)`:'keine Beschriftung gelesen'}${r.where?' · '+r.where:''}</div>${(r.notes||[]).map(n=>`<div class="note">${esc(n)}</div>`).join('')}</li>`).join('')}</ul>`}
// Werkzeuge einer Seite; lab: mit Text (Grossansicht), sonst nur Symbole (Seitenkarte)
const pgTools=(P,ix,lab)=>{const sc=NT.docs[P.d].score,b=(a,v,ic,t,tt,on)=>`<button class="${lab?'b sm':'mini'}${on?' on':''}" data-a="${a}" data-v="${v}" title="${tt}"${on!=null?` aria-pressed="${!!on}"`:''} aria-label="${t}">${ic}${lab?' '+t:''}</button>`;
 return b('stTurn',ix,'↻','Drehen','Um 90° drehen und neu lesen')+
  (P.hx||P.w>P.h*1.2?b('stSplit',ix,P.hx?'⇥⇤':'⇤⇥',P.hx?'Hälften zusammen':'In Hälften teilen',P.hx?'Hälften zusammenfügen: ganze Seite behalten (z. B. als A3)':'In linke und rechte Hälfte teilen (z. B. zwei A4-Stimmen auf A3)'):'')+
  (sc?'':b('stCut',ix,'✂',P.cuts.length?'Schnitt entfernen':'Quer teilen',P.cuts.length?'Schnitt entfernen: ganze Seite eine Stimme':'Seite oben/unten in zwei Stimmen teilen'))+
  b('stFit',ix+'|dk','∠','Gerade stellen',P.dk?'Wird gerade gestellt (antippen: unverändert lassen)':'Schiefe Seite gerade stellen (sonst bleibt sie unverändert)',!!P.dk)+
  b('stFit',ix+'|cr','⬚','Ränder weg',P.cr?'Ränder werden weggeschnitten, Seite auf A4/A5 eingepasst (antippen: unverändert lassen)':'Weisse Ränder wegschneiden und auf A4/A5 einpassen (sonst bleibt die Seite unverändert)',!!P.cr)};
function pageCard(P,ix){return`<article class="stpg${(P.warn&&P.warn.length)||pUns(P)||pNone(P)?' warn':''}"><button class="sheet" data-a="stBig" data-v="${ix}" aria-label="${esc(docShort(P))} Seite ${pgName(P)} gross anzeigen">${regHtml(P)}</button><div class="f1"><div class="pgh"><b>${esc(docShort(P))} · S. ${pgName(P)}${ED.seen&&ED.seen.has(ix)?' <span class="tg ok">angesehen</span>':''}</b><span class="row">${pgTools(P,ix)}</span></div>
 <div class="meta">${esc(fmtTxt(P))}${P.fix?' · gedreht':''}${P.dk?' · <b>wird gerade gestellt</b>':''}${P.cr?' · <b>Ränder werden weggeschnitten</b>':''}${P.regions.length>1?` · ${P.regions.length} Bereiche`:''}</div>${regList(P)}${(P.warn||[]).map(w=>`<div class="wl">⚠ ${esc(w)}</div>`).join('')}</div></article>`}
const LAY=[['auto','Automatisch'],['one','1 Stimme pro Seite'],['two','2 Stimmen pro Seite'],['card','A5-Karten'],['score','Partitur']];
const FL=[['all','Alle Seiten',()=>1],['uns','Unsicher',pUns],['none','Ohne Stimme',pNone],['rot','Gedreht',P=>P.fix],['cut','Geteilt',P=>P.cuts.length||P.hx],['warn','Mit Hinweis',P=>P.warn&&P.warn.length]];
// Übersicht nach Besetzung: gefunden (✓), unsicher (⚠), fehlt; ein Klick öffnet die erste Seite der Stimme gross
function stOver(){const ks=Object.keys(NT.asg),seg=k=>NT.segs[NT.asg[k]],uns=k=>seg(k).parts.some(a=>pUns(NT.pages[a.p])),known=new Set(besVoices().map(v=>v.k));
 let nf=0,nu=0,nm=0;
 const ent=k=>{const u=uns(k);u?nu++:nf++;return`<button class="it stov${u?' uns':''}" data-a="stGo" data-v="${seg(k).parts[0].p}" title="Seite gross anzeigen"><span>${u?'⚠':'✓'} ${esc(vName(k))}</span><small>${esc(segLabel(seg(k)))}</small></button>`};
 const gs=bes().map(g=>{const h=g.v.map(v=>{const mine=ks.filter(k=>vBase(k)===v.k);if(mine.length)return mine.map(ent).join('');nm++;return`<div class="it stov miss"><span>– ${esc(v.n)}</span><small>fehlt</small></div>`}).join('');return`<h4>${esc(g.g)}</h4>${h}`}).join('');
 const ex=ks.filter(k=>!known.has(vBase(k)));const xh=ex.length?`<h4>Weitere</h4>${ex.map(ent).join('')}`:'';
 const none=NT.pages.filter(pNone).length;
 return`<h3>Übersicht</h3><p class="mu mb6">${pl(nf,'gefunden','gefunden')} · ${nu} unsicher · ${nm} ${nm===1?'fehlt':'fehlen'}</p>${none?`<div class="warn mb6">${none===1?'1 Seite gehört':`${none} Seiten gehören`} zu keiner Stimme. <button class="b sm" data-a="stFilt" data-v="none">Anzeigen</button></div>`:''}${gs}${xh}`}
function stEditor(x){const d=m(x),f=FL.find(q=>q[0]===ED.filt)||FL[0],show=NT.pages.map((P,i)=>[P,i]).filter(([P])=>f[2](P)),N=NT.pages.length,seen=ED.seen?ED.seen.size:0,todo=NT.pages.filter(P=>pUns(P)||pNone(P)).length;
 return`<div class="ptop"><button class="b" data-a="stCancel">← Abbrechen</button><button class="b" data-a="stGo" data-v="${seen&&seen<N?ED.next||0:0}">${!seen?'Alle Seiten durchgehen':seen<N?'Weiter durchgehen':'Nochmals durchgehen'}</button></div>
 <div class="bar"><h1>Stimmen zuteilen<small>${esc(d.title)}</small></h1></div>
 <div class="stbar"><span class="mu">${seen} von ${pl(N,'Seite','Seiten')} angesehen${todo?` · <b>${pl(todo,'Seite','Seiten')} zu prüfen</b>`:''}</span><div class="row"><label class="ck"><input type="checkbox" id="stmk"${ED.mk?' checked':''}> Einzel-PDFs im Ordner «Stimmen» erstellen</label>${srStBtn()}<button class="b p" data-a="stSave">Speichern</button></div></div>
 <div class="edg"><div class="f1">
  <div class="pan"><h3>PDFs und Aufbau</h3>${NT.docs.map((doc,i)=>`<div class="it"><span><b>${esc(doc.n)}</b><small>${pl(doc.pdf.numPages,'Seite','Seiten')}</small></span><select data-stl="${i}" aria-label="Aufbau von ${esc(doc.n)}">${LAY.map(([v,l])=>`<option value="${v}"${(doc.score?'score':doc.layout||'auto')===v?' selected':''}>${l}</option>`).join('')}</select></div>`).join('')}<p class="mu mt8">Aufbau: wie die Stimmen auf den Seiten liegen; «Automatisch» passt meistens. Mit «Alle Seiten durchgehen» prüfst du Seite für Seite in der Grossansicht, weiter mit Enter oder →.</p></div>
  <div class="row chips">${FL.filter(([k,l,fn])=>k==='all'||k===ED.filt||NT.pages.some(fn)).map(([k,l,fn])=>`<button class="chip ${ED.filt===k?'on':''}" data-a="stFilt" data-v="${k}">${l} (${NT.pages.filter(fn).length})</button>`).join('')}</div>
  <div class="stpages">${show.map(([P,i])=>pageCard(P,i)).join('')||'<p class="mu">Keine Seiten in dieser Auswahl.</p>'}</div>
 </div><aside class="pan edside">${stOver()}</aside></div>
`}
// Grossansicht einer Seite im Dialog
// Seiten durchgehen: Grossansicht mit Zuteilung und Werkzeugen, weiter mit «Weiter», Enter oder →, zurück mit ←
async function stBig(ix){if(!NT)return;const N=NT.pages.length;ix=Math.max(0,Math.min(N-1,ix));ED.big=ix;(ED.seen=ED.seen||new Set()).add(ix);ED.next=Math.min(N-1,ix+1);const P=NT.pages[ix],d=$('#dlg'),last=ix===N-1;
 d.className='wide stdlg';d.onclose=()=>{if(ED){ED.big=null;render()}};
 d.onkeydown=e=>{if(e.target.matches('select,input,textarea')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight'||(e.key==='Enter'&&!e.target.matches('button'))){e.preventDefault();A.stNext()}else if(e.key==='ArrowLeft'){e.preventDefault();if(ED.big>0)stBig(ED.big-1)}};
 d.innerHTML=`<div class="row sp mb10"><b>${esc(docShort(P))} · S. ${pgName(P)} <span class="mu">· Seite ${ix+1} von ${N}${pUns(P)?' · <span class="wl">unsicher</span>':''}${pNone(P)?' · <span class="wl">ohne Stimme</span>':''}</span></b><button class="b" data-a="dclose">Schliessen</button></div>
 <div class="stprog" aria-hidden="true"><i style="width:${(ix+1)/N*100}%"></i></div>
 <div class="stbig">${bigSheet(P)}<div><div class="row sp mb10 stnav"><button class="b" data-a="stBigN" data-v="-1"${ix?'':' disabled'}>‹ Zurück</button><button class="b p" data-a="stNext">${last?'Fertig':'Weiter ›'}</button></div>${last?`<div class="row mb10 stnav"><button class="b" data-a="stSave">Speichern</button>${srStBtn()}</div>`:''}<div class="row wrap mb10">${pgTools(P,ix,true)}</div><p class="mu mb10">${esc(fmtTxt(P))}${P.fix?' · gedreht':''}${P.dk?' · <b>wird gerade gestellt</b>':''}${P.cr?' · <b>Ränder werden weggeschnitten</b>':''}${P.hx||P.cuts.length?' · Schnittlinie lässt sich ziehen':''}</p>${regList(P)}${(P.warn||[]).map(w=>`<div class="wl">⚠ ${esc(w)}</div>`).join('')}</div></div>
`;
 if(!d.open)d.showModal();d.focus();const src=P.hx?await ntBigFull(P):await ntBig(P);if(ED&&ED.big===ix){const im=d.querySelector('.stbig img');if(im)im.src=src}}
const reBig=()=>{if(ED&&ED.big!=null&&$('#dlg').open)stBig(ED.big)};
// Stimmen eines Bereichs setzen (items: [{v}], mehrere = gleiche Seite für mehrere Stimmen)
function stSet(sg,items){items=items.filter(i=>i&&i.v);if(items.some(i=>i.v==='>'))items=[{v:'>'}];
 const bare=NT.pages.some(P=>sigR(P,0)===sg&&(!P.regions.length||P.regions.length===1&&P.regions[0].added));
 if(bare&&items.length===1&&items[0].v==='>')NT.ovr.delete(sg);else NT.ovr.set(sg,{items});ED.dup=null;ED.dirty=true;rebuild();render();reBig()}
const regOf=sg=>{for(const P of NT.pages)for(const R of P.regions)if(sigR(P,R.y0)===sg)return R;return null};
async function askName(){return new Promise(ok=>{const d=document.createElement('dialog');document.body.appendChild(d);let v=null;
 d.innerHTML=`<h2>Eigener Name</h2><label>Name der Stimme<input id="stnm" list="stnml" placeholder="z. B. Alphorn"><datalist id="stnml">${xNames().map(k=>`<option value="${esc(k.slice(2))}">`).join('')}</datalist></label><div class="row dlgb"><button class="b" data-x="0">Abbrechen</button><button class="b p" data-x="1">Übernehmen</button></div>`;
 d.onclick=e=>{const b=e.target.closest('[data-x]');if(!b)return;if(b.dataset.x==='1'){v=($('#stnm').value||'').trim();if(!v)return toast('Bitte einen Namen eingeben',1)}d.close()};
 d.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();d.querySelector('[data-x="1"]').click()}};d.onclose=()=>{d.remove();ok(v)};d.showModal();$('#stnm').focus()})}
async function relayout(d){for(const P of NT.pages)if(P.d===d)P.cutMode='auto';resolveDoc(d);rebuild();ED.dirty=true;render();reBig()}
document.addEventListener('change',async e=>{const t=e.target;if(!NT||!ED)return;
 if(t.id==='stmk'){ED.mk=t.checked;return}
 if(t.dataset.stl!=null){const d=+t.dataset.stl,doc=NT.docs[d];if(t.value==='score'){doc.score=true}else{doc.score=false;doc.layout=t.value}return relayout(d)}
 if(t.dataset.str!=null){const sg=t.dataset.str,ix=t.dataset.ix,R=regOf(sg);let cur=R&&R.items&&!isCont(R)?R.items.map(i=>({...i})):[],v=t.value;
  if(v==='>')return stSet(sg,[{v}]);if(cur.length===1&&cur[0].v==='>')cur=[];
  if(v==='+'){const n=await askName();if(!n){render();reBig();return}v='x:'+n.replace(/[#|]/g,'')}
  if(ix==='n'){if(v)cur.push({v})}else if(v)cur[+ix]={v};else cur.splice(+ix,1);
  stSet(sg,cur)}});
// aus Korrekturen lernen: gelesene Beschriftung → von Hand gewählte Stimme (gilt für alle, in cfg.learn)
function stLearn(){const L={...learned()};let n=0;
 for(const P of NT.pages)for(const R of P.regions){if(!R.manual||R.added)continue;const t=R.lab||R.r,q=t&&normLabel(t),its=R.items||[];if(!q)continue;
  const v=its.length===1&&its[0].v!=='>'?its[0].v:its.length===0?'':null;if(v===null||v===R.auto0||L[q]===v)continue;delete L[q];L[q]=v;n++}
 if(!n)return;const ks=Object.keys(L);if(ks.length>1000)ks.slice(0,ks.length-1000).forEach(k=>delete L[k]);S.M.cfg={...(S.M.cfg||{}),learn:L}}
// zwei Stimmen nebeneinander (z. B. 2× A4 auf A3): Seite in zwei Hälften teilen bzw. wieder zusammenfügen
function stJoin(P){const sib=NT.pages.find(Q=>Q!==P&&Q.d===P.d&&Q.i===P.i);if(sib)NT.pages.splice(NT.pages.indexOf(sib),1);delete P.hx}
async function stSplit(ix){let P=NT.pages[ix];if(!P)return;const join=!!P.hx;if(join&&P.hx[0]>.01)P=NT.pages.find(Q=>Q.d===P.d&&Q.i===P.i&&Q.hx&&Q.hx[0]<.01)||P;
 await work(join?'Seite wird zusammengefügt und neu gelesen …':'Seite wird geteilt und neu gelesen …',async()=>{await needLib('ocr');
  if(join){stJoin(P);P.split=false;await analyzePage(P,0,P.fix||0)}
  else{const page=await NT.docs[P.d].pdf.getPage(P.i);delete P.split;await ntHalve(P,await gutter(page,P.rot)||.5,0,NT.pages)}
  P.cutMode='auto';resolveDoc(P.d);rebuild()});ED.dirty=true;render();reBig()}
// Drehen: Bild sofort drehen, Texterkennung erst, wenn nicht mehr weitergedreht wird (mehrmals tippen = 180°, 270°)
const rotUrl=(src,deg)=>new Promise(ok=>{if(!src)return ok(src);const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),q=deg%180;c.width=q?im.height:im.width;c.height=q?im.width:im.height;
 const g=c.getContext('2d');g.translate(c.width/2,c.height/2);g.rotate(deg*Math.PI/180);g.drawImage(im,-im.width/2,-im.height/2);ok(c.toDataURL('image/jpeg',.85))};im.onerror=()=>ok(src);im.src=src});
async function stTurn(ix){const P=NT.pages[ix];if(P.hx)return stTurnNow(ix);
 P.vfix=((P.vfix??P.fix??0)+90)%360;P.trun=P.trun||1;
 for(const k of['th','mid','big'])if(P[k])P[k]=await rotUrl(P[k],90);[P.w,P.h]=[P.h,P.w];render();reBig();
 clearTimeout(P.tt);P.tt=setTimeout(()=>{P.tp=turnRun(P)},600)}
async function turnRun(P){if(P.tbusy)return P.tp;P.tbusy=true;
 try{await needLib('ocr');while((P.fix||0)!==P.vfix){const f=P.vfix;await analyzePage(P,0,f);
   // während des Lesens weitergedreht: neue Bilder gleich nachdrehen
   if(P.vfix!==f){const d=(P.vfix-f+360)%360;for(const k of['th','mid'])if(P[k])P[k]=await rotUrl(P[k],d);if(d%180)[P.w,P.h]=[P.h,P.w]}}
  P.cutMode='auto';resolveDoc(P.d);rebuild();ED.dirty=true}
 catch(e){toast('Seite konnte nicht neu gelesen werden',1)}
 finally{P.tbusy=false;P.trun=0;P.tp=null;delete P.vfix}
 if(ED){render();reBig()}}
async function stTurnNow(ix){const P=NT.pages[ix];if(P.hx)stJoin(P);await work(`Seite ${P.i} wird gedreht und neu gelesen …`,async()=>{await needLib('ocr');await analyzePage(P,0,((P.fix||0)+90)%360);P.cutMode='auto';resolveDoc(P.d);rebuild()});ED.dirty=true;render();reBig()}

// Ansicht «stimmen» = Editor; ohne laufende Bearbeitung zurück zur Stückseite
VIEWS.stimmen=()=>{const x=S.sel&&byId(S.sel);if(x&&S.st==='edit'&&ED&&NT&&ED.id===x.id)return stEditor(x);S.view='pieces';S.st=null;S.tab='noten';return VIEWS.pieces()};
Object.assign(A,{
 stNew(){return stStart(byId(S.sel),true)},
 stEdit(){return stStart(byId(S.sel),false)},
 async stCancel(){if(stDirty()&&!await sure('Zuteilung verwerfen?','Die Zuteilung der Stimmen ist noch nicht gespeichert.','Verwerfen'))return;const ret=ED&&ED.ret;stLeave();stBackTo(ret);render()},
 stFilt(v){ED.filt=v;render()},
 stDup(v){ED.dup=v;render();reBig()},
 stRm(v){const i=v.lastIndexOf('|'),sg=v.slice(0,i),ix=v.slice(i+1);if(ix==='n'){ED.dup=null;render();return reBig()}const R=regOf(sg),cur=R&&R.items?R.items.map(o=>({...o})):[];cur.splice(+ix,1);stSet(sg,cur)},
 stSplit(v){return stSplit(+v)},
 stFit(v){const[ix,k]=v.split('|'),P=NT.pages[+ix];if(!P)return;if(P[k])delete P[k];else P[k]=1;rebuild();ED.dirty=true;render();reBig()},
 stCut(v){const P=NT.pages[+v];P.cutMode=P.cuts.length?'none':'force';resolveDoc(P.d);rebuild();ED.dirty=true;render();reBig()},
 stTurn(v){return stTurn(+v)},
 stBig(v){return stBig(+v)},
 stBigN(v){return stBig(ED.big+ +v)},
 stNext(){if(ED.big==null)return;if(ED.big>=NT.pages.length-1){$('#dlg').close();const n=NT.pages.filter(P=>pNone(P)).length;toast(n?`Alle Seiten angesehen, ${pl(n,'Seite','Seiten')} ohne Stimme`:'Alle Seiten angesehen. Jetzt speichern.',!!n);return}return stBig(ED.big+1)},
 stGo(v){return stBig(+v)},
 async stSave(){const pend=NT.pages.filter(P=>P.trun);if(pend.length){await work('Gedrehte Seiten werden gelesen …',async()=>{for(const P of pend){clearTimeout(P.tt);await(P.tp||(P.tp=turnRun(P)))}});if(!ED)return}
  if($('#dlg').open)$('#dlg').close();   // aus der Grossansicht gespeichert
  const x=byId(ED.id),mk=$('#stmk')?$('#stmk').checked:ED.mk,j=ntSerialize(),vs=j.voices;if(!x)return;
  if(!vs.length)return toast('Es ist noch keine Stimme zugeteilt',1);
  // alle Seiten zugeordnet? Seiten ohne Stimme kommen in kein Stimmen-PDF
  const nx=NT.pages.filter(pNone);
  if(nx.length&&!await ask('Nicht alle Seiten zugeordnet',`${nx.length===1?'Diese Seite gehört':'Diese Seiten gehören'} zu keiner Stimme und ${nx.length===1?'kommt':'kommen'} in kein Stimmen-PDF:<br>${nx.slice(0,12).map(P=>'· '+esc(docShort(P))+', S. '+P.i).join('<br>')}${nx.length>12?'<br>…':''}`,[[false,'Zurück zur Zuteilung'],[true,'Trotzdem speichern','p']])){ED.filt='none';return render()}
  // hat jemand anderes die Stimmen gespeichert, seit der Editor offen ist?
  if(ED.tag!==null){const t=await work('Wird geprüft …',()=>stVer(x));if(t!==null&&t!==ED.tag){if(typeof lvFresh==='function')await lvFresh();
   const by=typeof lvBy==='function'?lvBy('s:'+x.id):'jemand anderem';if(!await ask('Stimmen gleichzeitig geändert',`Die Stimmen von «${esc(m(x).title)}» wurden von ${esc(by)} gespeichert, während du sie bearbeitet hast. Speicherst du deine Zuteilung, ersetzt sie die andere.`,[[false,'Zurück zur Zuteilung'],[true,'Meine speichern','p']]))return;ED.tag=t}}
  let old=[];await work('Stimmen werden gespeichert …',async()=>{prog('Erkennung wird gespeichert …',.02);x.sj=await put(x.dir,STF,new Blob([JSON.stringify(j)],{type:'application/json'}));if(ED&&ED.tag!==null)ED.tag=await stVer(x);   // eigene Fassung: ein zweiter Versuch darf nicht als fremde Änderung gelten
   if(typeof bgDrop==='function')await bgDrop(x);
   if(mk){const by=Object.fromEntries(NT.docs.map(d=>[d.n,d.bytes]));old=await writeVoices(x,vs,async f=>by[f],(t,f)=>prog(t,.05+.95*f))}});
  S.M.pieces[x.id]={...m(x),st:{d:j.d,v:vs.map(v=>v.k),pdf:mk?1:0,f:j.files.map(f=>[f.n,f.mod]),...(nx.length?{x:nx.length}:{})}};stLearn();lgS(saveM(),x,`Stimmen gespeichert: ${pl(vs.length,'Stimme','Stimmen')}`+(mk?' mit Einzel-PDFs':''));
  ED.dirty=false;const ret=ED.ret;stLeave();SJ=null;if(typeof PJ!=='undefined')PJ.delete(x.id);stBackTo(ret);render();toast(`${pl(vs.length,'Stimme','Stimmen')} gespeichert`);await dropOld(old);return true},
 async stMk(){const x=byId(S.sel),st=stOf(x);if(!SJ||!SJ.j)return;let old=[];
  await work('Einzel-PDFs werden erstellt …',async()=>{old=await writeVoices(x,SJ.j.voices,srcOfX(x),(t,f)=>prog(t,f))});
  S.M.pieces[x.id]={...m(x),st:{...st,pdf:1}};lgS(saveM(),x,'Einzel-PDFs erstellt');SJ=null;render();toast('Einzel-PDFs erstellt');await dropOld(old)},
 async stView(i){const x=byId(S.sel),f=await work('Stimme wird vorbereitet …',()=>voiceFile(x,i));return A.showPdf(f.name,{getFile:async()=>f})},
 async stDl(i){const x=byId(S.sel),f=await work('Stimme wird vorbereitet …',()=>voiceFile(x,i)),a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},30000)},
 nstf(v){S.nst=S.nst===v?'':v;render()},
});
SAFE.add('nstf');SAFE.add('stFilt');SAFE.add('stGo');SAFE.add('stNext');SAFE.add('stBigN');

// Stimmen-Auswahl: statt der kurzen Liste des Browsers eine grosse Auswahl in Spalten, so gross wie der Bildschirm erlaubt
// (Tastatur bleibt wie gewohnt; auf kleinen Bildschirmen die normale Liste)
document.addEventListener('mousedown',e=>{const sel=e.target.closest&&e.target.closest('select[data-str]');if(!sel||e.button||innerWidth<700)return;e.preventDefault();sel.focus();stPick(sel)});
function stPick(sel){document.querySelector('.stpick')?.remove();const box=document.createElement('div');box.className='stpick';box.setAttribute('role','listbox');
 const opt=o=>`<button type="button" class="${o.selected?'on':''}" data-pv="${esc(o.value)}" role="option" aria-selected="${o.selected}">${esc(o.textContent)}</button>`;
 const top=[],groups=[];for(const c of sel.children){if(c.tagName==='OPTGROUP')groups.push(`<div class="grp"><h5>${esc(c.label)}</h5>${[...c.children].map(opt).join('')}</div>`);else top.push(opt(c))}
 box.innerHTML=`<div class="top">${top.join('')}</div><div class="cols">${groups.join('')}</div>`;
 (sel.closest('dialog')||document.body).appendChild(box);
 const r=sel.getBoundingClientRect(),W=innerWidth,H=innerHeight;box.style.maxWidth=Math.min(W-24,1100)+'px';box.style.maxHeight=(H-24)+'px';
 const bw=box.offsetWidth,bh=box.offsetHeight;box.style.left=Math.max(12,Math.min(r.left,W-bw-12))+'px';box.style.top=Math.max(12,Math.min(r.bottom+4,H-bh-12))+'px';
 box.querySelector('.on')?.focus();
 const close=()=>{box.remove();document.removeEventListener('mousedown',out,true);document.removeEventListener('keydown',key,true)};
 const out=ev=>{if(!box.contains(ev.target)){close()}};const key=ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();close();sel.focus()}};
 setTimeout(()=>{document.addEventListener('mousedown',out,true);document.addEventListener('keydown',key,true)});
 box.onclick=ev=>{const b=ev.target.closest('[data-pv]');if(!b)return;close();if(sel.value!==b.dataset.pv){sel.value=b.dataset.pv;sel.dispatchEvent(new Event('change',{bubbles:true}))}}}

// Schnittlinie verschieben (Grossansicht): waagrecht = Stimmen oben/unten (z. B. 2× A5 auf A4), senkrecht = linke/rechte Hälfte
document.addEventListener('pointerdown',e=>{const ln=e.target.closest&&e.target.closest('.stbig .drag');if(!ln||!NT||!ED||ED.big==null)return;e.preventDefault();
 const P=NT.pages[ED.big],v=ln.classList.contains('vcut'),box=(v?ln.closest('.sheet'):ln.parentElement).getBoundingClientRect(),cl=x=>Math.max(.05,Math.min(.95,x));let pos=null;
 ln.setPointerCapture(e.pointerId);ln.classList.add('on');
 const mv=ev=>{pos=cl(v?(ev.clientX-box.left)/box.width:(ev.clientY-box.top)/box.height);ln.style[v?'left':'top']=pos*100+'%'};
 const up=async()=>{ln.removeEventListener('pointermove',mv);ln.removeEventListener('pointerup',up);ln.removeEventListener('pointercancel',up);ln.classList.remove('on');if(pos===null)return;
  if(v)await stMoveSplit(P,pos);else stMoveCut(P,+ln.dataset.ci,pos)};
 ln.addEventListener('pointermove',mv);ln.addEventListener('pointerup',up);ln.addEventListener('pointercancel',up)});
// Zuteilungen von Hand gehören zum Bereich (Schlüssel mit seiner Lage): beim Verschieben mitnehmen
const ovrMove=(a,b)=>{if(a===b)return;const o=NT.ovr.get(a);if(o){NT.ovr.delete(a);NT.ovr.set(b,o)}};
function stMoveCut(P,k,y){const old=P.cuts.slice(),cs=old.slice();cs[k]=y;cs.sort((a,b)=>a-b);if(cs.some((c,i)=>i&&c-cs[i-1]<.05))return reBig();
 const y0s=[0,...old].map(y=>sigR(P,y)),n0=[0,...cs].map(y=>sigR(P,y)),tmp=y0s.map(k=>NT.ovr.get(k));y0s.forEach(k=>NT.ovr.delete(k));tmp.forEach((o,i)=>{if(o)NT.ovr.set(n0[i],o)});
 P.cutMode='manual';P.mcuts=cs;resolveDoc(P.d);rebuild();ED.dirty=true;render();reBig()}
async function stMoveSplit(P,s){const L=P.hx[0]<.01?P:NT.pages.find(Q=>Q.d===P.d&&Q.i===P.i&&Q.hx&&Q.hx[0]<.01),R=NT.pages.find(Q=>Q.d===P.d&&Q.i===P.i&&Q.hx&&Q.hx[0]>=.01);if(!L||!R)return;
 const keys=[...NT.ovr.keys()].filter(k=>k.startsWith(NT.docs[R.d].n+':'+R.i+':')&&k.endsWith(':'+R.hx[0].toFixed(3)));
 await work('Teilung wird verschoben und neu gelesen …',async()=>{await needLib('ocr');for(const k of keys)ovrMove(k,k.slice(0,-R.hx[0].toFixed(3).length)+s.toFixed(3));
  L.hx=[0,s];R.hx=[s,1];for(const Q of[L,R]){Q.big=null;Q.cutMode=Q.cutMode==='manual'?'auto':Q.cutMode;await analyzePage(Q,0,Q.fix||0)}resolveDoc(L.d);rebuild()});ED.dirty=true;render();reBig()}
