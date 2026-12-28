// Modul Mappen: Konzertmappen für die Mitglieder im Konzertordner, Unterordner «Mappen», und die Mitgliederseite.
// Pro Stimme eine PDF mit dem ganzen Programm («Cornet 1 – Konzertname.pdf») und ein Ordner mit den Stücken einzeln
// («Cornet 1/01 - Titel.pdf»), zusammengesetzt mit ntPrint (noten.js).
// Für jede dieser PDFs erstellt die App einen Freigabelink «Nur ansehen, jeder mit dem Link» (Graph createLink). Die Dateien
// werden beim Aktualisieren überschrieben statt neu angelegt, so bleiben die Links gleich. Alle Links der Konzerte kommen als
// Linkliste mitglieder.json in ein GitHub-Repository (Token im Archiv); die Mitgliederseite
// (mitglieder.html, js/mitglieder.js) liest sie ohne Anmeldung.
// Gespeichert in _notenarchiv.json: concerts[name].mp = {d: erstellt (ISO), sig: Prüfsumme, o: {paper, grow}, n: Stimmen,
// skip: [Titel ohne PDFs], pr: [Programm bei der Freigabe, Ordnernamen ohne Nummer], l: {Stimme: [Link ganze Mappe, [[Nr, Titel, Link, Fassung], …]]}, og: [[Nr, Titel, [[Datei, Link, Fassung], …]], …] =
// Stücke ohne Stimmen-Erkennung mit ihren ganzen Original-PDFs (Kopie in «Mappen/Originale/NN - Titel/»)}; cfg.ml = Ordnerlink auf
// «Aktuelle Literatur» (automatisch beim Veröffentlichen); cfg.mg = {repo, t: zuletzt veröffentlicht (ISO), tk: GitHub-Token}. Der Token liegt im Archiv,
// due: Fehlertext, wenn die Mitgliederseite noch nicht nachgeführt ist, ex: Ablaufdatum des Tokens (JJJJ-MM-TT, von Hand erfasst);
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
// Prüfsumme über alles, was die Mappen bestimmt: Name, Programm, Besetzung, Darstellung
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
// Was sehen die Mitglieder, und was ist noch nicht freigegeben? ch: Änderungen seit der letzten Freigabe als Text;
// pub: die Freigabe steht auf der Mitgliederseite. mp.pr = Programm (Ordnernamen ohne Nummer) bei der letzten Freigabe
function relInfo(c){const mp=mpOf(c),pub=mgCfg().t,ch=[];if(!mp||!mp.l)return{mp:null,ch,pub:false};
 const now=c.items.map(base),T=b=>{const i=c.items.find(k=>base(k)===b),x=byId(i?srcOf(c,i):(byP(b)||{}).id);return x?m(x).title:b},L=a=>a.map(T).join(', '),add=mp.pr?now.filter(b=>!mp.pr.includes(b)):[];
 if(mp.pr){const rm=mp.pr.filter(b=>!now.includes(b));if(add.length)ch.push('Neu im Programm: '+L(add));if(rm.length)ch.push('Aus dem Programm entfernt: '+L(rm));
  if(now.filter(b=>!add.includes(b)).join('/')!==mp.pr.filter(b=>!rm.includes(b)).join('/'))ch.push('Reihenfolge geändert')}
 const df=Object.keys(c.diff||{}).filter(b=>now.includes(b)&&!add.includes(b));if(df.length)ch.push('Noten geändert: '+L(df));
 if(!ch.length&&mpState(c)==='old')ch.push(mp.pr?'Titel, Konzertname oder Besetzung geändert':'Programm, Konzertname, Besetzung oder Noten geändert');
 return{mp,ch,pub:!!(pub&&pub>=mp.d)}}
