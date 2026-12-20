// Modul Mappen: Konzertmappen für die Mitglieder im Konzertordner, Unterordner «Mappen».
// Pro Stimme eine PDF mit dem ganzen Programm («Cornet 1 – Konzertname.pdf») und ein Ordner mit den Stücken einzeln
// («Cornet 1/01 - Titel.pdf»), druckfertig mit ntPrint (noten.js). Die Mitglieder öffnen sie über den Nur-Lesen-Link
// auf «Aktuelle Literatur» direkt in OneDrive, ohne Anmeldung und ohne die App.
// Gespeichert in _notenarchiv.json: concerts[name].mp = {d: erstellt (ISO), sig: Prüfsumme, o: {paper, grow}, n: Stimmen,
// skip: [Titel ohne Stimmen]}; Link für Mitglieder (für alle) in cfg.ml.
const MPD='Mappen',MPT='.Mappen-neu';
const mpOf=c=>(S.M.concerts[c.name]||{}).mp||null;
const mpLink=()=>(S.M.cfg&&S.M.cfg.ml)||'';
// Prüfsumme über alles, was den Inhalt der Mappen bestimmt: Name, Programm, Stimmen-Erkennung der Stücke, Besetzung, Darstellung
function mpSig(c,o){const its=c.items.map(i=>{const x=byId(srcOf(c,i)),st=x&&stOf(x);return[base(i),x?x.id:'',st?st.d:'',st&&st.x||0]});
 const s=JSON.stringify([c.name,its,besVoices().map(v=>v.k),o.paper,!!o.grow]);let h=5381;for(let i=0;i<s.length;i++)h=(h*33+s.charCodeAt(i))|0;return(h>>>0).toString(36)}
// Zustand: 'none' | 'ok' | 'old'
const mpState=c=>{const mp=mpOf(c);return!mp?'none':mp.sig===mpSig(c,mp.o||{})?'ok':'old'};
// Stücke des Konzerts in Programmreihenfolge mit Nummer; ohne Stück im Archiv oder ohne Erkennung: skip
function mpPieces(c){const xs=[],skip=[];c.items.forEach((i,n)=>{const x=byId(srcOf(c,i));if(!x)skip.push(base(i)+' (nicht im Archiv)');else if(!stOf(x))skip.push(m(x).title);else xs.push({x,nr:n+1})});return{xs,skip}}

/* ---------- Bereich in der Konzertansicht ---------- */
function mapPan(c){if(!c.items.length)return'';const st=mpState(c),mp=mpOf(c),{skip}=mpPieces(c),ln=mpLink();
 const stat=st==='none'?`<p class="mu mb10">Noch keine Mappen. Die App legt im Konzertordner den Ordner «${MPD}» an: pro Stimme eine PDF mit dem ganzen Programm und einen Ordner mit den Stücken einzeln.</p>`
  :st==='old'?`<div class="warn row sp"><span>Die Mappen sind veraltet: Programm, Stimmen oder Besetzung wurden geändert.</span></div>`
  :`<p class="mu mb10">Mappen für ${pl(mp.n||0,'Stimme','Stimmen')}, erstellt am ${fmt(mp.d.slice(0,10))}${mp.o&&mp.o.paper?' · '+(mp.o.paper==='auto'?'A4/A5':mp.o.paper):''}.</p>`;
 return`<div class="pan"><h3>Für Mitglieder</h3>${stat}
 ${skip.length?`<p class="mu mb10">Nicht in den Mappen (Stimmen nicht erkannt): ${esc(skip.join(', '))}</p>`:''}
 <div class="row"><button class="b" data-a="mpDlg">${st==='none'?'Mappen erstellen':st==='old'?'Mappen aktualisieren':'Mappen neu erstellen'}</button>${mp&&c.dir?'<button class="b" data-a="mpOpen">Mappen in OneDrive öffnen ↗</button>':''}</div>
 <div class="it mt"><span>Link für Mitglieder<small>${ln?esc(ln):'Noch kein Link. Er wird einmal in den Einstellungen hinterlegt und gilt für alle Konzerte.'}</small></span>${ln?'<button class="b sm" data-a="mlCopy">Link kopieren</button>':'<button class="b sm" data-a="nav" data-v="settings">Zu den Einstellungen</button>'}</div></div>`}
