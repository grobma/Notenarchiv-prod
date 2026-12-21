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
// «Aktuelle Literatur»; cfg.mg = {repo, t: zuletzt veröffentlicht (ISO), tk: GitHub-Token}. Der Token liegt im Archiv,
// damit jeder Verwalter-Browser veröffentlichen kann (Mitglieder sehen _notenarchiv.json nicht; Token nur für dieses Repository).
const MPD='Mappen',MPO='Originale',MGF='mitglieder.json',GHK='na_gh';
const mpOf=c=>(S.M.concerts[c.name]||{}).mp||null;
const mpLink=()=>(S.M.cfg&&S.M.cfg.ml)||'';
const mgCfg=()=>(S.M.cfg&&S.M.cfg.mg)||{};
const mgRepo=()=>mgCfg().repo||MG_REPO;
const ghTok=()=>{if(mgCfg().tk)return mgCfg().tk;try{return localStorage.getItem(GHK)||''}catch{return''}};   // na_gh: Browser-Speicher aus 2.11.0
const mgSet=o=>{const g={...mgCfg(),...o};for(const k in g)if(g[k]==null)delete g[k];S.M.cfg={...(S.M.cfg||{}),mg:g}};
// Adresse der Mitgliederseite (liegt neben der App); bei einem anderen Repository als Standard mit ?r=
const mgUrl=()=>location.origin+location.pathname.replace(/[^/]*$/,'')+'mitglieder.html'+(mgCfg().repo?'?r='+encodeURIComponent(mgCfg().repo):'');
// Prüfsumme über alles, was den Inhalt der Mappen bestimmt: Name, Programm, Stimmen-Erkennung der Stücke, Besetzung, Darstellung
function mpSig(c,o){const its=c.items.map(i=>{const x=byId(srcOf(c,i)),st=x&&stOf(x);return[base(i),x?x.id:'',st?st.d:'',st&&st.x||0,!st&&x?x.pdfs.map(f=>f.n).join('|'):'']});
 const s=JSON.stringify([c.name,its,besVoices().map(v=>v.k),o.paper,!!o.grow]);let h=5381;for(let i=0;i<s.length;i++)h=(h*33+s.charCodeAt(i))|0;return(h>>>0).toString(36)}
// Zustand: 'none' | 'ok' | 'old'
const mpState=c=>{const mp=mpOf(c);return!mp?'none':mp.sig===mpSig(c,mp.o||{})?'ok':'old'};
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
// Bereiche in den Einstellungen, «Für das ganze Archiv»: Mitglieder (mlPan) und GitHub-Zugang (ghPan)
const mlPan=()=>{const ln=mpLink(),g=mgCfg();return`<div class="pan"><h3>Mitglieder</h3><p class="mu mb10">Die Mitglieder öffnen die Mitgliederseite, wählen Konzert und Stimme und drucken ihre Noten, ohne Anmeldung. Die Links zu den PDFs entstehen beim Erstellen der Mappen eines Konzerts.</p>
 <div class="it"><span>Mitgliederseite<small><a href="${esc(mgUrl())}" target="_blank" rel="noopener">${esc(mgUrl())}</a></small></span><button class="b sm" data-a="mgCopy">Link kopieren</button><button class="b sm" data-a="mgOpen">Öffnen ↗</button></div>
 <div class="it"><span>Linkliste auf GitHub<small>${esc(mgRepo())} · ${g.t?'zuletzt veröffentlicht am '+new Date(g.t).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'}):'noch nie veröffentlicht'}</small></span><button class="b sm" data-a="mgRepoDlg">Ändern</button><button class="b sm" data-a="mgPub"${ghTok()?'':' disabled title="Zuerst den GitHub-Zugang hinterlegen"'}>Jetzt veröffentlichen</button></div>
 <div class="it"><span>Ordner «Aktuelle Literatur» (Nur-Lesen-Link)<small>${ln?`<a href="${esc(ln)}" target="_blank" rel="noopener">${esc(ln)}</a>`:'Freiwillig. Erscheint auf der Mitgliederseite unten als «Alle Ordner in OneDrive».'}</small></span>${ln?'<button class="b sm" data-a="mlCopy">Link kopieren</button>':''}<button class="b sm" data-a="mlDlg">${ln?'Ändern':'Link hinterlegen'}</button></div></div>`};