const relDate=d=>new Date(d).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'});
// Link zur Mitgliederseite, gleich im Konzert und in den Einstellungen: antippen öffnet sie, daneben «Link kopieren»
const mgLink=()=>`<div class="mglk"><a href="${esc(mgUrl())}" target="_blank" rel="noopener"><b>Mitgliederseite öffnen ↗</b><small>${esc(mgUrl().replace(/^https?:\/\//,''))}</small></a><button class="b" data-a="mgCopy">Link kopieren</button></div>`;
function mapPan(c){if(!c.items.length)return'';const r=relInfo(c),{org,skip}=mpPieces(c),tk=!!ghTok(),todo=!r.mp||r.ch.length||(tk&&!r.pub);
 const stat=!r.mp?`<p class="mb10">Die Mitglieder sehen ${kt(c,'dieses Konzert','diese Mappe')} noch nicht.</p>`
  :r.ch.length?`<div class="warn"><b>${r.pub?`Die Mitglieder sehen den Stand vom ${relDate(r.mp.d)}.`:'Noch nicht auf der Mitgliederseite.'}</b><br>Noch nicht freigegeben:<ul class="rlc">${r.ch.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`
  :r.pub?`<p class="mb10"><b class="isok">✓ Freigegeben.</b> Die Mitglieder sehen den aktuellen Stand vom ${relDate(r.mp.d)}.</p>`
  :tk?'<div class="warn">Die Noten sind bereit, aber noch nicht auf der Mitgliederseite.</div>':'';
 return`<div class="pan"><h3>Für Mitglieder</h3>${mgLink()}${mgDueHtml()}${ghExpHtml()}${stat}
 ${tk?'':'<div class="warn row sp"><span>Für die Mitgliederseite fehlt noch der GitHub-Zugang.</span><button class="b sm" data-a="mgSetup">Einrichten</button></div>'}
 ${org.length?`<p class="mu mb10">Ohne erkannte Stimmen, die Mitglieder bekommen die ganzen PDFs: ${esc(org.map(o=>m(o.x).title).join(', '))}</p>`:''}
 ${skip.length?`<p class="mu mb10">Nicht dabei: ${esc(skip.join(', '))}</p>`:''}
 ${todo?`<div class="row"><button class="b p" data-a="mgRel">${r.mp?'Änderungen freigeben':'Für Mitglieder freigeben'}</button></div>`:''}</div>`}
