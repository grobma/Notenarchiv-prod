// Modul Mappen: Konzertmappen für die Mitglieder im Konzertordner, Unterordner «Mappen», und die Mitgliederseite.
// Pro Stimme eine PDF mit dem ganzen Programm («Cornet 1 – Konzertname.pdf») und ein Ordner mit den Stücken einzeln
// («Cornet 1/01 - Titel.pdf»), druckfertig mit ntPrint (noten.js).
// Für jede dieser PDFs erstellt die App einen Freigabelink «Nur ansehen, jeder mit dem Link» (Graph createLink). Die Dateien
// werden beim Aktualisieren überschrieben statt neu angelegt, so bleiben die Links gleich. Alle Links der Konzerte kommen als
// Linkliste mitglieder.json in ein GitHub-Repository (Token nur im Browser des Verwalters); die Mitgliederseite
// (mitglieder.html, js/mitglieder.js) liest sie ohne Anmeldung.
// Gespeichert in _notenarchiv.json: concerts[name].mp = {d: erstellt (ISO), sig: Prüfsumme, o: {paper, grow}, n: Stimmen,
// skip: [Titel ohne PDFs], l: {Stimme: [Link ganze Mappe, [[Nr, Titel, Link], …]]}, og: [[Nr, Titel, [[Datei, Link], …]], …] =
// Stücke ohne Stimmen-Erkennung mit ihren ganzen Original-PDFs (Kopie in «Mappen/Originale/NN - Titel/»)}; cfg.ml = Ordnerlink auf
// «Aktuelle Literatur» (automatisch beim Veröffentlichen); cfg.mg = {repo, t: zuletzt veröffentlicht (ISO), tk: GitHub-Token}. Der Token liegt im Archiv,
// damit jeder Verwalter-Browser veröffentlichen kann (Mitglieder sehen _notenarchiv.json nicht; Token nur für dieses Repository).
// Darstellung wie die Einzel-PDFs der Stimmen-Erkennung (ntPdf): A4, Karten A5, nicht vergrössert
const MPOPT={paper:'auto',grow:false};
const MPD='Mappen',GHK='na_gh';
// Testumgebung: eigene Linkliste, damit Tests die echte Mitgliederseite nicht überschreiben (ausser es ist der Produktions-Ordner verbunden)
const mgTest=()=>DEV&&!S.echt,mgFile=()=>mgTest()?MGFD:MGFP;
const mpOf=c=>(S.M.concerts[c.name]||{}).mp||null;
const mpLink=()=>(S.M.cfg&&S.M.cfg.ml)||'';
const mgCfg=()=>(S.M.cfg&&S.M.cfg.mg)||{};
const mgRepo=()=>mgCfg().repo||MG_REPO;
const ghTok=()=>{if(mgCfg().tk)return mgCfg().tk;try{return localStorage.getItem(GHK)||''}catch{return''}};   // na_gh: Browser-Speicher aus 2.11.0
const mgSet=o=>{const g={...mgCfg(),...o};for(const k in g)if(g[k]==null)delete g[k];S.M.cfg={...(S.M.cfg||{}),mg:g}};
// Adresse der Mitgliederseite (liegt neben der App); bei einem anderen Repository als Standard mit ?r=
const mgUrl=()=>location.origin+(DEV&&S.echt?location.pathname.replace(/\/notenarchiv-dev\//i,'/Notenarchiv-prod/'):location.pathname).replace(/[^/]*$/,'')+'mitglieder.html'+(mgCfg().repo?'?r='+encodeURIComponent(mgCfg().repo):'');
// Prüfsumme über alles, was die Mappen bestimmt: Name, Programm, Besetzung, Darstellung. Neue Kopien eines Stücks im Konzert
// («Aktualisieren») erneuern die Mappen gleich selbst (mpAuto).
function mpSig(c,o){return mpH(JSON.stringify([c.name,c.items.map(base),besVoices().map(v=>v.k),o.paper,!!o.grow]))}
// Zustand: 'none' | 'ok' | 'old'
const mpState=c=>{const mp=mpOf(c);return!mp?'none':!mp.dirty&&mp.sig===mpSig(c,mp.o||{})?'ok':'old'};
const mpTouch=c=>{const mp=mpOf(c);if(mp)mp.dirty=1};
// Stücke des Konzerts in Programmreihenfolge mit Nummer: xs mit Stimmen-Erkennung, org ohne (ganze Original-PDFs),
// skip: nicht im Archiv oder ohne PDFs
function mpPieces(c){const xs=[],org=[],skip=[];c.items.forEach((i,n)=>{const x=byId(srcOf(c,i));if(!x)skip.push(base(i)+' (nicht im Archiv)');else if(stOf(x))xs.push({x,nr:n+1});else if(x.pdfs.length)org.push({x,nr:n+1});else skip.push(m(x).title+' (ohne PDF)')});return{xs,org,skip}}
// Konzert erscheint auf der Mitgliederseite: Mappen mit Links (auch vergangene Konzerte, dort als «Vergangen»)
const mgShown=c=>{const mp=mpOf(c);return!!(mp&&mp.l&&(Object.keys(mp.l).length||(mp.og&&mp.og.length)))};

/* ---------- Bereich in der Konzertansicht ---------- */
function mapPan(c){if(!c.items.length)return'';const st=mpState(c),mp=mpOf(c),{org,skip}=mpPieces(c),ln=mpLink(),pub=mgCfg().t;
 const stat=st==='none'?`<p class="mu mb10">Noch keine Mappen. Die App legt im Konzertordner den Ordner «${MPD}» an, pro Stimme eine PDF mit dem ganzen Programm und einen Ordner mit den Stücken einzeln, und stellt die Links auf die Mitgliederseite.</p>`
  :st==='old'?`<div class="warn row sp"><span>Die Mappen sind veraltet: Programm, Stimmen oder Besetzung wurden geändert.</span></div>`
  :`<p class="mu mb10">Mappen für ${pl(mp.n||0,'Stimme','Stimmen')}, erstellt am ${fmt(mp.d.slice(0,10))}${mp.o&&mp.o.paper?' · '+(mp.o.paper==='auto'?'A4/A5':mp.o.paper):''}.</p>`;
const on=mp&&!mp.l?'Für die Mitgliederseite fehlen die Links (Mappen aus einer älteren Version). Bitte «Mappen neu erstellen».':mp&&mp.l?(mgShown(c)?(pub&&pub>=mp.d?'Auf der Mitgliederseite.':'Noch nicht auf der Mitgliederseite.'+(ghTok()?'':' Dafür fehlt der GitHub-Zugang (Einstellungen).')):''):'';
 return`<div class="pan"><h3>Für Mitglieder</h3>${stat}
 ${org.length?`<p class="mu mb10">Ohne erkannte Stimmen, die Mitglieder bekommen die ganzen Original-PDFs: ${esc(org.map(o=>m(o.x).title).join(', '))}</p>`:''}
 ${skip.length?`<p class="mu mb10">Nicht in den Mappen: ${esc(skip.join(', '))}</p>`:''}
 ${on?`<p class="mu mb10">${on}</p>`:''}
 <div class="row"><button class="b" data-a="mpDlg">${st==='none'?'Mappen erstellen':st==='old'?'Mappen aktualisieren':'Mappen neu erstellen'}</button>${mp&&c.dir?'<button class="b" data-a="mpOpen">Mappen in OneDrive öffnen ↗</button>':''}${mp&&mp.l&&mgShown(c)&&ghTok()&&!(pub&&pub>=mp.d)?'<button class="b" data-a="mgPub">Mitgliederseite aktualisieren</button>':''}</div>
 <div class="it mt"><span>Mitgliederseite<small>${esc(mgUrl())}</small></span><button class="b sm" data-a="mgCopy">Link kopieren</button><button class="b sm" data-a="mgOpen">Öffnen ↗</button></div></div>`}
// Bereiche in den Einstellungen, Reiter «Mitglieder und Suche»: Mitglieder (mlPan) und GitHub-Zugang (ghPan)
const mlPan=()=>{const ln=mpLink(),g=mgCfg();return`<div class="pan"><h3>Mitgliederseite ${typeof scope==='function'?scope(1):''}</h3><p class="mu mb10">Die Mitglieder öffnen die Mitgliederseite, wählen Konzert und Stimme und drucken ihre Noten, ohne Anmeldung. Die Links zu den PDFs entstehen beim Erstellen der Mappen eines Konzerts.</p>
 <div class="it"><span>Mitgliederseite<small><a href="${esc(mgUrl())}" target="_blank" rel="noopener">${esc(mgUrl())}</a></small></span><button class="b sm" data-a="mgCopy">Link kopieren</button><button class="b sm" data-a="mgOpen">Öffnen ↗</button></div>
 <div class="it"><span>Linkliste auf GitHub<small>${esc(mgRepo())} · ${g.t?'zuletzt veröffentlicht am '+new Date(g.t).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'}):'noch nie veröffentlicht'}</small></span><button class="b sm" data-a="mgRepoDlg">Ändern</button><button class="b sm" data-a="mgPub"${ghTok()?'':' disabled title="Zuerst den GitHub-Zugang hinterlegen"'}>Jetzt veröffentlichen</button></div>
</div>`};
const ghPan=()=>{const t=ghTok();return`<div class="pan"><h3>GitHub-Zugang ${typeof scope==='function'?scope(1):''}</h3><p class="mu mb10">Damit diese App die Linkliste für die Mitgliederseite ins Repository «${esc(mgRepo())}» schreiben kann. Der Schlüssel (Fine-grained Token) wird im Archiv gespeichert und gilt für alle Verwalter und Browser. Die Mitglieder sehen ihn nicht.</p>
 <div class="it"><span>${t?'Hinterlegt: '+esc(t.slice(0,11))+'…':'<span class="mu">Kein Zugang hinterlegt</span>'}</span><button class="b sm" data-a="ghDlg">${t?'Ändern':'Hinterlegen'}</button>${t?'<button class="mini del" data-a="ghDel" title="Zugang entfernen" aria-label="Zugang entfernen">'+IC.del+'</button>':''}</div></div>`};

/* ---------- Mappen erstellen ---------- */
// Erkennung eines Stücks lesen (_stimmen.json)
async function mpVoices(x){const h=await x.dir.getFileHandle(STF);return JSON.parse(await(await h.getFile()).text()).voices||[]}
// alle Dateien und Ordner unter d: Pfad → Handle
async function mpList(d,pre='',o=new Map()){for(const[n,h]of await rest(d)){o.set(pre+n,h);if(h.kind==='directory')await mpList(h,pre+n+'/',o)}return o}
// Freigabelinks «Nur ansehen, jeder mit dem Link» für viele Dateien (20 pro Anfrage); OneDrive liefert für eine Datei immer denselben Link
async function mpLinks(hs,P){const out=new Map(),rq={type:'view',scope:'anonymous'};
 for(let i=0;i<hs.length;i+=20){const part=hs.slice(i,i+20);if(P)P(i/hs.length);
  let j=null;try{j=await gf('/$batch',{method:'POST',headers:JH,body:JSON.stringify({requests:part.map((h,k)=>({id:String(k),method:'POST',url:`/drives/${h.drive}/items/${h.id}/createLink`,headers:JH,body:rq}))})})}catch{}
  for(let k=0;k<part.length;k++){const r=j&&j.responses&&j.responses.find(q=>q.id===String(k));let u=r&&r.status<300&&r.body&&r.body.link&&r.body.link.webUrl;
   if(!u){const q=await gf(`/drives/${part[k].drive}/items/${part[k].id}/createLink`,{method:'POST',headers:JH,body:JSON.stringify(rq)});u=q&&q.link&&q.link.webUrl}
   if(!u)throw new Error('OneDrive hat für «'+part[k].name+'» keinen Freigabelink geliefert');out.set(part[k],u)}}
 return out}
const mpH=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33+s.charCodeAt(i))|0;return(h>>>0).toString(36)};
// Mappen erstellen oder aktualisieren. Grundlage ist allein die Kopie der Stücke im Konzertordner («NN - Stück» mit
// Original-PDFs, _stimmen.json und Ordner «Stimmen»); die Mitglieder werden nie ins Archiv verlinkt.
// - Stücke mit Einzel-PDFs (Ordner «Stimmen», schon druckfertig): direkt verlinkt, nichts wird gezeichnet.
// - Stücke mit Erkennung, aber ohne Einzel-PDFs: die App zeichnet die Stimmen nach «Mappen/<Stimme>/NN - Titel.pdf»;
//   unverändert gebliebene werden nicht neu gezeichnet, bei neuer Nummer nur umbenannt.
// - Stücke ohne Erkennung: Links auf die Original-PDFs im Konzertordner.
// - Die ganze Mappe einer Stimme entsteht nur neu, wenn sich ihre Stücke oder deren Reihenfolge geändert haben.
// - Freigabelinks nur für Dateien, die noch keinen haben; Links auf nicht mehr verwendete Dateien werden entfernt.
// mp.pc = {Ordnername: {s: Prüfsumme, f: {Stimme: Dateiname}}}, mp.vh = {Stimme: Prüfsumme der ganzen Mappe}, mp.lk = {Datei-ID: Link}
async function mpMake(c,o){const prev=mpOf(c)||{},ppc=prev.pc||{},pvh=prev.vh||{},plk=prev.lk||{};
 const keys=besVoices().map(v=>v.k),files=new Map(),og=[],skip=[],pc={},vh={},N=c.items.length+3;
 const md=await c.dir.getDirectoryHandle(MPD,{create:true}),old=await mpList(md),keep=new Set(),keepId=new Set(),dirs=new Map();
 const sub=async k=>{const n=fname(vName(k));keep.add(n);return dirs.get(k)||(dirs.set(k,await md.getDirectoryHandle(n,{create:true})),dirs.get(k))};
 const fs=k=>files.get(k)||(files.set(k,{all:null,s:[]}),files.get(k));   // pro Stimme: ganze Mappe und Stücke [{nr, t, h, b: Bytes, id}]
 // Hochladen läuft nebenher, bis zu 4 Dateien gleichzeitig
 const pool=new Set(),ups=[],upl=async(d,fn,bytes,set)=>{while(pool.size>=4)await Promise.race(pool);const p=put(d,fn,bytes instanceof Blob?bytes:new Blob([bytes],{type:'application/pdf'})).then(h=>{set(h);return h});const q=p.catch(()=>{}).then(()=>pool.delete(q));pool.add(q);ups.push(p);return p};
 let made=0,kept=0;
 for(let p=0;p<c.items.length;p++){const it=c.items[p],nr=p+1,bn=base(it),d=c.h[it],x=byId(srcOf(c,it)),t=x?m(x).title:bn,P=(s,f)=>prog(`${t}: ${s} (Stück ${nr} von ${c.items.length})`,(p+f)/N);
  if(!d){skip.push(t);continue}P('wird gelesen …',0);
  const kids=new Map((await rest(d)).map(([n,h])=>[n.toLowerCase(),h])),pdfs=[...kids.values()].filter(h=>h.kind==='file'&&/\.pdf$/i.test(h.name)).sort((a,b)=>a.name.localeCompare(b.name,'de'));
  let j=null;const sj=kids.get(STF.toLowerCase());if(sj&&sj.kind==='file')try{j=JSON.parse(await(await sj.getFile()).text())}catch{}
  const vs=(j&&j.voices||[]).filter(v=>v.parts&&v.parts.length);
  // ohne Erkennung: ganze Original-PDFs
  if(!vs.length){if(pdfs.length)og.push([nr,t,pdfs.map(h=>[h.name,h])]);else skip.push(t+' (ohne PDF)');continue}
  // Einzel-PDFs im Ordner «Stimmen» der Kopie («Titel_Stimme.pdf»)
  let vf=null;const sd=kids.get(STD.toLowerCase());
  if(sd&&sd.kind==='directory'){const fl=(await rest(sd)).filter(([n,h])=>h.kind==='file'&&/\.pdf$/i.test(n)),pick=v=>{const e='_'+fname(v.n).toLowerCase()+'.pdf',f=fl.find(([n])=>n.toLowerCase().endsWith(e));return f&&f[1]};if(vs.every(pick))vf=pick}
  if(vf){kept++;for(const k of keys){const vk=vs.filter(v=>vBase(v.k)===k);for(const v of vk){const h=vf(v);fs(k).s.push({nr,t:t+(vk.length>1?' – '+v.n:''),h,id:h.id+':'+(h.mod||'')})}}continue}
  // ohne Einzel-PDFs: Stimmen zeichnen (unverändert gebliebene nur umbenennen)
  const ps=JSON.stringify([j.d||'',pdfs.map(h=>h.name+':'+(h.mod||'')).join('|'),o.paper,!!o.grow,keys.join()]),fn=`${String(nr).padStart(2,'0')} - ${fname(t)||bn}.pdf`,pv=ppc[bn];
  if(pv&&pv.s===ps&&pv.f&&Object.keys(pv.f).length&&Object.entries(pv.f).every(([k,f])=>old.has(fname(vName(k))+'/'+f))){P('unverändert',0);let ok=true;const done=[];
   for(const[k,f]of Object.entries(pv.f)){const h=old.get(fname(vName(k))+'/'+f);if(f!==fn){try{await h.move(await sub(k),fn);h.name=fn}catch{ok=false;break}}done.push([k,h])}
   if(ok){pc[bn]={s:ps,f:{}};for(const[k,h]of done){await sub(k);keep.add(fname(vName(k))+'/'+fn);keepId.add(h.id);pc[bn].f[k]=fn;fs(k).s.push({nr,t,h,id:h.id+':'+ps})}kept++;continue}}
  await needLib('pdflib');const by=new Map(pdfs.map(h=>[h.name,h])),bc={},src=f=>bc[f]||(bc[f]=(async()=>{const h=by.get(f);if(!h)throw new Error(`Die Datei «${f}» fehlt im Konzertordner «${it}». Bitte das Stück im Konzert aktualisieren.`);return new Uint8Array(await(await h.getFile()).arrayBuffer())})());
  const caches={},ks=keys.filter(k=>vs.some(v=>vBase(v.k)===k));pc[bn]={s:ps,f:{}};made++;
  for(let q=0;q<ks.length;q++){const k=ks[q],jobs=vs.filter(v=>vBase(v.k)===k).map(v=>({parts:v.parts,src,key:bn,label:`${t} – ${v.n}`}));P(vName(k),q/ks.length);
   const r=await ntPrint(jobs,{paper:o.paper,grow:o.grow,caches}),e={nr,t,h:null,b:r.bytes,id:''};keep.add(fname(vName(k))+'/'+fn);pc[bn].f[k]=fn;fs(k).s.push(e);
   await upl(await sub(k),fn,r.bytes,h=>{e.h=h;e.id=h.id+':'+ps;keepId.add(h.id)})}}
 prog('Dateien werden hochgeladen …',(N-3)/N);await Promise.all(ups);
 // ganze Mappe pro Stimme: nur neu, wenn sich ihre Stücke oder die Reihenfolge geändert haben
 const ks=keys.filter(k=>files.has(k));
 for(let q=0;q<ks.length;q++){const k=ks[q],f=fs(k),fn=`${fname(vName(k))} – ${fname(c.name)}.pdf`,h0=old.get(fn);vh[k]=mpH(JSON.stringify([fn,f.s.map(e=>[e.nr,e.id])]));keep.add(fn);
  // nur ein Stück für diese Stimme: keine Mappe zusammenstellen, die Stimme selbst ist die ganze Mappe
  if(f.s.length===1&&f.s[0].h){f.all=f.s[0].h;keep.delete(fn);continue}
  if(h0&&pvh[k]===vh[k]){f.all=h0;keepId.add(h0.id);continue}
  prog(`Mappe ${vName(k)} (${q+1} von ${ks.length})`,(N-2+q/ks.length)/N);await needLib('pdflib');
  const out=await PDFLib.PDFDocument.create();for(const e of f.s){const b=e.b||new Uint8Array(await(await e.h.getFile()).arrayBuffer());const d=await PDFLib.PDFDocument.load(b,{ignoreEncryption:true});for(const pg of await out.copyPages(d,d.getPageIndices()))out.addPage(pg)}
  await upl(md,fn,await out.save(),h=>{f.all=h;keepId.add(h.id)})}
 prog('Dateien werden hochgeladen …',(N-1.5)/N);await Promise.all(ups);
 // Dateien und Ordner im Ordner «Mappen», die nicht mehr gebraucht werden (in einem gelöschten Ordner nicht einzeln)
 prog('Alte Dateien werden entfernt …',(N-1.2)/N);for(const[p,h]of old){const par=p.split('/').slice(0,-1).join('/');if(!keep.has(p)&&!keepId.has(h.id)&&(!par||keep.has(par)))await h.del().catch(()=>{})}
 // Freigabelinks: vorhandene übernehmen, nur für neue Dateien erstellen
 const all=[...ks.flatMap(k=>[fs(k).all,...fs(k).s.map(e=>e.h)]),...og.flatMap(e=>e[2].map(r=>r[1]))],lk={},need=all.filter(h=>!plk[h.id]);
 const L=need.length?await mpLinks(need,f=>prog('Freigabelinks werden erstellt …',(N-1+f)/N)):new Map();for(const h of all)lk[h.id]=plk[h.id]||L.get(h);
 const l={};for(const k of ks)l[k]=[lk[fs(k).all.id],fs(k).s.map(e=>[e.nr,e.t,lk[e.h.id]])];
 // Links auf Dateien, die nicht mehr verwendet werden (z. B. Archiv-Dateien aus 2.15.0, ersetzte Kopien), im Hintergrund aufheben
 // (nicht in der Testumgebung: in einem kopierten Archiv gehören die gemerkten Links noch zu den Dateien der Produktion)
 const gone=Object.keys(plk).filter(id=>!lk[id]&&!(c.au||[]).some(a=>a.h&&a.h.id===id));if(gone.length&&!mgTest())enq('Alte Freigabelinks entfernen',()=>mpRevoke(c.dir.drive,gone));
 return{n:ks.length,skip,l,og:og.map(([nr,t,fs])=>[nr,t,fs.map(([n,h])=>[n,lk[h.id]])]),pc,vh,lk,made,kept}}