const ghPan=()=>{const t=ghTok();return`<div class="pan"><h3>GitHub-Zugang für die Mitgliederseite</h3><p class="mu mb10">Damit diese App die Linkliste für die Mitgliederseite ins Repository «${esc(mgRepo())}» schreiben kann. Der Schlüssel (Fine-grained Token) wird im Archiv gespeichert und gilt für alle Verwalter und Browser. Die Mitglieder sehen ihn nicht.</p>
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
async function mpMake(c,o){await needLib('pdflib');const{xs,org,skip}=mpPieces(c),keys=besVoices().map(v=>v.k),per=new Map(),files=new Map(),og=[],N=xs.length+(org.length?1:0)+2;
 // Die Dateien werden im bestehenden Ordner überschrieben (gleiche Datei = gleicher Freigabelink), Überzähliges am Schluss gelöscht
 const md=await c.dir.getDirectoryHandle(MPD,{create:true}),old=await mpList(md),keep=new Set(),dirs=new Map();
 const sub=async k=>{const n=fname(vName(k));keep.add(n);return dirs.get(k)||(dirs.set(k,await md.getDirectoryHandle(n,{create:true})),dirs.get(k))};
 const fs=k=>files.get(k)||(files.set(k,{all:null,s:[]}),files.get(k));   // pro Stimme: ganze Mappe und Stücke [[nr, Titel, Datei]]
 // Hochladen läuft nebenher, bis zu 4 Dateien gleichzeitig, während schon die nächsten PDFs entstehen
 const pool=new Set(),ups=[],upl=async(d,fn,bytes,set)=>{while(pool.size>=4)await Promise.race(pool);const p=put(d,fn,bytes instanceof Blob?bytes:new Blob([bytes],{type:'application/pdf'})).then(h=>{set(h);return h});const q=p.catch(()=>{}).then(()=>pool.delete(q));pool.add(q);ups.push(p);return p};
 // Stück für Stück (die Original-PDFs eines Stücks werden nur einmal geladen), pro Stimme eine PDF im Ordner der Stimme
 for(let p=0;p<xs.length;p++){const{x,nr}=xs[p],P=(t,f)=>prog(`${m(x).title}: ${t} (Stück ${p+1} von ${xs.length})`,(p+f)/N);P('Stimmen werden gelesen …',0);
  let vs;try{vs=await mpVoices(x)}catch(e){if(x.pdfs.length)org.push({x,nr});else skip.push(m(x).title);continue}
  const src=srcOfX(x),caches={},ks=keys.filter(k=>vs.some(v=>vBase(v.k)===k));
  for(let q=0;q<ks.length;q++){const k=ks[q],jobs=vs.filter(v=>vBase(v.k)===k).map(v=>({parts:v.parts,src,key:x.id,label:`${m(x).title} – ${v.n}`}));P(vName(k),q/ks.length);
   const r=await ntPrint(jobs,{paper:o.paper,grow:o.grow,caches}),fn=`${String(nr).padStart(2,'0')} - ${fname(m(x).title)||base(c.items[nr-1])}.pdf`;
   const e=[nr,m(x).title,null];keep.add(fname(vName(k))+'/'+fn);fs(k).s.push(e);await upl(await sub(k),fn,r.bytes,h=>e[2]=h);
   if(!per.has(k))per.set(k,[]);per.get(k).push(r.bytes)}}
 // Stücke ohne Erkennung: ganze Original-PDFs nach «Originale/NN - Titel/»
 org.sort((a,b)=>a.nr-b.nr);for(let p=0;p<org.length;p++){const{x,nr}=org[p],fd=`${String(nr).padStart(2,'0')} - ${fname(m(x).title)||base(c.items[nr-1])}`,e=[nr,m(x).title,[]];og.push(e);
  prog(`${m(x).title}: Original-PDFs (${p+1} von ${org.length})`,(xs.length+p/org.length)/N);keep.add(MPO);keep.add(MPO+'/'+fd);const od=await(await md.getDirectoryHandle(MPO,{create:true})).getDirectoryHandle(fd,{create:true});
  for(const f of x.pdfs){const r=[f.n,null];e[2].push(r);keep.add(MPO+'/'+fd+'/'+f.n);await upl(od,f.n,await f.h.getFile(),h=>r[1]=h)}}
 // ganze Mappe pro Stimme: die Stücke hintereinander
 const ks=keys.filter(k=>per.has(k));
 for(let q=0;q<ks.length;q++){const k=ks[q];prog(`Mappe ${vName(k)} (${q+1} von ${ks.length})`,(N-2+q/ks.length)/N);
  const out=await PDFLib.PDFDocument.create();for(const b of per.get(k)){const d=await PDFLib.PDFDocument.load(b);for(const pg of await out.copyPages(d,d.getPageIndices()))out.addPage(pg)}
  const fn=`${fname(vName(k))} – ${fname(c.name)}.pdf`,f=fs(k);keep.add(fn);await upl(md,fn,await out.save(),h=>f.all=h)}
 prog('Dateien werden hochgeladen …',(N-1.7)/N);await Promise.all(ups);
 // Dateien und Ordner, die zu keiner Stimme oder keinem Stück mehr gehören (in einem gelöschten Ordner nicht einzeln)
 prog('Alte Dateien werden entfernt …',(N-1.5)/N);for(const[p,h]of old){const par=p.split('/').slice(0,-1).join('/');if(!keep.has(p)&&(!par||keep.has(par)))await h.del().catch(()=>{})}
 // Freigabelinks
 const all=[...ks.flatMap(k=>[fs(k).all,...fs(k).s.map(s=>s[2])]),...og.flatMap(e=>e[2].map(r=>r[1]))],L=await mpLinks(all,f=>prog('Freigabelinks werden erstellt …',(N-1+f)/N)),l={};
 for(const k of ks)l[k]=[L.get(fs(k).all),fs(k).s.map(([nr,t,h])=>[nr,t,L.get(h)])];
 return{n:ks.length,skip,l,og:og.map(([nr,t,fs])=>[nr,t,fs.map(([n,h])=>[n,L.get(h)])])}}

/* ---------- Linkliste veröffentlichen (GitHub) ---------- */
// Inhalt von mitglieder.json: alle Konzerte mit Mappen und Links (die Seite trennt anstehend/vergangen); Stimmen in Besetzungsreihenfolge
function mgData(){const vs=besVoices(),pos=k=>{const i=vs.findIndex(v=>v.k===k);return i<0?999:i};
 const k=S.C.filter(mgShown).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||a.name.localeCompare(b.name,'de')).map(c=>{const mp=mpOf(c);
  return{n:c.name,d:c.date||'',st:Object.keys(mp.l).sort((a,b)=>pos(a)-pos(b)).map(key=>{const v=vs.find(q=>q.k===key);return{k:key,n:vName(key),g:v?v.g:'',u:mp.l[key][0],s:mp.l[key][1].map(([nr,t,u])=>({nr,t,u}))}}),og:(mp.og||[]).map(([nr,t,f])=>({nr,t,f:f.map(([n,u])=>({n,u}))}))}});
 return{v:1,t:new Date().toISOString(),ml:mpLink(),k}}
const b64=s=>btoa(unescape(encodeURIComponent(s)));
async function ghReq(path,o={}){const t=o.tok||ghTok();if(!t)throw new Error('Es ist kein GitHub-Zugang hinterlegt');
 const r=await fetch('https://api.github.com'+path,{...o,cache:'no-store',headers:{Authorization:'Bearer '+t,Accept:'application/vnd.github+json',...(o.body?{'Content-Type':'application/json'}:{})}});
 if(r.status===404&&(!o.method||o.method==='GET'))return null;
 if(!r.ok){let m='';try{m=(await r.json()).message||''}catch{}const e=new Error(r.status===401?'Der GitHub-Zugang ist ungültig oder abgelaufen':r.status===403||r.status===404?`Kein Schreibrecht auf «${mgRepo()}» (beim Token das Repository und «Contents: Read and write» prüfen)`:`GitHub-Fehler ${r.status}${m?': '+m:''}`);e.status=r.status;throw e}
 return r.json()}
async function mgPublish(quiet){if(!ghTok()){if(!quiet)toast('Zuerst in den Einstellungen den GitHub-Zugang hinterlegen',1);return false}
 const repo=mgRepo(),body=JSON.stringify(mgData(),null,1);
 for(let t=0;;t++){const cur=await ghReq(`/repos/${repo}/contents/${MGF}`);
  try{await ghReq(`/repos/${repo}/contents/${MGF}`,{method:'PUT',body:JSON.stringify({message:'Mitgliederseite: Linkliste aktualisiert',content:b64(body),...(cur&&cur.sha?{sha:cur.sha}:{})})});break}
  catch(e){if((e.status===409||e.status===422)&&t<2)continue;throw e}}
 mgSet({t:new Date().toISOString()});saveM();return true}
// im Hintergrund veröffentlichen (z. B. nach Löschen oder Umbenennen eines Konzerts), Fehler als Meldung
const mgPubBg=()=>{if(ghTok())enq('Mitgliederseite',async()=>{try{await mgPublish(1);if(S.view==='concerts'||S.view==='settings')render()}catch(e){toast('Mitgliederseite nicht aktualisiert: '+e.message,1)}})};

Object.assign(A,{
 mpDlg(){const c=cur();if(!c)return;const o=(mpOf(c)||{}).o||{paper:'A4',grow:true},d=$('#dlg');d.className='';
  d.innerHTML=`<h2>Mappen für Mitglieder</h2><p class="mu mb10">Pro Stimme eine PDF mit dem ganzen Programm und ein Ordner mit den Stücken einzeln, im Konzertordner unter «${MPD}». Bestehende Mappen werden überschrieben, ihre Links bleiben gleich.${ghTok()?' Danach wird die Mitgliederseite aktualisiert.':''}</p>
  <label>Papier<select id="mp_p">${[['A4','A4 (für Drucker zu Hause)'],['auto','Automatisch: A4, Karten A5'],['A5','A5']].map(([v,l])=>`<option value="${v}"${o.paper===v?' selected':''}>${l}</option>`).join('')}</select></label>
  <label class="ck"><input type="checkbox" id="mp_g"${o.grow!==false?' checked':''}> Kleine Stimmen (z. B. A5) auf das Papier vergrössern</label>
  <div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="mpGo">Mappen erstellen</button></div>`;d.showModal()},
 async mpGo(){const c=cur(),o={paper:$('#mp_p').value,grow:$('#mp_g').checked};$('#dlg').close();
  const{xs,org}=mpPieces(c);if(!xs.length&&!org.length)return toast('Kein Stück im Programm hat PDFs.',1);
  const r=await work('Mappen werden erstellt …',()=>mpMake(c,o));
  S.M.concerts[c.name]={...(S.M.concerts[c.name]||{}),mp:{d:new Date().toISOString(),sig:mpSig(c,o),o,n:r.n,skip:r.skip,l:r.l,og:r.og}};saveM();
  let pub=false,err='';if(ghTok()&&mgShown(c)){try{pub=await work('Mitgliederseite wird aktualisiert …',()=>mgPublish(1))}catch(e){err=e.message}}
  render();toast(`Mappen für ${pl(r.n,'Stimme','Stimmen')} erstellt`+(r.og.length?`, ${pl(r.og.length,'Stück','Stücke')} als ganze PDFs`:'')+(r.skip.length?`, ${pl(r.skip.length,'Stück','Stücke')} nicht dabei`:'')+(pub?', Mitgliederseite aktualisiert':'')+(err?'. Mitgliederseite nicht aktualisiert: '+err:''),!!err)},
 async mpOpen(){const c=cur();if(!c||!c.dir)return;try{const d=await c.dir.getDirectoryHandle(MPD),j=await gf(`/drives/${d.drive}/items/${d.id}?$select=webUrl`);if(j.webUrl)window.open(j.webUrl,'_blank','noopener')}catch{toast('Der Ordner «Mappen» wurde nicht gefunden. Bitte die Mappen neu erstellen.',1)}},
 async mgPub(){try{if(await work('Mitgliederseite wird aktualisiert …',()=>mgPublish()))toast('Mitgliederseite aktualisiert')}catch(e){toast('Mitgliederseite nicht aktualisiert: '+e.message,1)}render()},
 mgOpen(){window.open(mgUrl(),'_blank','noopener')},
 async mgCopy(){try{await navigator.clipboard.writeText(mgUrl());toast('Link zur Mitgliederseite kopiert')}catch{toast('Kopieren nicht möglich. Link: '+mgUrl(),1)}},
 mgRepoDlg(){const d=$('#dlg');d.className='';d.innerHTML=`<h2>Linkliste auf GitHub</h2><p class="mu mb10">Öffentliches Repository, in das die App die Datei «${MGF}» schreibt. Die Mitgliederseite liest sie von dort. Standard: ${esc(MG_REPO)}.</p>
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
 // Ordnerlink auf «Aktuelle Literatur»: einfügen oder von OneDrive erstellen lassen
 mlDlg(){const d=$('#dlg');d.className='';d.innerHTML=`<h2>Ordner «Aktuelle Literatur»</h2><p class="mu mb10">Nur-Lesen-Link auf den ganzen Ordner (freiwillig). Er erscheint auf der Mitgliederseite unten als «Alle Ordner in OneDrive».</p>
  <label>Link<input id="ml_v" value="${esc(mpLink())}" placeholder="https://1drv.ms/…" autocomplete="off"></label>
  <button class="b sm" data-a="mlMake">Neuen Link von OneDrive erstellen lassen</button>
  <div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="mlSave">Speichern</button></div>`;d.showModal();$('#ml_v').focus()},
 async mlMake(){if(!S.lit)return toast('Den Ordner «Aktuelle Literatur» gibt es noch nicht. Bitte zuerst ein Konzert anlegen.',1);
  try{const j=await work('Link wird erstellt …',()=>gf(S.lit.base()+'/createLink',{method:'POST',headers:JH,body:JSON.stringify({type:'view',scope:'anonymous'})}));const u=j&&j.link&&j.link.webUrl;if(!u)throw new Error('OneDrive hat keinen Link geliefert');$('#ml_v').value=u}
  catch(e){toast('Link konnte nicht erstellt werden ('+e.message+'). Bitte den Link in OneDrive erstellen und hier einfügen.',1)}},
 mlSave(){const v=$('#ml_v').value.trim();if(v&&!/^https:\/\//i.test(v))return toast('Bitte einen Link einfügen, der mit https:// beginnt',1);S.M.cfg={...(S.M.cfg||{}),ml:v};if(!v)delete S.M.cfg.ml;saveM();$('#dlg').close();render();toast('Gespeichert');mgPubBg()},
 async mlCopy(){try{await navigator.clipboard.writeText(mpLink());toast('Link kopiert')}catch{toast('Kopieren nicht möglich. Link: '+mpLink(),1)}},
});
SAFE.add('mlCopy');SAFE.add('mpOpen');SAFE.add('mgCopy');SAFE.add('mgOpen');
