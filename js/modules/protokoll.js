// Modul Protokoll: wer hat wann was geändert. Eine Datei pro Monat im Archiv: _protokoll/2026-12.json = {v:1, e:[Einträge]}
// (eigene Dateien, damit _notenarchiv.json klein bleibt und ältere App-Versionen das Protokoll nicht löschen).
// Eintrag: {id, d: Zeit (ISO), n: Name, u: Konto, k: 's' Stück | 'k' Konzert | 'e' Einstellungen, i: Stück-ID bzw. Konzertname,
//  o: Titel, t: was geändert wurde, x: [beteiligte Stück-IDs], pv: frühere ID bei Umbenennung, a: 1 = von der App selbst, z: 1 = Wiederholungen zusammenfassen}
// Verwenden: lgS(saveM(), x, 'Text') bzw. lgK(…, c, 'Text'), lgE(…, 'Bereich', 'Text'): schreibt erst, wenn die Änderung gespeichert ist.
const PRD='_protokoll';
const prKey=()=>'na_prot:'+S.root.id;
// Noch nicht geschriebene Einträge liegen im Browser, damit beim Schliessen oder ohne Internet nichts verloren geht
let prMem=[];
const prBuf=()=>{try{return JSON.parse(localStorage.getItem(prKey())||'[]')}catch{return prMem}};
const prSet=a=>{prMem=a;try{a.length?localStorage.setItem(prKey(),JSON.stringify(a)):localStorage.removeItem(prKey())}catch{}};
// gleiche Änderung kurz hintereinander (z. B. mehrmals ↑ im Programm): nur die Zeit nachführen
const prSame=(a,b)=>!!(a&&b.z&&a.z&&a.u===b.u&&a.k===b.k&&a.i===b.i&&a.t===b.t&&Date.parse(b.d)-Date.parse(a.d)<6e5);
function prot(e){if(!S.root)return;const b=prBuf(),n={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),d:new Date().toISOString(),n:acct&&(acct.name||acct.username)||'',u:acct&&acct.username||'',...e};
 const l=b[b.length-1];if(prSame(l,n))l.d=n.d;else b.push(n);prSet(b.slice(-1000));clearTimeout(prot.t);prot.t=setTimeout(prFlush,1500);if(prVis())render()}
const lg=(p,e)=>Promise.resolve(p).then(ok=>{if(ok)prot(e)});
const lgS=(p,x,t,o)=>lg(p,{k:'s',i:x.id,o:m(x).title,t,...o}),lgK=(p,c,t,o)=>lg(p,{k:'k',i:c.name,o:c.name,t,...o}),lgE=(p,o,t)=>lg(p,{k:'e',i:'',o,t});
// Unterschiede zweier Angaben als Text: «Komponist: «A» → «B»»
const PRF=[['title','Titel'],['composer','Komponist'],['arranger','Arrangeur'],['instr','Besetzung'],['difficulty','Schwierigkeit'],['dur','Dauer'],['notes','Bemerkungen']];
const prDiff=(a,b)=>PRF.filter(([k])=>(a[k]||'')!==(b[k]||'')).map(([k,l])=>{const f=v=>{v=k==='dur'?fmtDur(v):String(v||'');return v?`«${v.length>60?v.slice(0,60)+'…':v}»`:'leer'};return`${l}: ${f(a[k])} → ${f(b[k])}`});

/* ---------- Schreiben und Lesen ---------- */
const prMonth=d=>new Date(d).toLocaleDateString('sv-SE').slice(0,7);
async function prRead(dir,mo){let it;try{it=await gf(`${dir.base()}:/${mo}.json?$select=id,eTag`)}catch(e){if(e.status===404)return{tag:null,e:[]};throw e}
 return{tag:it.eTag,e:JSON.parse(await(await gf(`/drives/${dir.drive}/items/${it.id}/content`,{},1)).text()).e||[]}}