// «Jeder mit dem Link»-Freigaben einer Datei entfernen (nicht mehr vorhandene Dateien werden übersprungen)
async function mpRevoke(drive,ids){for(const id of ids){try{const j=await gf(`/drives/${drive}/items/${id}/permissions`);for(const p of j.value||[])if(p.link&&p.link.scope==='anonymous')await gf(`/drives/${drive}/items/${id}/permissions/${p.id}`,{method:'DELETE'}).catch(()=>{})}catch{}}}

/* ---------- Linkliste veröffentlichen (GitHub) ---------- */
// Inhalt von mitglieder.json: alle Konzerte mit Mappen und Links (die Seite trennt anstehend/vergangen); Stimmen in Besetzungsreihenfolge
// Demoaufnahmen der Konzerte: Freigabelinks (vorhandene aus mp.lk) für die Wiedergabe in OneDrive
async function mgAudio(cs){const hs=[];for(const c of cs){if(c.audio&&!c.au)await loadAudio(c);if(typeof audDurs==='function')await audDurs(c);for(const a of c.au||[])if(a.h&&a.h.id&&!mpOf(c).lk?.[a.h.id])hs.push([c,a.h])}
 if(!hs.length)return;const L=await mpLinks(hs.map(e=>e[1]));for(const[c,h]of hs){const mp=mpOf(c);mp.lk={...(mp.lk||{}),[h.id]:L.get(h)}}}