// Einträge im Menü ⋯ des Konzerts
const mapMenu=c=>mpOf(c)?`${c.items.length?'<button role="menuitem" data-a="mgRel" data-v="1">Nochmals freigeben</button>':''}${c.dir?'<button role="menuitem" data-a="mpOpen">Mappen in OneDrive öffnen ↗</button>':''}<button role="menuitem" data-a="mgBack">Freigabe zurückziehen</button>`:'';
// Bereiche in den Einstellungen, Reiter «Mitglieder und Suche»: Mitglieder (mlPan) und GitHub-Zugang (ghPan)
const mlPan=()=>{const ln=mpLink(),g=mgCfg();return`<div class="pan"><h3>Mitgliederseite ${typeof scope==='function'?scope(1):''}</h3><p class="mu mb10">Die Mitglieder öffnen die Mitgliederseite, wählen Konzert und Stimme und drucken ihre Noten, ohne Anmeldung. Die Links zu den PDFs entstehen, wenn du ein Konzert für die Mitglieder freigibst.</p>
 ${mgLink()}${mgDueHtml()}
 <div class="it"><span>Auf der Vereins-Homepage einbetten<small>Code für einen HTML- oder iframe-Baustein, z. B. im internen Bereich. Die Seite passt ihre Höhe selbst an.</small></span><button class="b sm" data-a="mgEmbCopy">Code kopieren</button></div>
 <div class="it"><span>Linkliste auf GitHub<small>${esc(mgRepo())} · ${g.t?'zuletzt veröffentlicht am '+new Date(g.t).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'}):'noch nie veröffentlicht'}</small></span><button class="b sm" data-a="mgRepoDlg">Ändern</button><button class="b sm" data-a="mgPub"${ghTok()?'':' disabled title="Zuerst den GitHub-Zugang hinterlegen"'}>Jetzt veröffentlichen</button></div>
</div>`};
const ghPan=()=>{const t=ghTok();return`<div class="pan"><h3>GitHub-Zugang ${typeof scope==='function'?scope(1):''}</h3><p class="mu mb10">Damit diese App die Linkliste für die Mitgliederseite ins Repository «${esc(mgRepo())}» schreiben kann. Der Schlüssel (Fine-grained Token) wird im Archiv gespeichert und gilt für alle Verwalter und Browser. Die Mitglieder sehen ihn nicht.</p>
 <div class="it"><span>${t?'Hinterlegt: '+esc(t.slice(0,11))+'…':'<span class="mu">Kein Zugang hinterlegt</span>'}${t&&mgCfg().ex?`<small>gültig bis ${fmt(mgCfg().ex)}</small>`:''}</span><button class="b sm" data-a="ghDlg">${t?'Ändern':'Hinterlegen'}</button>${t?'<button class="mini del" data-a="ghDel" title="Zugang entfernen" aria-label="Zugang entfernen">'+IC.del+'</button>':''}</div>${ghExpHtml()}</div>`};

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
// - Stücke mit Einzel-PDFs (Ordner «Stimmen»): direkt verlinkt, nichts wird gezeichnet.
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
 const l={};for(const k of ks)l[k]=[lk[fs(k).all.id],fs(k).s.map(e=>[e.nr,e.t,lk[e.h.id],mpH(e.id)])];
 // Links auf Dateien, die nicht mehr verwendet werden (z. B. Archiv-Dateien aus 2.15.0, ersetzte Kopien), im Hintergrund aufheben
 // (nicht in der Testumgebung: in einem kopierten Archiv gehören die gemerkten Links noch zu den Dateien der Produktion)
 const gone=Object.keys(plk).filter(id=>!lk[id]&&!(c.au||[]).some(a=>a.h&&a.h.id===id));if(gone.length&&!mgTest())enq('Alte Freigabelinks entfernen',()=>mpRevoke(c.dir.drive,gone));
 return{n:ks.length,skip,l,og:og.map(([nr,t,fs])=>[nr,t,fs.map(([n,h])=>[n,lk[h.id],mpH(h.id+':'+(h.mod||''))])]),pc,vh,lk,made,kept}}
// «Jeder mit dem Link»-Freigaben einer Datei entfernen (nicht mehr vorhandene Dateien werden übersprungen)
async function mpRevoke(drive,ids,cb){let bad=0;for(let k=0;k<ids.length;k++){const id=ids[k];if(cb)cb(k/ids.length);try{const j=await gf(`/drives/${drive}/items/${id}/permissions`);for(const p of j.value||[])if(p.link&&p.link.scope==='anonymous')await gf(`/drives/${drive}/items/${id}/permissions/${p.id}`,{method:'DELETE'})}catch(e){if(e.status!==404)bad++}}return bad}

/* ---------- Linkliste veröffentlichen (GitHub) ---------- */
// Inhalt von mitglieder.json: alle Konzerte mit Mappen und Links (die Seite trennt anstehend/vergangen); Stimmen in Besetzungsreihenfolge
// Demoaufnahmen der Konzerte: Freigabelinks (vorhandene aus mp.lk) für die Wiedergabe in OneDrive
async function mgAudio(cs){const hs=[];for(const c of cs){if(c.audio&&!c.au)await loadAudio(c);if(typeof audDurs==='function')await audDurs(c);for(const a of c.au||[])if(a.h&&a.h.id&&!mpOf(c).lk?.[a.h.id])hs.push([c,a.h])}
 if(!hs.length)return;const L=await mpLinks(hs.map(e=>e[1]));for(const[c,h]of hs){const mp=mpOf(c);mp.lk={...(mp.lk||{}),[h.id]:L.get(h)}}}
