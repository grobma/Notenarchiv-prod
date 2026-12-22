// Modul Druck (Druckzentrale): Stimmen aus einem Konzert oder aus einzelnen Stücken zu einem Druck-PDF zusammenstellen.
// Zwei Arten: «Bestimmte Stimmen» (z. B. meine Euphonium-Stimmen vom ganzen Konzert) und «Alle Stimmen» gemäss Besetzung
// mit Anzahl pro Stimme (Standard: Feld c in der Besetzung). Grundlage ist die Stimmen-Erkennung (_stimmen.json);
// die PDFs entstehen im Browser mit ntPrint (js/core/noten.js).
const DRK='na_druck';
const drLoad=()=>{try{return JSON.parse(localStorage.getItem(DRK)||'{}')}catch{return{}}};
const drKeep=()=>{try{localStorage.setItem(DRK,JSON.stringify({mode:DR.mode,vs:DR.vs,vn:DR.vn,paper:DR.paper,two:DR.two,fit:DR.fit,pv:2,sort:DR.sort,duplex:DR.duplex,grow:DR.grow,raw:DR.raw}))}catch{}};
// DR: Druckauftrag. src: 'c' Konzert | 'p' Stücke; ids: Stücke in Reihenfolge; mode: 'sel' | 'all'; vs: gewählte Stimmen;
// vn: Anzahl pro gewählte Stimme; cnt: Anzahl pro Stimme (Alle Stimmen); off: abgewählte Zellen «Stück|Stimme»; out: fertiges PDF
let DR=null;
function drInit(){const k=drLoad();DR={src:'c',cid:'',ids:[],mode:k.mode||'sel',vs:k.vs||[],vn:k.vn||{},cnt:null,off:new Set(),paper:k.pv===2&&k.paper||'auto',two:!!k.two,fit:!!k.fit,sort:k.sort||'voice',duplex:!!k.duplex,grow:k.grow!==false,raw:k.raw||'skip',q:'',out:null}}
const drCnt=()=>{if(!DR.cnt)DR.cnt=Object.fromEntries(besVoices().map(v=>[v.k,v.c!=null?v.c:1]));return DR.cnt};
// Stücke des Auftrags (Konzert: Programmreihenfolge; Einträge ohne Stück im Archiv werden gezählt)
function drPieces(){if(DR.src==='c'){const c=S.C.find(k=>k.name===DR.cid);if(!c)return{xs:[],lost:0};const xs=[];let lost=0;for(const i of c.items){const x=byId(srcOf(c,i));if(x)xs.push(x);else lost++}return{xs,lost}}
 return{xs:DR.ids.map(byId).filter(Boolean),lost:0}}
// Erkennung pro Stück laden (_stimmen.json); PJ: id → {voices} | {err}
const PJ=new Map();let pjRun=false;
const pjOk=x=>PJ.has(x.id)&&PJ.get(x.id).d===stOf(x).d;   // geladen und nicht veraltet (Datum der Erkennung)
async function drFetch(xs){if(pjRun)return;const need=xs.filter(x=>stOf(x)&&x.dir&&!pjOk(x));if(!need.length)return;pjRun=true;
 try{for(const x of need){try{const h=await x.dir.getFileHandle(STF);PJ.set(x.id,{d:stOf(x).d,voices:JSON.parse(await(await h.getFile()).text()).voices||[]})}catch(e){PJ.set(x.id,{d:stOf(x).d,err:'Erkennung nicht lesbar'})}}}
 finally{pjRun=false}if(S.view==='druck')render()}
// Stimmen eines Stücks zu einem Schlüssel (Percussion 1 und 2 gehören beide zu «Percussion»)
const drVoices=(x,k)=>{const j=PJ.get(x.id);return j&&j.voices?j.voices.filter(v=>vBase(v.k)===k):[]};
const drState=x=>!stOf(x)?'none':!pjOk(x)?'load':PJ.get(x.id).err?'err':'ok';
// Druckaufträge: [{x, k, v, copy}] in Druckreihenfolge
function drJobs(){const{xs}=drPieces(),out=[],keys=DR.mode==='sel'?DR.vs:besVoices().map(v=>v.k).filter(k=>(drCnt()[k]||0)>0),n=k=>DR.mode==='sel'?(DR.vn[k]||1):drCnt()[k]||0;
 const on=(x,k)=>DR.mode!=='sel'||!DR.off.has(x.id+'|'+k);
 if(DR.sort==='voice'){for(const k of keys)for(let c=0;c<n(k);c++)for(const x of xs)if(on(x,k))for(const v of drVoices(x,k))out.push({x,k,v})}
 else for(const x of xs)for(const k of keys)if(on(x,k))for(const v of drVoices(x,k))for(let c=0;c<n(k);c++)out.push({x,k,v});
 return out}