// Inhalt von mitglieder.json: alle Konzerte mit Mappen und Links (die Seite trennt anstehend/vergangen); Programm mit Komponist und
// Dauer, Demoaufnahmen, Stimmen in Besetzungsreihenfolge, Stücke ohne Erkennung als ganze PDFs
function mgData(){const vs=besVoices(),pos=k=>{const i=vs.findIndex(v=>v.k===k);return i<0?999:i};
 const k=S.C.filter(mgShown).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||a.name.localeCompare(b.name,'de')).map(c=>{const mp=mpOf(c),lk=mp.lk||{};
  return{n:c.name,d:c.date||'',
   p:c.items.map((i,n)=>{const x=byId(srcOf(c,i)),md=x?m(x):{};return{nr:n+1,t:md.title||base(i),k:md.composer||'',a:md.arranger||'',du:md.dur||0}}),
   au:(c.au||[]).filter(a=>a.h&&lk[a.h.id]).map(a=>{const x=typeof pieceOfAudio==='function'?pieceOfAudio(c,a):null,i=x?c.items.findIndex(it=>srcOf(c,it)===x.id):-1;return{n:a.n.replace(/\.[^.]+$/,''),u:lk[a.h.id],du:a.du||0,...(i>=0?{nr:i+1}:{})}}),
   st:Object.keys(mp.l).sort((a,b)=>pos(a)-pos(b)).map(key=>{const v=vs.find(q=>q.k===key);return{k:key,n:vName(key),g:v?v.g:'',u:mp.l[key][0],s:mp.l[key][1].map(([nr,t,u])=>({nr,t,u}))}}),og:(mp.og||[]).map(([nr,t,f])=>({nr,t,f:f.map(([n,u])=>({n,u}))}))}});
 return{v:2,t:new Date().toISOString(),ml:mpLink(),ac:(S.M.cfg&&S.M.cfg.acc)||ACC[0][0],k}}