// Einträge anhängen; hat gleichzeitig jemand anderes geschrieben (412/409), neu lesen und nochmals
async function prWrite(dir,mo,add){for(let t=0;;t++){const f=await prRead(dir,mo),e=f.e,have=new Set(e.map(q=>q.id));
  for(const n of add){if(have.has(n.id))continue;const l=e[e.length-1];if(prSame(l,n))l.d=n.d;else e.push(n)}
  try{await gf(`${dir.base()}:/${mo}.json:/content${f.tag?'':'?@microsoft.graph.conflictBehavior=fail'}`,{method:'PUT',headers:{'Content-Type':'application/octet-stream',...(f.tag?{'If-Match':f.tag}:{})},body:JSON.stringify({v:1,e})});return}
  catch(x){if((x.status!==412&&x.status!==409)||t>=5)throw x;await new Promise(o=>setTimeout(o,200+Math.random()*600))}}}
function prFlush(){const r=S.root;if(!r||!prBuf().length||prFlush.on)return;prFlush.on=1;
 enq('Protokoll',async()=>{try{if(S.root!==r)return;const b=prBuf(),g=new Map(),dir=await r.getDirectoryHandle(PRD,{create:true});for(const e of b){const k=prMonth(e.d);g.set(k,[...(g.get(k)||[]),e])}
  for(const[mo,a]of g){await prWrite(dir,mo,a);const ids=new Set(a.map(e=>e.id));if(S.root!==r)return;prSet(prBuf().filter(e=>!ids.has(e.id)));if(PR&&PR.id===r.id){PR.ent.set(mo,[...(PR.ent.get(mo)||[]),...a]);if(!PR.mon.includes(mo))PR.mon.unshift(mo)}}}
  finally{prFlush.on=0}},1)}

/* ---------- Ansicht ---------- */
// PR: gelesenes Protokoll {id: Ordner, mon: [Monate, neueste zuerst], ent: Map(Monat → Einträge), busy, err}; S.pf = Verlauf eines Stücks oder Konzerts
let PR=null;
const prVis=()=>S.view==='settings'&&S.stab==='prot';
async function prOpen(){const r=S.root,o=PR={id:r.id,mon:[],ent:new Map(),busy:true,err:''};
 try{prFlush();let dir=null;try{dir=await r.getDirectoryHandle(PRD)}catch(e){if(e.name!=='NotFoundError')throw e}
  if(dir){o.dir=dir;o.mon=(await rest(dir)).map(([n])=>(n.match(/^(\d{4}-\d{2})\.json$/)||[])[1]).filter(Boolean).sort().reverse();await prMore(o,S.pf?24:1)}}
 catch(e){o.err=e.message}o.busy=false;if(PR===o&&prVis())render()}
async function prMore(o,n){const l=o.mon.filter(k=>!o.ent.has(k)).slice(0,n),got=await Promise.all(l.map(k=>prRead(o.dir,k)));l.forEach((k,i)=>o.ent.set(k,got[i].e))}
// alle geladenen Einträge, neueste zuerst, jeder einmal
function prAll(){const s=new Map();for(const a of[...(PR?PR.ent.values():[]),prBuf()])for(const e of a)s.set(e.id,e);return[...s.values()].sort((a,b)=>b.d.localeCompare(a.d))}
// Verlauf: auch Einträge unter früheren Namen und Konzert-Einträge zu diesem Stück
function prOf(l,f){const ids=new Set([f.i]);return l.filter(e=>{const hit=e.k===f.k&&ids.has(e.i)||f.k==='s'&&(e.x||[]).some(i=>ids.has(i));if(hit&&e.k===f.k&&e.pv)ids.add(e.pv);return hit})}
const PK={s:'Stück',k:'Konzert',e:'Einstellungen'};
function prRows(){let l=prAll();if(S.pf)l=prOf(l,S.pf);else if(S.pk)l=l.filter(e=>e.k===S.pk);if(S.pu)l=l.filter(e=>e.u===S.pu);const q=(S.pq||'').trim();if(q){const h=hits(q);l=l.filter(e=>h(`${e.o} ${e.t} ${e.n}`))}
 if(!l.length)return`<div class="pan"><span class="mu">${PR&&PR.busy?'Protokoll wird geladen …':q||S.pu||S.pk||S.pf?'Keine passenden Einträge.':'Noch keine Einträge. Ab jetzt erscheint hier jede Änderung, die mit der App gemacht wird.'}</span></div>`;
 const day=d=>new Date(d).toLocaleDateString('de-CH',{weekday:'long',day:'numeric',month:'long',year:'numeric'});let last='',h='',n=0;
 for(const e of l.slice(0,500)){const k=day(e.d);if(k!==last){h+=(last?'</div>':'')+`<div class="pan prd"><h3>${esc(k)}</h3>`;last=k}n++;
  const go=e.k==='s'&&byId(e.i)?['sel',e.i]:e.k==='k'&&S.C.some(c=>c.name===e.i)?['csel',e.i]:null;
  h+=`<div class="it prr"><time>${new Date(e.d).toLocaleTimeString('de-CH',{hour:'2-digit',minute:'2-digit'})}</time><span><b>${go?`<a data-a="${go[0]}" data-v="${esc(go[1])}">${esc(e.o)}</a>`:esc(e.o)}</b><span class="prt">${esc(e.t)}</span><small><b>${esc(e.n||'Unbekannt')}</b>${e.a?' · automatisch':''} · ${PK[e.k]||''}</small></span></div>`}
 return h+'</div>'+(l.length>n?`<p class="mu">Es werden die neuesten ${n} von ${l.length} Einträgen gezeigt. Suche eingrenzen, um ältere zu sehen.</p>`:'')}
