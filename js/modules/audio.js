// Modul Demoaufnahmen: Ordner «Audio» pro Konzert
async function loadAudio(c){if(S.stale||!c||!c.audio||c.au)return;try{c.au=(await rest(c.audio)).filter(([n,h])=>h.kind==='file').map(([n,h])=>({n,h})).sort((a,b)=>a.n.localeCompare(b.n,'de'))}catch(e){c.au=[];toast('Audio-Ordner konnte nicht gelesen werden: '+e.message,1)}if(S.view==='concerts'&&S.cid===c.name)render()}
// Dauer der Stücke ohne Dauer automatisch aus passenden Demoaufnahmen übernehmen (Dateiname enthält den Titel, z. B.
// «03 A Moléson.mp3»). Läuft im Hintergrund, einmal pro Konzert und Sitzung bzw. nach dem Hochladen.
// Länge der Aufnahmen (Sekunden) aus den OneDrive-Angaben, im Hintergrund gelesen; a.du, zwischengespeichert pro Datei-ID
const ADU=new Map();
async function audDurs(c){if(!c||!c.au||typeof audioDur!=='function')return;let ch=0;
 for(const a of c.au){if(a.du!=null||!a.h||!a.h.id)continue;if(ADU.has(a.h.id)){a.du=ADU.get(a.h.id);ch=1;continue}
  try{a.du=Math.round(await audioDur(a.h))||0}catch{a.du=0}ADU.set(a.h.id,a.du);ch=1}
 if(ch&&S.view==='concerts'&&S.cid===c.name)render()}
const anorm=s=>norm(String(s).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss'));
function audioFor(c,x){const t=anorm(m(x).title);if(t.length<3)return null;
 const ns=(c.au||[]).map(a=>[a,anorm(a.n.replace(/\.[a-z0-9]+$/i,'').replace(/^\d+\s*[-_.]?\s*/,''))]).filter(([a,n])=>n&&(n===t||n.includes(t)||(n.length>=4&&t.includes(n))));
 if(ns.length===1)return ns[0][0];const eq=ns.filter(([a,n])=>n===t);return eq.length===1?eq[0][0]:null}
async function autoDur(c,force){if(!c||!c.au||!c.au.length||typeof audioDur!=='function'||(c.adt&&!force))return;c.adt=1;let n=0;
 for(const i of c.items){const x=byId(srcOf(c,i));if(!x||m(x).dur)continue;const a=audioFor(c,x);if(!a)continue;
  try{const s=a.du||Math.round(await audioDur(a.h));if(s>0&&!m(x).dur){S.M.pieces[x.id]={...S.M.pieces[x.id],dur:s};n++}}catch(e){console.warn('Dauer nicht lesbar:',a.n,e)}}
 if(!n)return;saveM();render();toast(`Dauer für ${pl(n,'Stück','Stücke')} aus den Demoaufnahmen übernommen`);if(typeof mgPubBg==='function'&&mgShown(c))mgPubBg()}
const audioPan=c=>`<div class="pan"><h3>Demoaufnahmen</h3>${c.ha&&!c.au?'<span class="mu">Wird geladen …</span>':(c.au||[]).map((a,i)=>`<div class="wrap it"><span><a data-a="aplay" data-v="${i}">▶ ${esc(a.n)}</a>${a.du?` <small class="mu">${fmtDur(a.du)}</small>`:''}</span><button class="mini del" data-a="adel" data-v="${i}" title="Aufnahme löschen" aria-label="Aufnahme löschen">${IC.del}</button><div id="au${i}" class="full"></div></div>`).join('')||'<span class="mu">Noch keine Aufnahmen. Der Ordner «Audio» wird beim ersten Hochladen im Konzertordner angelegt, er wird nicht nummeriert.</span>'}<div class="mt"><button class="b" data-a="aadd">Audiodateien hochladen</button></div></div>`;
Object.assign(A,{
 async aadd(){const c=cur(),fs=await pickFiles('audio/*,.mp3,.m4a,.wav,.flac,.ogg,.aac,.wma,.aif,.aiff',true);if(!fs.length)return;let n=0;
  await work('Aufnahmen werden hochgeladen …',async()=>{if(!c.audio)c.audio=await c.dir.getDirectoryHandle('Audio',{create:true});await loadAudio(c);c.au=c.au||[];for(let k=0;k<fs.length;k++){const f=fs[k];if(c.au.some(a=>a.n.toLowerCase()===f.name.toLowerCase())){toast(f.name+' gibt es schon im Audio-Ordner',1);continue}const h=await put(c.audio,f.name,f,p=>prog(`«${f.name}» (${k+1} von ${fs.length}): ${Math.round(p*100)} %`,(k+p)/fs.length));c.au.push({n:f.name,h});n++}});
  c.ha=true;c.au.sort((a,b)=>a.n.localeCompare(b.n,'de'));render();if(n){toast(pl(n,'Aufnahme','Aufnahmen')+' hochgeladen');audDurs(c).then(()=>autoDur(c,1));if(typeof mgPubBg==='function'&&mgShown(c))mgPubBg()}},
 async aplay(i){const c=cur(),a=c.au[+i],j=await work('Aufnahme wird vorbereitet …',()=>gf(`/drives/${a.h.drive}/items/${a.h.id}`)),u=j['@microsoft.graph.downloadUrl']||j['@content.downloadUrl'];if(!u)throw new Error('OneDrive hat keinen Abspiel-Link geliefert');const el=$('#au'+i);el.innerHTML=`<audio controls preload="auto" src="${esc(u)}" class="aud"></audio><small class="mu"></small><a class="mini" href="${esc(u)}" target="_blank" rel="noopener">Herunterladen</a>`;const au=el.querySelector('audio');au.onerror=()=>{el.querySelector('small').textContent='Abspielen nicht möglich (Format vom Browser nicht unterstützt oder Link abgelaufen). Bitte «Herunterladen» verwenden.'};au.play().catch(()=>{})},
 async adel(i){const c=cur(),a=c.au[+i];if(!await sure('Aufnahme löschen?',`«${esc(a.n)}» wird endgültig aus dem Ordner «Audio» gelöscht.`))return;c.au.splice(+i,1);render();enq('Aufnahme löschen',()=>a.h.del());toast('Aufnahme gelöscht');if(typeof mgPubBg==='function'&&mgShown(c))mgPubBg()},
});