const b64=s=>btoa(unescape(encodeURIComponent(s)));
async function ghReq(path,o={}){const t=o.tok||ghTok();if(!t)throw new Error('Es ist kein GitHub-Zugang hinterlegt');
 const r=await fetch('https://api.github.com'+path,{...o,cache:'no-store',headers:{Authorization:'Bearer '+t,Accept:'application/vnd.github+json',...(o.body?{'Content-Type':'application/json'}:{})}});
 if(r.status===404&&(!o.method||o.method==='GET'))return null;
 if(!r.ok){let m='';try{m=(await r.json()).message||''}catch{}const e=new Error(r.status===401?'Der GitHub-Zugang ist ungültig oder abgelaufen':r.status===403||r.status===404?`Kein Schreibrecht auf «${mgRepo()}» (beim Token das Repository und «Contents: Read and write» prüfen)`:`GitHub-Fehler ${r.status}${m?': '+m:''}`);e.status=r.status;throw e}
 return r.status===204?null:r.json()}
// Nur-Lesen-Link auf «Aktuelle Literatur» (für «Alle Ordner in OneDrive» auf der Mitgliederseite), einmal von OneDrive geholt
async function mlAuto(){if(mpLink()||!S.lit)return;try{const j=await gf(S.lit.base()+'/createLink',{method:'POST',headers:JH,body:JSON.stringify({type:'view',scope:'anonymous'})});if(j&&j.link&&j.link.webUrl)S.M.cfg={...(S.M.cfg||{}),ml:j.link.webUrl}}catch{}}
async function mgPublish(quiet){if(!ghTok()){if(!quiet)toast('Zuerst in den Einstellungen den GitHub-Zugang hinterlegen',1);return false}
 await mlAuto();await mgAudio(S.C.filter(mgShown));
 const repo=mgRepo(),body=JSON.stringify(mgData(),null,1);
 for(let t=0;;t++){const cur=await ghReq(`/repos/${repo}/contents/${mgFile()}`);
  try{await ghReq(`/repos/${repo}/contents/${mgFile()}`,{method:'PUT',body:JSON.stringify({message:'Mitgliederseite: Linkliste aktualisiert',content:b64(body),...(cur&&cur.sha?{sha:cur.sha}:{})})});break}
  catch(e){if((e.status===409||e.status===422)&&t<2)continue;throw e}}
 mgSet({t:new Date().toISOString()});saveM();return true}