// Inhalt von mitglieder.json: alle Konzerte mit Mappen und Links (die Seite trennt anstehend/vergangen); Programm mit Komponist und
// Dauer, Demoaufnahmen, Stimmen in Besetzungsreihenfolge, Stücke ohne Erkennung als ganze PDFs
function mgData(){const vs=besVoices(),pos=k=>{const i=vs.findIndex(v=>v.k===k);return i<0?999:i};
 const k=S.C.filter(mgShown).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||a.name.localeCompare(b.name,'de')).map(c=>{const mp=mpOf(c),lk=mp.lk||{};
  // Programm wie bei der letzten Freigabe, damit Nummern und Links zusammenpassen, auch wenn seither umgestellt wurde
  const its=mp.pr||c.items;return{n:c.name,d:c.date||'',...(isMb(c)?{m:1}:{}),
   p:its.map((i,n)=>{const x=byId(srcOf(c,i)),md=x?m(x):{};return{nr:n+1,t:md.title||base(i),k:md.composer||'',a:md.arranger||'',du:md.dur||0}}),
   au:(c.au||[]).filter(a=>a.h&&lk[a.h.id]).map(a=>{const x=typeof pieceOfAudio==='function'?pieceOfAudio(c,a):null,i=x?its.findIndex(it=>srcOf(c,it)===x.id):-1;return{n:a.n.replace(/\.[^.]+$/,''),u:lk[a.h.id],du:a.du||0,...(i>=0?{nr:i+1}:{})}}),
   st:Object.keys(mp.l).sort((a,b)=>pos(a)-pos(b)).map(key=>{const v=vs.find(q=>q.k===key);return{k:key,n:vName(key),g:v?v.g:'',u:mp.l[key][0],h:(mp.vh||{})[key],s:mp.l[key][1].map(([nr,t,u,h])=>({nr,t,u,h}))}}),og:(mp.og||[]).map(([nr,t,f])=>({nr,t,f:f.map(([n,u,h])=>({n,u,h}))}))}});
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
 mgSet({t:new Date().toISOString(),due:null});saveM();return true}
// im Hintergrund veröffentlichen (z. B. nach Löschen oder Umbenennen eines Konzerts), Fehler als Meldung
// Gelingt es nicht, bleibt es in cfg.mg.due vermerkt, und mgDue versucht es beim nächsten Einlesen wieder (höchstens alle 10 Minuten)
const mgPubBg=still=>{if(!ghTok()){if(mgCfg().t&&!mgCfg().due){mgSet({due:'Es ist kein GitHub-Zugang hinterlegt'});saveM()}return}
 enq('Mitgliederseite',async()=>{mgDue.t=Date.now();try{await mgPublish(1)}catch(e){if(mgCfg().due!==e.message){mgSet({due:e.message});saveM()}if(!still)toast('Mitgliederseite nicht aktualisiert: '+e.message,1)}if(S.view==='concerts'||S.view==='settings')render()},still)};
const mgDue=()=>{if(mgCfg().due&&ghTok()&&Date.now()-(mgDue.t||0)>6e5)mgPubBg(1)};
const mgDueHtml=()=>mgCfg().due?`<div class="warn row sp"><span><b>Die Mitgliederseite ist nicht auf dem neusten Stand.</b> ${esc(mgCfg().due)}. Änderungen an Konzerten sehen die Mitglieder noch nicht.</span>${ghTok()?'<button class="b sm" data-a="mgPub">Jetzt veröffentlichen</button>':'<button class="b sm" data-a="mgSetup">Einrichten</button>'}</div>`:'';
// Der Token läuft bald ab oder ist abgelaufen (Datum von Hand erfasst, GitHub gibt es der App nicht bekannt)
const ghExp=()=>{const x=mgCfg().ex;if(!x||!ghTok())return'';const d=Math.round((new Date(x+'T12:00')-new Date(today()+'T12:00'))/864e5);return d>21?'':d<0?`Der GitHub-Zugang ist am ${fmt(x)} abgelaufen.`:`Der GitHub-Zugang läuft ${d?`in ${pl(d,'Tag','Tagen')}`:'heute'} ab (${fmt(x)}).`};
const ghExpHtml=()=>ghExp()?`<div class="warn row sp"><span>${ghExp()} Ohne gültigen Zugang wird die Mitgliederseite nicht mehr nachgeführt.</span><button class="b sm" data-a="ghDlg">Neuen Token hinterlegen</button></div>`:'';