// Reiter «Protokoll» in den Einstellungen; prNew: beim Öffnen frisch lesen und ohne Verlauf-Einschränkung beginnen
const prNew=()=>{S.pf=null;if(PR&&!PR.busy)PR=null};
function prPan(){if(!PR||PR.id!==S.root.id)prOpen();
 const us=new Map(prAll().map(e=>[e.u,e.n||e.u])),nx=PR.mon.find(k=>!PR.ent.has(k)),mn=k=>new Date(k+'-15').toLocaleDateString('de-CH',{month:'long',year:'numeric'});
 return`<div class="prtop"><div class="row sp mb10"><h3>${S.pf?`Verlauf: ${esc(S.pf.o)}`:'Protokoll'}</h3>${S.pf?'<button class="b sm" data-a="prGo">Ganzes Protokoll</button>':''}</div>
 <div class="row mb prf">${S.pf?'':seg('prK',S.pk||'',[['','Alles'],['s','Stücke'],['k','Konzerte'],['e','Einstellungen']])}<select id="pru" class="wa" aria-label="Person"><option value="">Alle Personen</option>${[...us].map(([u,n])=>`<option value="${esc(u)}"${S.pu===u?' selected':''}>${esc(n)}</option>`).join('')}</select><input id="prq" class="f1" placeholder="Im Protokoll suchen …" value="${esc(S.pq||'')}" autocomplete="off" aria-label="Im Protokoll suchen"></div>
 ${PR.err?`<div class="warn">Das Protokoll konnte nicht gelesen werden: ${esc(PR.err)}</div>`:''}<div id="prl">${prRows()}</div>${nx?`<button class="b" data-a="prMore">${esc(mn(nx))} laden</button>`:''}</div>`}
document.addEventListener('input',e=>{if(e.target.id==='prq'){S.pq=e.target.value;$('#prl').innerHTML=prRows();tabs()}});
document.addEventListener('change',e=>{if(e.target.id==='pru'){S.pu=e.target.value;render()}});
Object.assign(A,{
 prK(v){S.pk=v;render()},
 async prMore(){const o=PR;await work('Protokoll wird geladen …',()=>prMore(o,1));render()},
 // Verlauf eines Stücks ('s') oder Konzerts ('k') aus dem Menü ⋯
 prShow(k){const x=k==='s'?byId(S.sel):cur();if(!x)return;S.pm=false;S.pu=S.pq='';S.pf={k,i:k==='s'?x.id:x.name,o:k==='s'?m(x).title:x.name};S.view='settings';S.stab='prot';S.sel=null;PR=null;render()},
 prGo(){prNew();S.view='settings';S.stab='prot';S.sel=null;render()},
});
for(const k of['prK','prMore','prShow','prGo'])SAFE.add(k);LEAVE.add('prShow');LEAVE.add('prGo');