// im Hintergrund veröffentlichen (z. B. nach Löschen oder Umbenennen eines Konzerts), Fehler als Meldung
const mgPubBg=()=>{if(ghTok())enq('Mitgliederseite',async()=>{try{await mgPublish(1);if(S.view==='concerts'||S.view==='settings')render()}catch(e){toast('Mitgliederseite nicht aktualisiert: '+e.message,1)}})};

// Mappen erstellen und Mitgliederseite aktualisieren; auto: nach «Aktualisieren» im Konzert
async function mpRun(c,auto){if(!c)return;const o=MPOPT;if(!c.items.length)return toast('Das Konzert hat noch keine Stücke.',1);
 const r=await work(auto?'Mappen und Links werden aktualisiert …':'Mappen werden erstellt …',()=>mpMake(c,o));
 S.M.concerts[c.name]={...(S.M.concerts[c.name]||{}),mp:{d:new Date().toISOString(),sig:mpSig(c,o),o,n:r.n,skip:r.skip,l:r.l,og:r.og,pc:r.pc,vh:r.vh,lk:r.lk}};saveM();
 let pub=false,err='';if(ghTok()&&mgShown(c)){try{pub=await work('Mitgliederseite wird aktualisiert …',()=>mgPublish(1))}catch(e){err=e.message}}
 render();toast((auto?'Mappen und Links aktualisiert':`Mappen für ${pl(r.n,'Stimme','Stimmen')} erstellt`)+(r.og.length?`, ${pl(r.og.length,'Stück','Stücke')} als ganze PDFs`:'')+(r.made?`, ${pl(r.made,'Stück','Stücke')} ohne Einzel-PDFs neu gezeichnet`:'')+(r.skip.length?`, nicht dabei: ${r.skip.join(', ')}`:'')+(pub?', Mitgliederseite aktualisiert':'')+(err?'. Mitgliederseite nicht aktualisiert: '+err:''),!!err)}