// Mappen erstellen und Mitgliederseite aktualisieren
async function mpRun(c,was){if(!c)return;const o=MPOPT;if(!c.items.length)return toast(kt(c,'Das Konzert hat noch keine Stücke.','Die Mappe hat noch keine Stücke.'),1);
 const r=await work('Noten werden für die Mitglieder bereitgestellt …',()=>mpMake(c,o));
 S.M.concerts[c.name]={...(S.M.concerts[c.name]||{}),mp:{d:new Date().toISOString(),sig:mpSig(c,o),o,n:r.n,skip:r.skip,l:r.l,og:r.og,pc:r.pc,vh:r.vh,lk:r.lk,pr:c.items.map(base)}};saveM();
 let pub=false,err='';if(ghTok()&&mgShown(c)){try{pub=await work('Mitgliederseite wird aktualisiert …',()=>mgPublish(1))}catch(e){err=e.message;mgSet({due:err});saveM()}}
 lgK(1,c,(pub?'Für die Mitglieder freigegeben':'Noten für die Mitglieder erstellt, Mitgliederseite nicht aktualisiert')+(was&&was.length?' ('+was.join('; ')+')':''));
 render();toast((pub?'Für die Mitglieder freigegeben: ':'Noten bereit: ')+pl(r.n,'Stimme','Stimmen')+(r.og.length?`, ${pl(r.og.length,'Stück','Stücke')} als ganze PDFs`:'')+(r.made?`, ${pl(r.made,'Stück','Stücke')} ohne Einzel-PDFs neu gezeichnet`:'')+(r.skip.length?`, nicht dabei: ${r.skip.join(', ')}`:'')+(err?'. Mitgliederseite nicht aktualisiert: '+err:''),!!err)}
// «Für Mitglieder freigeben»: geänderte Stücke aus dem Archiv neu ins Konzert kopieren, Mappen und Links erneuern, veröffentlichen.
// force (Menü «Nochmals freigeben»): auch wenn nichts geändert ist
async function mgRelease(force){const nm=S.cid;let c=cur();if(!c)return;if(!c.items.length)return toast(kt(c,'Das Konzert hat noch keine Stücke.','Die Mappe hat noch keine Stücke.'),1);
 // zuerst laufende Arbeiten (z. B. Nummerierung) abwarten und den Vergleich mit dem Archiv frisch machen
 await work('Änderungen werden gesucht …',async()=>{await Q.p;c=S.C.find(k=>k.name===nm);while(c&&c.chkRun)await new Promise(o=>setTimeout(o,100));await checkC(c)});
 if(!c)return;const was=relInfo(c).ch,its=c.items.filter(i=>c.diff&&c.diff[base(i)]);
 if(its.length)try{await work('Geänderte Stücke werden kopiert …',async()=>{for(let k=0;k<its.length;k++)await updItem(c,its[k],(t,f)=>prog(t+` (Stück ${k+1} von ${its.length})`,(k+f)/its.length))})}finally{render()}
 const r=relInfo(c);if(!force&&!its.length&&r.mp&&!r.ch.length)return A.mgPub();
 return mpRun(c,was)}