// Original-PDFs von Stücken ohne Erkennung (nur «Alle Stimmen», Option «ganze PDFs einmal drucken»)
const drRaw=()=>DR.mode==='all'&&DR.raw==='pdf'?drPieces().xs.filter(x=>!stOf(x)&&x.pdfs.length):[];

/* ---------- Ansicht ---------- */
const seg=(a,cur,opts)=>`<div class="seg" role="radiogroup">${opts.map(([v,l])=>`<button role="radio" aria-checked="${cur===v}" class="${cur===v?'on':''}" data-a="${a}" data-v="${v}">${l}</button>`).join('')}</div>`;
const stTag=x=>({none:`<button class="b sm" data-a="drRec" data-v="${esc(x.id)}" title="Stimmen dieses Stücks jetzt erkennen">Stimmen erkennen</button>`,load:'<span class="mu">lädt …</span>',err:'<span class="tg">Fehler</span>'})[drState(x)]||'';
function druck(){if(!DR)drInit();const{xs,lost}=drPieces();drFetch(xs);
 if(DR.src==='c'&&!DR.cid){const up=[...S.C].sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));const t=new Date().toLocaleDateString('sv-SE'),nx=up.find(c=>c.date&&c.date>=t)||up[0];if(nx)DR.cid=nx.name}
 const src=`<div class="pan"><h3>1. Stücke</h3>${seg('drSrc',DR.src,[['c','Konzert'],['p','Einzelne Stücke']])}
  ${DR.src==='c'?(S.C.length?`<select id="drc" class="mt8" aria-label="Konzert">${S.C.map(c=>`<option value="${esc(c.name)}"${c.name===DR.cid?' selected':''}>${esc(c.name)}${c.date?' · '+fmt(c.date):''}</option>`).join('')}</select>
   <p class="mu mt8">${pl(xs.length,'Stück','Stücke')} in Programmreihenfolge${lost?` · ${pl(lost,'Eintrag','Einträge')} ohne Stück im Archiv`:''}</p>`:'<p class="mu mt8">Noch kein Konzert angelegt.</p>')
  :`<div class="sb mt8"><input id="drq" placeholder="Stück suchen und hinzufügen …" value="${esc(DR.q)}" autocomplete="off" aria-label="Stück suchen"></div>
   ${DR.q?`<div class="drhits">${S.data.filter(x=>!DR.ids.includes(x.id)&&hits(DR.q)(`${m(x).title} ${m(x).composer} ${m(x).arranger}`)).slice(0,8).map(x=>`<button class="it" data-a="drAdd" data-v="${esc(x.id)}"><span>${esc(m(x).title)}<small>${esc(nice(x.g))}</small></span><b>+</b></button>`).join('')||'<p class="mu">Nichts gefunden.</p>'}</div>`:''}
   <div class="mt8">${xs.map((x,i)=>`<div class="it"><span>${i+1}. ${esc(m(x).title)} ${stTag(x)}</span><span class="row nw"><button class="mini" data-a="drMv" data-v="${i},-1" aria-label="Nach oben">↑</button><button class="mini" data-a="drMv" data-v="${i},1" aria-label="Nach unten">↓</button><button class="mini" data-a="drRm" data-v="${i}" aria-label="Entfernen">${IC.rm}</button></span></div>`).join('')||'<p class="mu">Noch keine Stücke gewählt.</p>'}</div>`}</div>`;
 const what=`<div class="pan"><h3>2. Was drucken</h3>${seg('drMode',DR.mode,[['sel','Bestimmte Stimmen'],['all','Alle Stimmen']])}${DR.mode==='sel'?drSel(xs):drAll(xs)}</div>`;
 const lay=`<div class="pan"><h3>3. Darstellung</h3><div class="two"><label>Papier<select data-drf="paper">${[['auto','Automatisch: A4, Karten A5, A3 bleibt A3'],['A4','A4'],['A5','A5'],['A3','A3']].map(([v,l])=>`<option value="${v}"${DR.paper===v?' selected':''}>${l}</option>`).join('')}</select></label>
  <label>Sortierung<select data-drf="sort"><option value="voice"${DR.sort==='voice'?' selected':''}>nach Stimme (Mappen)</option><option value="piece"${DR.sort==='piece'?' selected':''}>nach Stück</option></select></label></div>
  <p class="mu mb6">Die Seiten bleiben, wie sie sind, und werden nur auf das Papier eingepasst, hoch oder quer wie die Seite.${DR.paper==='auto'?' Halbe Seiten und A5-Seiten kommen auf A5, A3-Seiten bleiben A3, alles andere kommt auf A4.':''}</p>
  <p class="mu mb6">${DR.sort==='voice'?'Pro Stimme alle Stücke hintereinander, so oft wie die Anzahl.':'Pro Stück alle Stimmen, dann das nächste Stück.'}</p>
  ${DR.paper==='auto'||DR.paper==='A5'?`<label class="ck"><input type="checkbox" data-drf="two"${DR.two?' checked':''}> 2 A5-Seiten auf ein A4-Blatt, mit Schnittlinie</label>`:''}
  <label class="ck"><input type="checkbox" data-drf="duplex"${DR.duplex?' checked':''}> Doppelseitig: jede Stimme beginnt auf einer Vorderseite</label>
  <label class="ck"><input type="checkbox" data-drf="fit"${DR.fit?' checked':''}> Alle Seiten gerade stellen und weisse Ränder wegschneiden (sonst nur Seiten, bei denen das in der Zuteilung gewählt ist)</label>
  <label class="ck"><input type="checkbox" data-drf="grow"${DR.grow?' checked':''}> Kleine Stimmen (z. B. A5) auf das Papier vergrössern</label></div>`;
 return`<div class="bar"><h1>Druck</h1></div><div class="drg"><div class="f1">${src}${what}${lay}</div>${drSum(xs)}</div>`}
