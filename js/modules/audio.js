// Modul Demoaufnahmen: Ordner «Audio» pro Konzert
async function loadAudio(c){if(S.stale||!c||!c.audio||c.au)return;try{c.au=(await rest(c.audio)).filter(([n,h])=>h.kind==='file').map(([n,h])=>({n,h})).sort((a,b)=>a.n.localeCompare(b.n,'de'))}catch(e){c.au=[];toast('Audio-Ordner konnte nicht gelesen werden: '+e.message,1)}if(S.view==='concerts'&&S.cid===c.name)(typeof lvRender==='function'?lvRender:render)()}
// Dauer der Stücke ohne Dauer automatisch aus passenden Demoaufnahmen übernehmen (Dateiname enthält den Titel, z. B.
// «03 A Moléson.mp3»). Läuft im Hintergrund, einmal pro Konzert und Sitzung bzw. nach dem Hochladen.
// Länge der Aufnahmen (Sekunden) aus den OneDrive-Angaben, im Hintergrund gelesen; a.du, zwischengespeichert pro Datei-ID
const ADU=new Map();
async function audDurs(c){if(!c||!c.au||typeof audioDur!=='function')return;let ch=0;
 for(const a of c.au){if(a.du!=null||!a.h||!a.h.id)continue;if(ADU.has(a.h.id)){a.du=ADU.get(a.h.id);ch=1;continue}
  try{a.du=Math.round(await audioDur(a.h))||0}catch{a.du=0}ADU.set(a.h.id,a.du);ch=1}
 if(ch&&S.view==='concerts'&&S.cid===c.name)render()}