// «Freigabe zurückziehen»: Konzert von der Mitgliederseite nehmen, Links auf seine PDFs und Aufnahmen aufheben, Ordner «Mappen» löschen.
// Aufgehoben werden nur Links auf Dateien, die wirklich in diesem Konzertordner liegen (in einem kopierten Test-Archiv gehören die gemerkten zur Produktion)
async function mgWithdraw(c){const mp=mpOf(c);let bad=0,err='';
 await work('Freigabe wird zurückgezogen …',async()=>{const lk=new Set(Object.keys(mp.lk||{})),vor=S.M.concerts[c.name],{mp:_,...k}=vor;S.M.concerts[c.name]=k;const cmp=c.mp;c.mp=null;
  try{await saveF()}catch(e){S.M.concerts[c.name]=vor;c.mp=cmp;throw e}
  if(ghTok())try{await mgPublish(1)}catch(e){err=e.message;mgSet({due:err});saveM()}else{err='es ist kein GitHub-Zugang hinterlegt';mgSet({due:'Es ist kein GitHub-Zugang hinterlegt'});saveM()}
  const tree=await mpList(c.dir),ids=[...tree.values()].filter(h=>lk.has(h.id)).map(h=>h.id);bad=await mpRevoke(c.dir.drive,ids,f=>prog('Links werden aufgehoben …',f));
  const md=tree.get(MPD);if(md)try{await md.del()}catch{bad++}});
 lgK(1,c,'Freigabe für die Mitglieder zurückgezogen');render();
 toast(err?'Die Links sind aufgehoben, aber «'+c.name+'» steht noch auf der Mitgliederseite: '+err:bad?`Freigabe zurückgezogen, ${pl(bad,'Datei','Dateien')} liessen sich nicht bereinigen. Bitte im Konzertordner in OneDrive prüfen.`:'Freigabe zurückgezogen',!!(err||bad))}