function drSel(xs){const ks=DR.vs.filter(k=>besVoices().some(v=>v.k===k));
 return`<p class="mu mt8 mb6">Zum Beispiel die eigene Stimme für ein ganzes Konzert.</p>
 ${ks.length?`<div class="drvs">${ks.map(k=>`<div class="it"><span><b>${esc(vName(k))}</b></span><label class="row nw drn">Anzahl <input type="number" min="1" max="20" data-drn="${esc(k)}" value="${DR.vn[k]||1}" aria-label="Anzahl ${esc(vName(k))}"></label><button class="mini" data-a="drVr" data-v="${esc(k)}" title="Stimme entfernen" aria-label="${esc(vName(k))} entfernen">${IC.rm}</button></div>`).join('')}</div>`:''}
 <select id="drv" class="wa mt8" aria-label="Stimme hinzufügen"><option value="">${ks.length?'Stimme hinzufügen …':'Stimme wählen …'}</option>${bes().map(g=>`<optgroup label="${esc(g.g)}">${g.v.filter(v=>!ks.includes(v.k)).map(v=>`<option value="${esc(v.k)}">${esc(v.n)}</option>`).join('')}</optgroup>`).join('')}</select>
 ${ks.length&&xs.length?`<div class="tw mt8"><table class="drt"><thead><tr><th>Stück</th>${ks.map(k=>`<th>${esc(vName(k))}</th>`).join('')}</tr></thead><tbody>${xs.map(x=>`<tr><td>${esc(m(x).title)}</td>${ks.map(k=>{const s=drState(x);if(s!=='ok')return`<td>${stTag(x)}</td>`;const n=drVoices(x,k).length,key=x.id+'|'+k;
  return`<td>${n?`<label class="ck"><input type="checkbox" data-drc="${esc(key)}"${DR.off.has(key)?'':' checked'}>${n>1?` ${n} Stimmen`:''}</label>`:'<span class="mu">fehlt</span>'}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`:''}`}
function drAll(xs){const c=drCnt(),miss=new Map();
 for(const x of xs)if(drState(x)==='ok')for(const v of besVoices())if((c[v.k]||0)>0&&!drVoices(x,v.k).length){if(!miss.has(v.k))miss.set(v.k,[]);miss.get(v.k).push(m(x).title)}
 const none=xs.filter(x=>drState(x)==='none');
 return`<div class="row mt8 mb6"><button class="b sm" data-a="drCset" data-v="std">Standard</button><button class="b sm" data-a="drCset" data-v="plus">Alle +1 Reserve</button><button class="b sm" data-a="drCset" data-v="one">Alle auf 1</button><button class="b sm" data-a="drCset" data-v="zero">Alle auf 0</button></div>
 <div class="drcnt">${bes().map(g=>`<div><h4>${esc(g.g)}</h4>${g.v.map(v=>`<div class="it"><span>${esc(v.n)}${miss.has(v.k)?`<small class="brc" title="${esc(miss.get(v.k).join(', '))}">fehlt in ${pl(miss.get(v.k).length,'Stück','Stücken')}</small>`:''}</span><input type="number" min="0" max="30" data-drk="${esc(v.k)}" value="${c[v.k]||0}" aria-label="Anzahl ${esc(v.n)}"></div>`).join('')}</div>`).join('')}</div>
 ${none.length?`<div class="warn mt8">${pl(none.length,'Stück','Stücke')} ohne erkannte Stimmen: ${none.map(x=>`${esc(m(x).title)} ${stTag(x)}`).join(', ')}<label class="mt8">Diese Stücke<select data-drf="raw"><option value="skip"${DR.raw==='skip'?' selected':''}>weglassen</option><option value="pdf"${DR.raw==='pdf'?' selected':''}>ganze Original-PDFs einmal drucken</option></select></label></div>`:''}`}
function drSum(xs){const jobs=drJobs(),raw=drRaw(),pages=jobs.reduce((t,j)=>t+j.v.parts.length,0),load=xs.some(x=>drState(x)==='load'),none=xs.filter(x=>drState(x)==='none').length;
 const ks=DR.mode==='sel'?DR.vs:[],mis=DR.mode==='sel'?ks.flatMap(k=>xs.filter(x=>drState(x)==='ok'&&!drVoices(x,k).length).map(x=>`${vName(k)}: ${m(x).title}`)):[];
 return`<aside class="pan drsum"><h3>Übersicht</h3>
 <div class="it"><span>Stücke</span><b>${xs.length}</b></div><div class="it"><span>Stimmen-Ausdrucke</span><b>${jobs.length}</b></div><div class="it"><span>Seiten</span><b>${pages}${raw.length?' + Original-PDFs':''}${DR.duplex?' (+ Leerseiten)':''}</b></div><div class="it"><span>Papier</span><b>${DR.paper==='auto'?'A4/A5':DR.paper}${DR.two&&(DR.paper==='auto'||DR.paper==='A5')?', 2 A5 auf A4':''}${DR.duplex?', doppelseitig':''}</b></div>
 ${load?'<p class="mu mt8">Stimmen werden geladen …</p>':''}
 ${none&&DR.mode==='sel'?`<div class="warn mt8">${pl(none,'Stück','Stücke')} ohne erkannte Stimmen ${none===1?'wird':'werden'} nicht gedruckt:<br>${xs.filter(x=>drState(x)==='none').map(x=>`${esc(m(x).title)} ${stTag(x)}`).join('<br>')}</div>`:''}
 ${mis.length?`<div class="warn mt8"><b>Fehlt</b><br>${mis.slice(0,10).map(esc).join('<br>')}${mis.length>10?'<br>…':''}</div>`:''}
 <button class="b p mt" data-a="drMake"${(!jobs.length&&!raw.length)||load?' disabled':''}>PDF erstellen</button>
 ${DR.out?`<div class="drout mt"><b>${esc(DR.out.name)}</b><small class="mu">${pl(DR.out.pages,'Seite','Seiten')} · ${(DR.out.file.size/1048576).toFixed(1)} MB</small>${DR.out.small.length?`<p class="wl">⚠ Stark verkleinert (unter 70 %): ${esc(DR.out.small.slice(0,5).join(', '))}${DR.out.small.length>5?' …':''}</p>`:''}<div class="row mt8"><button class="b" data-a="drView">Ansehen</button><button class="b p" data-a="drDl">Herunterladen</button></div></div>`:''}</aside>`}

/* ---------- Eingaben ---------- */
const drChg=()=>{DR.out=null;drKeep();render()};
document.addEventListener('change',e=>{if(S.view!=='druck'||!DR)return;const t=e.target;
 if(t.id==='drc'){DR.cid=t.value;DR.off.clear();return drChg()}
 if(t.id==='drv'){if(t.value&&!DR.vs.includes(t.value))DR.vs.push(t.value);return drChg()}
 if(t.dataset.drn!=null){DR.vn[t.dataset.drn]=Math.max(1,Math.min(20,+t.value||1));return drChg()}
 if(t.dataset.drf){const f=t.dataset.drf;DR[f]=t.type==='checkbox'?t.checked:t.value;return drChg()}
 if(t.dataset.drk!=null){drCnt()[t.dataset.drk]=Math.max(0,Math.min(30,+t.value||0));DR.out=null;return render()}
 if(t.dataset.drc!=null){const k=t.dataset.drc;if(t.checked)DR.off.delete(k);else DR.off.add(k);DR.out=null;return render()}});
document.addEventListener('input',e=>{if(e.target.id!=='drq'||!DR)return;DR.q=e.target.value;render();const i=$('#drq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}});
// Dateiname des Druck-PDFs
function drName(){const c=DR.src==='c'?DR.cid:'Auswahl',w=DR.mode==='sel'?DR.vs.map(vName).join(', '):'Alle Stimmen';return`Druck_${fname(c)||'Auswahl'}_${fname(w)||'Stimmen'}.pdf`}

VIEWS.druck=druck;
NAV.push({view:'druck',label:'Druck'});
Object.assign(A,{
 drSrc(v){DR.src=v;DR.off.clear();DR.out=null;render()},
 drMode(v){DR.mode=v;drChg()},
 drAdd(id){DR.ids.push(id);DR.q='';DR.out=null;render();const i=$('#drq');if(i)i.focus()},
 drRm(i){DR.ids.splice(+i,1);DR.out=null;render()},
 drMv(v){const[i,d]=v.split(',').map(Number),j=i+d;if(j<0||j>=DR.ids.length)return;[DR.ids[i],DR.ids[j]]=[DR.ids[j],DR.ids[i]];DR.out=null;render()},
 drVr(k){DR.vs=DR.vs.filter(x=>x!==k);delete DR.vn[k];drChg()},
 // Stimmen eines Stücks direkt erkennen; nach Speichern oder Abbrechen zurück zum Druck
 async drRec(id){const x=byId(id);if(!x)return;S.sel=id;await stStart(x,true);if(ED&&ED.id===id)ED.ret='druck';else{S.sel=null;S.view='druck';render()}},
 drCset(v){const c=drCnt();for(const b of besVoices())c[b.k]=v==='std'?(b.c!=null?b.c:1):v==='plus'?(c[b.k]||0)+1:v==='one'?1:0;DR.out=null;render()},
 // Druck öffnen mit einem Stück oder einem Konzert
 drPiece(id){if(!DR)drInit();DR.src='p';DR.ids=[id];DR.off.clear();DR.out=null;S.view='druck';S.sel=null;render()},
 drConc(){if(!DR)drInit();DR.src='c';DR.cid=S.cid;DR.off.clear();DR.out=null;S.view='druck';render()},
 async drMake(){const jobs=drJobs(),raw=drRaw();if(!jobs.length&&!raw.length)return toast('Es ist nichts zum Drucken ausgewählt',1);
  const srcs=new Map(),srcOf2=x=>srcs.get(x.id)||(srcs.set(x.id,srcOfX(x)),srcs.get(x.id));
  const r=await work('Druck-PDF wird erstellt …',async()=>{await needLib('pdflib');
   const list=jobs.map(j=>({parts:j.v.parts,src:srcOf2(j.x),key:j.x.id,label:`${m(j.x).title} – ${j.v.n}`}));
   // ganze Original-PDFs: jede Seite als eigener Teil
   for(const x of raw)for(const f of x.pdfs){const src=srcOf2(x),d=await PDFLib.PDFDocument.load(await src(f.n),{ignoreEncryption:true});list.push({parts:d.getPages().map((p,i)=>({f:f.n,i:i+1,r:(p.getRotation().angle||0)%360,y0:0,y1:1})),src,key:x.id,label:`${m(x).title} – ${f.n}`})}
   return ntPrint(list,{paper:DR.paper,two:DR.two,fit:DR.fit,duplex:DR.duplex,grow:DR.grow},(t,f)=>prog(t,f))});
  const name=drName();DR.out={name,pages:r.pages,small:r.small,file:new File([r.bytes],name,{type:'application/pdf'})};render();toast(`Druck-PDF mit ${pl(r.pages,'Seite','Seiten')} erstellt`)},
 drView(){if(DR.out)return A.showPdf(DR.out.name,{getFile:async()=>DR.out.file})},
 drDl(){if(!DR.out)return;const a=document.createElement('a');a.href=URL.createObjectURL(DR.out.file);a.download=DR.out.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},30000)},
});
SAFE.add('drSrc');SAFE.add('drMode');SAFE.add('drAdd');SAFE.add('drRm');SAFE.add('drMv');SAFE.add('drVr');SAFE.add('drCset');SAFE.add('drView');SAFE.add('drDl');