const anorm=s=>norm(String(s).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss'));
// Zuordnung von Hand: S.M.concerts[Konzert].am = {Dateiname: Stück-ID oder '-' (keinem Stück)}; sonst automatisch über den Namen
const amOf=c=>(S.M.concerts[c.name]||{}).am||{};
function audioAuto(c,x){const t=anorm(m(x).title);if(t.length<3)return null;const am=amOf(c);
 const ns=(c.au||[]).filter(a=>!am[a.n]).map(a=>[a,anorm(a.n.replace(/\.[a-z0-9]+$/i,'').replace(/^\d+\s*[-_.]?\s*/,''))]).filter(([a,n])=>n&&(n===t||n.includes(t)||(n.length>=4&&t.includes(n))));
 if(ns.length===1)return ns[0][0];const eq=ns.filter(([a,n])=>n===t);return eq.length===1?eq[0][0]:null}
function audioFor(c,x){const am=amOf(c);return(c.au||[]).find(a=>am[a.n]===x.id)||audioAuto(c,x)}
// Stück, zu dem eine Aufnahme gehört (von Hand oder automatisch), oder null
function pieceOfAudio(c,a){const v=amOf(c)[a.n];if(v)return v==='-'?null:byId(v)||null;
 for(const i of c.items){const x=byId(srcOf(c,i));if(x&&audioAuto(c,x)===a)return x}return null}
async function autoDur(c,force){if(!c||!c.au||!c.au.length||typeof audioDur!=='function'||(c.adt&&!force))return;c.adt=1;let n=0;const ds=[];
 for(const i of c.items){const x=byId(srcOf(c,i));if(!x||m(x).dur)continue;const a=audioFor(c,x);if(!a)continue;
  try{const s=a.du||Math.round(await audioDur(a.h));if(s>0&&!m(x).dur){S.M.pieces[x.id]={...S.M.pieces[x.id],dur:s};n++;ds.push(x)}}catch(e){console.warn('Dauer nicht lesbar:',a.n,e)}}
 if(!n)return;{const sv=saveM();for(const x of ds)lgS(sv,x,`Dauer aus der Demoaufnahme übernommen: ${fmtDur(m(x).dur)}`,{a:1})}render();toast(`Dauer für ${pl(n,'Stück','Stücke')} aus den Demoaufnahmen übernommen`);if(typeof mgPubBg==='function'&&mgShown(c))mgPubBg()}
const audSel=(c,a,i)=>{if(!c.items.length)return'';const v=amOf(c)[a.n]||'',px=v?null:pieceOfAudio(c,a);
 return`<select class="wa" data-v="${i}" onchange="A.amap(this)" title="Zu welchem Stück gehört diese Aufnahme?" aria-label="Stück zur Aufnahme"><option value="">${px?'Automatisch: '+esc(m(px).title):'Keinem Stück zugeordnet'}</option>${c.items.map(it=>{const x=byId(srcOf(c,it));return x?`<option value="${esc(x.id)}" ${v===x.id?'selected':''}>${esc(m(x).title)}</option>`:''}).join('')}<option value="-" ${v==='-'?'selected':''}>Zu keinem Stück</option></select>`};
const audioPan=c=>`<div class="pan"><h3>Demoaufnahmen</h3>${c.ha&&!c.au?'<span class="mu">Wird geladen …</span>':(c.au||[]).map((a,i)=>`<div class="wrap it"><span><a data-a="aplay" data-v="${i}">▶ ${esc(a.n)}</a>${a.du?` <small class="mu">${fmtDur(a.du)}</small>`:''}</span>${audSel(c,a,i)}<button class="mini del" data-a="adel" data-v="${i}" title="Aufnahme löschen" aria-label="Aufnahme löschen">${IC.del}</button><div id="au${i}" class="full"></div></div>`).join('')||'<span class="mu">Noch keine Aufnahmen. Der Ordner «Audio» wird beim ersten Hochladen im Konzertordner angelegt, er wird nicht nummeriert.</span>'}<div class="mt"><button class="b" data-a="aadd">Aufnahmen hinzufügen</button></div></div>`;
Object.assign(A,{
 // Aufnahme von Hand einem Stück zuordnen; hat das Stück noch keine Dauer, wird die Länge der Aufnahme übernommen
 async amap(el){try{const c=cur(),a=c.au[+el.dataset.v],v=el.value,o=S.M.concerts[c.name]||(S.M.concerts[c.name]={}),am={...(o.am||{})};
  for(const k of Object.keys(am))if(v&&v!=='-'&&am[k]===v)delete am[k];if(v)am[a.n]=v;else delete am[a.n];o.am=am;c.am=am;
  let msg=v==='-'?'Aufnahme keinem Stück zugeordnet':v?'Aufnahme zugeordnet':'Zuordnung wieder automatisch';
  const x=v&&v!=='-'?byId(v):null;if(x){if(a.du==null)await audDurs(c);
   if(a.du&&!m(x).dur){S.M.pieces[x.id]={...S.M.pieces[x.id],dur:a.du};msg+=', Dauer '+fmtDur(a.du)+' übernommen'}
   else if(a.du&&m(x).dur!==a.du&&await sure('Dauer ersetzen?',`«${esc(m(x).title)}» hat schon die Dauer ${fmtDur(m(x).dur)}. Durch die Länge der Aufnahme (${fmtDur(a.du)}) ersetzen?`,'Ersetzen')){S.M.pieces[x.id]={...S.M.pieces[x.id],dur:a.du};msg+=', Dauer ersetzt'}}
  else await autoDur(c,1);
  lgK(saveM(),c,`Aufnahme «${a.n}»: `+(v==='-'?'keinem Stück zugeordnet':v?`«${x?m(x).title:v}» zugeordnet`:'Zuordnung wieder automatisch')+(/Dauer/.test(msg)?`, Dauer ${fmtDur(a.du)} übernommen`:''),x?{x:[x.id]}:{});render();toast(msg)}catch(e){toast(e.message||String(e),1)}},
 async aadd(){const c=cur(),fs=await pickFiles('audio/*,.mp3,.m4a,.wav,.flac,.ogg,.aac,.wma,.aif,.aiff',true);if(!fs.length)return;let n=0;const an=[];
  await work('Aufnahmen werden hochgeladen …',async()=>{if(!c.audio)c.audio=await c.dir.getDirectoryHandle('Audio',{create:true});await loadAudio(c);c.au=c.au||[];for(let k=0;k<fs.length;k++){const f=fs[k];if(c.au.some(a=>a.n.toLowerCase()===f.name.toLowerCase())){toast(f.name+' gibt es schon im Audio-Ordner',1);continue}const h=await put(c.audio,f.name,f,p=>prog(`«${f.name}» (${k+1} von ${fs.length}): ${Math.round(p*100)} %`,(k+p)/fs.length));c.au.push({n:f.name,h});n++;an.push(f.name)}});
  c.ha=true;c.au.sort((a,b)=>a.n.localeCompare(b.n,'de'));render();if(n){lgK(1,c,'Demoaufnahmen hochgeladen: '+an.join(', '));toast(pl(n,'Aufnahme','Aufnahmen')+' hochgeladen');audDurs(c).then(()=>autoDur(c,1));if(typeof mgPubBg==='function'&&mgShown(c))mgPubBg()}},
 async aplay(i){const c=cur(),a=c.au[+i],j=await work('Aufnahme wird vorbereitet …',()=>gf(`/drives/${a.h.drive}/items/${a.h.id}`)),u=j['@microsoft.graph.downloadUrl']||j['@content.downloadUrl'];if(!u)throw new Error('OneDrive hat keinen Abspiel-Link geliefert');const el=$('#au'+i);el.innerHTML=`<audio controls preload="auto" src="${esc(u)}" class="aud"></audio><small class="mu"></small><a class="b sm" href="${esc(u)}" target="_blank" rel="noopener">Herunterladen</a>`;const au=el.querySelector('audio');au.onerror=()=>{el.querySelector('small').textContent='Abspielen nicht möglich (Format vom Browser nicht unterstützt oder Link abgelaufen). Bitte «Herunterladen» verwenden.'};au.play().catch(()=>{})},
 async adel(i){const c=cur(),a=c.au[+i];if(!await sure('Aufnahme löschen?',`«${esc(a.n)}» wird endgültig aus dem Ordner «Audio» gelöscht.`))return;c.au.splice(+i,1);const o=S.M.concerts[c.name];if(o&&o.am&&o.am[a.n]){delete o.am[a.n];c.am=o.am;saveM()}render();lgK(enq('Aufnahme löschen',async()=>{await a.h.del();return 1}),c,`Demoaufnahme gelöscht: ${a.n}`);toast('Aufnahme gelöscht');if(typeof mgPubBg==='function'&&mgShown(c))mgPubBg()},
});