Object.assign(A,{
 async mgBack(){const c=cur();if(!c||!mpOf(c))return;S.pm=false;if(!await sure('Freigabe zurückziehen?',`«${esc(c.name)}» verschwindet von der Mitgliederseite, und die Links auf ${kt(c,'seine','ihre')} Noten und Aufnahmen funktionieren nicht mehr. ${kt(c,'Das Konzert und das Programm bleiben. Du kannst es','Die Mappe mit ihren Stücken bleibt. Du kannst sie')} später wieder freigeben.${mpLink()?'<br><br>Über «Alle Ordner in OneDrive» auf der Mitgliederseite bleibt der Konzertordner weiter sichtbar.':''}`,'Zurückziehen'))return;return mgWithdraw(c)},
 mgRel(v){return mgRelease(v==='1')},
 mgSetup(){S.stab='mg';A.nav('settings')},
 async mpOpen(){const c=cur();if(!c||!c.dir)return;try{const d=await c.dir.getDirectoryHandle(MPD),j=await gf(`/drives/${d.drive}/items/${d.id}?$select=webUrl`);if(j.webUrl)window.open(j.webUrl,'_blank','noopener')}catch{toast('Der Ordner «Mappen» wurde nicht gefunden. Bitte das Konzert im Menü ⋯ nochmals freigeben.',1)}},
 async mgPub(){try{if(await work('Mitgliederseite wird aktualisiert …',()=>mgPublish())){lgE(1,'Mitgliederseite','Neu veröffentlicht');toast('Mitgliederseite aktualisiert')}}catch(e){toast('Mitgliederseite nicht aktualisiert: '+e.message,1)}render()},
 // Einbettungscode: iframe plus kleines Skript, das die Höhe übernimmt und beim Wechsel nach oben springt (ohne Skript feste Höhe)
 async mgEmbCopy(){const u=mgUrl(),src=u+(u.includes('?')?'&':'?')+'embed=1',base=u.split('?')[0];
  const code=`<iframe src="${src}" title="Noten für Mitglieder" style="width:100%;height:1100px;border:0;display:block" loading="lazy"></iframe>\n<script>addEventListener('message',function(e){var d=e.data;if(!d||(d.notenHoehe==null&&d.notenScroll==null))return;document.querySelectorAll('iframe[src^="${base}"]').forEach(function(f){if(f.contentWindow!==e.source)return;if(d.notenHoehe)f.style.height=d.notenHoehe+'px';if(d.notenScroll!=null)window.scrollTo({top:f.getBoundingClientRect().top+window.pageYOffset+d.notenScroll-10,behavior:'smooth'})})});<\/script>`;
  try{await navigator.clipboard.writeText(code);toast('Einbettungscode kopiert. In der Homepage als HTML-Baustein einfügen.')}catch{await ask('Einbettungscode',`Kopieren war nicht möglich. Bitte den Code markieren und kopieren:<textarea readonly rows="8" style="width:100%;font:12px monospace">${esc(code)}</textarea>`,[[true,'Schliessen']])}},
 async mgCopy(){try{await navigator.clipboard.writeText(mgUrl());toast('Link zur Mitgliederseite kopiert')}catch{toast('Kopieren nicht möglich. Link: '+mgUrl(),1)}},
 mgRepoDlg(){const d=$('#dlg');d.className='';d.innerHTML=`<h2>Linkliste auf GitHub</h2><p class="mu mb10">Öffentliches Repository, in das die App die Datei «${mgFile()}» schreibt. Die Mitgliederseite liest sie von dort. Standard: ${esc(MG_REPO)}.</p>
  <label>Repository (besitzer/name)<input id="mg_r" value="${esc(mgRepo())}" autocomplete="off"></label><div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="mgRepoSave">Speichern</button></div>`;d.showModal();$('#mg_r').focus()},
 mgRepoSave(){const v=$('#mg_r').value.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'');if(!/^[\w.-]+\/[\w.-]+$/.test(v))return toast('Bitte in der Form «besitzer/name» eingeben',1);if(v.split('/')[0].toLowerCase()!==MG_REPO.split('/')[0].toLowerCase())return toast(`Das Repository muss dem Konto «${MG_REPO.split('/')[0]}» gehören. Listen von anderen Konten zeigt die Mitgliederseite aus Sicherheitsgründen nicht an.`,1);
  mgSet({repo:v===MG_REPO?null:v,t:null});lgE(saveM(),'Mitgliederseite','Linkliste auf GitHub geändert: '+v);$('#dlg').close();render();toast('Gespeichert')},
 ghDlg(){const d=$('#dlg');d.className='';d.innerHTML=`<h2>GitHub-Zugang</h2><p class="mu mb10">Fine-grained Token mit Zugriff nur auf «${esc(mgRepo())}» und der Berechtigung «Contents: Read and write». Er wird im Archiv gespeichert und gilt für alle Browser.</p>
  <label>Token<input id="gh_t" type="password" placeholder="github_pat_…" autocomplete="off"></label><label>Gültig bis (wie auf GitHub gewählt, damit die App rechtzeitig warnt)<input id="gh_x" type="date"></label><div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="ghSave">Speichern</button></div>`;d.showModal();$('#gh_t').focus()},
 async ghSave(){const v=$('#gh_t').value.trim();if(!v)return toast('Bitte den Token einfügen',1);
  try{const r=await work('Zugang wird geprüft …',()=>ghReq(`/repos/${mgRepo()}`,{tok:v}));if(!r)throw new Error(`Das Repository «${mgRepo()}» wurde nicht gefunden oder der Token hat keinen Zugriff darauf`);if(r.permissions&&!r.permissions.push)throw new Error('Der Token darf nicht schreiben («Contents: Read and write» wählen)')}
  catch(e){return toast(e.message,1)}
  mgSet({tk:v,ex:$('#gh_x').value||null});lgE(saveM(),'GitHub-Zugang','Hinterlegt');try{localStorage.removeItem(GHK)}catch{}$('#dlg').close();render();toast('GitHub-Zugang gespeichert');if(mgCfg().due)mgPubBg()},
 async ghDel(){if(!await sure('GitHub-Zugang entfernen?','Ohne Zugang kann die App die Mitgliederseite nicht mehr aktualisieren.','Entfernen'))return;mgSet({tk:null,ex:null});lgE(saveM(),'GitHub-Zugang','Entfernt');try{localStorage.removeItem(GHK)}catch{}render()},
});
SAFE.add('mgSetup');SAFE.add('mpOpen');SAFE.add('mgCopy');SAFE.add('mgEmbCopy');