// Bereich in den Einstellungen («Für das ganze Archiv»)
const mlPan=()=>{const ln=mpLink();return`<div class="pan"><h3>Link für Mitglieder</h3><p class="mu mb10">Nur-Lesen-Link auf den Ordner «Aktuelle Literatur». Damit öffnen die Mitglieder alle Konzerte und Mappen in OneDrive, ohne Anmeldung. Er gilt für alle Konzerte und lässt sich in jedem Konzert unter «Für Mitglieder» kopieren.</p>
 <div class="it"><span>${ln?`<a href="${esc(ln)}" target="_blank" rel="noopener">${esc(ln)}</a>`:'<span class="mu">Noch kein Link hinterlegt</span>'}</span>${ln?'<button class="b sm" data-a="mlCopy">Link kopieren</button>':''}<button class="b sm" data-a="mlDlg">${ln?'Ändern':'Link hinterlegen'}</button></div></div>`};

/* ---------- Mappen erstellen ---------- */
// Erkennung eines Stücks lesen (_stimmen.json)
async function mpVoices(x){const h=await x.dir.getFileHandle(STF);return JSON.parse(await(await h.getFile()).text()).voices||[]}
async function mpMake(c,o){await needLib('pdflib');const{xs,skip}=mpPieces(c),keys=besVoices().map(v=>v.k),per=new Map();   // Schlüssel → [{nr, t, bytes}]
 if(await has(c.dir,MPT,1))await(await c.dir.getDirectoryHandle(MPT)).del();
 const tmp=await c.dir.getDirectoryHandle(MPT,{create:true}),dirs=new Map(),sub=async k=>dirs.get(k)||(dirs.set(k,await tmp.getDirectoryHandle(fname(vName(k)),{create:true})),dirs.get(k));
 try{
  // Stück für Stück (die Original-PDFs eines Stücks werden nur einmal geladen), pro Stimme eine PDF im Ordner der Stimme
  for(let p=0;p<xs.length;p++){const{x,nr}=xs[p],P=(t,f)=>prog(`${m(x).title}: ${t} (Stück ${p+1} von ${xs.length})`,(p+f)/(xs.length+1));P('Stimmen werden gelesen …',0);
   let vs;try{vs=await mpVoices(x)}catch(e){skip.push(m(x).title);continue}
   const src=srcOfX(x),caches={},ks=keys.filter(k=>vs.some(v=>vBase(v.k)===k));
   for(let q=0;q<ks.length;q++){const k=ks[q],jobs=vs.filter(v=>vBase(v.k)===k).map(v=>({parts:v.parts,src,key:x.id,label:`${m(x).title} – ${v.n}`}));P(vName(k),q/ks.length);
    const r=await ntPrint(jobs,{paper:o.paper,grow:o.grow,caches}),t=fname(m(x).title)||base(c.items[nr-1]);
    await put(await sub(k),`${String(nr).padStart(2,'0')} - ${t}.pdf`,new Blob([r.bytes],{type:'application/pdf'}));
    if(!per.has(k))per.set(k,[]);per.get(k).push(r.bytes)}}
  // ganze Mappe pro Stimme: die Stücke hintereinander
  const ks=keys.filter(k=>per.has(k));
  for(let q=0;q<ks.length;q++){const k=ks[q];prog(`Mappe ${vName(k)} (${q+1} von ${ks.length})`,(xs.length+q/ks.length)/(xs.length+1));
   const out=await PDFLib.PDFDocument.create();for(const b of per.get(k)){const d=await PDFLib.PDFDocument.load(b);for(const pg of await out.copyPages(d,d.getPageIndices()))out.addPage(pg)}
   await put(tmp,`${fname(vName(k))} – ${fname(c.name)}.pdf`,new Blob([await out.save()],{type:'application/pdf'}))}
  // alte Mappen erst jetzt ersetzen
  prog('Mappen werden abgelegt …',1);if(await has(c.dir,MPD,1))await(await c.dir.getDirectoryHandle(MPD)).del();await tmp.rename(MPD);
  return{n:ks.length,skip}}
 catch(e){tmp.del().catch(()=>{});throw e}}