// nach «Aktualisieren» im Konzert: bestehende Mappen und Links gleich erneuern
const mpAuto=c=>mpOf(c)?mpRun(c,1):null;
Object.assign(A,{
 mpDlg(){return A.mpGo()},
 mpGo(){return mpRun(cur())},
 async mpOpen(){const c=cur();if(!c||!c.dir)return;try{const d=await c.dir.getDirectoryHandle(MPD),j=await gf(`/drives/${d.drive}/items/${d.id}?$select=webUrl`);if(j.webUrl)window.open(j.webUrl,'_blank','noopener')}catch{toast('Der Ordner «Mappen» wurde nicht gefunden. Bitte die Mappen neu erstellen.',1)}},
 async mgPub(){try{if(await work('Mitgliederseite wird aktualisiert …',()=>mgPublish()))toast('Mitgliederseite aktualisiert')}catch(e){toast('Mitgliederseite nicht aktualisiert: '+e.message,1)}render()},
 mgOpen(){window.open(mgUrl(),'_blank','noopener')},
 async mgCopy(){try{await navigator.clipboard.writeText(mgUrl());toast('Link zur Mitgliederseite kopiert')}catch{toast('Kopieren nicht möglich. Link: '+mgUrl(),1)}},
 mgRepoDlg(){const d=$('#dlg');d.className='';d.innerHTML=`<h2>Linkliste auf GitHub</h2><p class="mu mb10">Öffentliches Repository, in das die App die Datei «${mgFile()}» schreibt. Die Mitgliederseite liest sie von dort. Standard: ${esc(MG_REPO)}.</p>
  <label>Repository (besitzer/name)<input id="mg_r" value="${esc(mgRepo())}" autocomplete="off"></label><div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="mgRepoSave">Speichern</button></div>`;d.showModal();$('#mg_r').focus()},
 mgRepoSave(){const v=$('#mg_r').value.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'');if(!/^[\w.-]+\/[\w.-]+$/.test(v))return toast('Bitte in der Form «besitzer/name» eingeben',1);
  mgSet({repo:v===MG_REPO?null:v,t:null});saveM();$('#dlg').close();render();toast('Gespeichert')},
 ghDlg(){const d=$('#dlg');d.className='';d.innerHTML=`<h2>GitHub-Zugang</h2><p class="mu mb10">Fine-grained Token mit Zugriff nur auf «${esc(mgRepo())}» und der Berechtigung «Contents: Read and write». Er wird im Archiv gespeichert und gilt für alle Browser.</p>
  <label>Token<input id="gh_t" type="password" placeholder="github_pat_…" autocomplete="off"></label><div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="ghSave">Speichern</button></div>`;d.showModal();$('#gh_t').focus()},
 async ghSave(){const v=$('#gh_t').value.trim();if(!v)return toast('Bitte den Token einfügen',1);
  try{const r=await work('Zugang wird geprüft …',()=>ghReq(`/repos/${mgRepo()}`,{tok:v}));if(!r)throw new Error(`Das Repository «${mgRepo()}» wurde nicht gefunden oder der Token hat keinen Zugriff darauf`);if(r.permissions&&!r.permissions.push)throw new Error('Der Token darf nicht schreiben («Contents: Read and write» wählen)')}
  catch(e){return toast(e.message,1)}
  mgSet({tk:v});saveM();try{localStorage.removeItem(GHK)}catch{}$('#dlg').close();render();toast('GitHub-Zugang gespeichert')},
 async ghDel(){if(!await sure('GitHub-Zugang entfernen?','Ohne Zugang kann die App die Mitgliederseite nicht mehr aktualisieren.','Entfernen'))return;mgSet({tk:null});saveM();try{localStorage.removeItem(GHK)}catch{}render()},
});
SAFE.add('mpOpen');SAFE.add('mgCopy');SAFE.add('mgOpen');