Object.assign(A,{
 mpDlg(){const c=cur();if(!c)return;const o=(mpOf(c)||{}).o||{paper:'A4',grow:true},d=$('#dlg');d.className='';
  d.innerHTML=`<h2>Mappen für Mitglieder</h2><p class="mu mb10">Pro Stimme eine PDF mit dem ganzen Programm und ein Ordner mit den Stücken einzeln, im Konzertordner unter «${MPD}». Bestehende Mappen werden ersetzt.</p>
  <label>Papier<select id="mp_p">${[['A4','A4 (für Drucker zu Hause)'],['auto','Automatisch: A4, Karten A5'],['A5','A5']].map(([v,l])=>`<option value="${v}"${o.paper===v?' selected':''}>${l}</option>`).join('')}</select></label>
  <label class="ck"><input type="checkbox" id="mp_g"${o.grow!==false?' checked':''}> Kleine Stimmen (z. B. A5) auf das Papier vergrössern</label>
  <div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="mpGo">Mappen erstellen</button></div>`;d.showModal()},
 async mpGo(){const c=cur(),o={paper:$('#mp_p').value,grow:$('#mp_g').checked};$('#dlg').close();
  const{xs}=mpPieces(c);if(!xs.length)return toast('Kein Stück im Programm hat erkannte Stimmen. Bitte zuerst die Stimmen erkennen.',1);
  const r=await work('Mappen werden erstellt …',()=>mpMake(c,o));
  S.M.concerts[c.name]={...(S.M.concerts[c.name]||{}),mp:{d:new Date().toISOString(),sig:mpSig(c,o),o,n:r.n,skip:r.skip}};saveM();render();
  toast(`Mappen für ${pl(r.n,'Stimme','Stimmen')} erstellt`+(r.skip.length?`, ${pl(r.skip.length,'Stück','Stücke')} ohne Stimmen nicht dabei`:''))},
 async mpOpen(){const c=cur();if(!c||!c.dir)return;try{const d=await c.dir.getDirectoryHandle(MPD),j=await gf(`/drives/${d.drive}/items/${d.id}?$select=webUrl`);if(j.webUrl)window.open(j.webUrl,'_blank','noopener')}catch{toast('Der Ordner «Mappen» wurde nicht gefunden. Bitte die Mappen neu erstellen.',1)}},
 // Link für Mitglieder: einfügen oder von OneDrive erstellen lassen (Nur ansehen, jeder mit dem Link, auf «Aktuelle Literatur»)
 mlDlg(){const d=$('#dlg');d.className='';d.innerHTML=`<h2>Link für Mitglieder</h2><p class="mu mb10">Nur-Lesen-Link auf den Ordner «Aktuelle Literatur». Damit öffnen die Mitglieder die Konzerte und Mappen in OneDrive, ohne Anmeldung. Gilt für alle Konzerte.</p>
  <label>Link<input id="ml_v" value="${esc(mpLink())}" placeholder="https://1drv.ms/…" autocomplete="off"></label>
  <button class="b sm" data-a="mlMake">Neuen Link von OneDrive erstellen lassen</button>
  <div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="mlSave">Speichern</button></div>`;d.showModal();$('#ml_v').focus()},
 async mlMake(){if(!S.lit)return toast('Den Ordner «Aktuelle Literatur» gibt es noch nicht. Bitte zuerst ein Konzert anlegen.',1);
  try{const j=await work('Link wird erstellt …',()=>gf(S.lit.base()+'/createLink',{method:'POST',headers:JH,body:JSON.stringify({type:'view',scope:'anonymous'})}));const u=j&&j.link&&j.link.webUrl;if(!u)throw new Error('OneDrive hat keinen Link geliefert');$('#ml_v').value=u}
  catch(e){toast('Link konnte nicht erstellt werden ('+e.message+'). Bitte den Link in OneDrive erstellen und hier einfügen.',1)}},
 mlSave(){const v=$('#ml_v').value.trim();if(v&&!/^https:\/\//i.test(v))return toast('Bitte einen Link einfügen, der mit https:// beginnt',1);S.M.cfg={...(S.M.cfg||{}),ml:v};if(!v)delete S.M.cfg.ml;saveM();$('#dlg').close();render();toast('Gespeichert')},
 async mlCopy(){try{await navigator.clipboard.writeText(mpLink());toast('Link kopiert')}catch{toast('Kopieren nicht möglich. Link: '+mpLink(),1)}},
});
SAFE.add('mlCopy');SAFE.add('mpOpen');
