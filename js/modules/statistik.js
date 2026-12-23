// Modul Statistik: Aufführungen und Dauer
// Aufführungen werden in _notenarchiv.json unter «history» gespeichert, getrennt von den Konzertordnern:
//   history[hid] = {name, date, c: Name des Konzerts (leer bei nachgetragenen oder gelöschten Konzerten), items: [{id, t}]}
// Ein Konzert wird automatisch eingetragen, sobald sein Datum vorbei ist (syncHist). Beim Löschen des Konzerts bleibt der Eintrag.

const H=()=>S.M.history||(S.M.history={});
const hid=()=>'h'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const today=()=>new Date().toLocaleDateString('sv-SE');
const hList=()=>Object.entries(H()).map(([k,h])=>({k,...h})).sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name,'de'));
// Aufführungen eines Stücks, neueste zuerst. Das Verzeichnis Stück → Aufführungen gilt nur für den laufenden Aufbau der Seite,
// sonst müsste jede Änderung es nachführen (bei 1500 Stücken würde die Liste sonst 1500-mal alle Aufführungen durchsuchen)
let plI=null;const plays=x=>{if(!plI){plI=new Map();for(const h of hList())for(const i of new Set(h.items.map(i=>i.id)))plI.has(i)?plI.get(i).push(h):plI.set(i,[h]);queueMicrotask(()=>plI=null)}return plI.get(x.id)||[]};
const lastPlay=x=>{const p=plays(x);return p.length?p[0].date:''};
// Titel eines Eintrags: aktueller Titel, sonst der beim Eintragen gespeicherte (für gelöschte Stücke)
const hTitle=i=>{const x=byId(i.id);return x?m(x).title:i.t};

// Vergangene Konzerte in die Aufführungen übernehmen bzw. nachführen. Liefert true, wenn sich etwas geändert hat.
function syncHist(){const h=H(),td=today();let ch=false;
 for(const c of S.C){if((S.M.concerts[c.name]||{}).mv)continue;const e=Object.entries(h).find(([,v])=>v.c===c.name),past=c.date&&c.date<td&&c.items.length;
  if(!past){if(e){delete h[e[0]];ch=true}continue}
  const v={name:c.name,date:c.date,c:c.name,items:c.items.map(i=>{const id=srcOf(c,i),x=byId(id);return{id,t:x?m(x).title:base(i)}})};
  if(!e||JSON.stringify(e[1])!==JSON.stringify(v)){h[e?e[0]:hid()]=v;ch=true}}
 return ch}
// Stück-ID geändert (Umbenennen, anderes Genre)
function histRename(o,n){for(const h of Object.values(H()))for(const i of h.items)if(i.id===o)i.id=n}
// Konzert umbenannt
function histConcert(o,n){for(const h of Object.values(H()))if(h.c===o){h.c=n;h.name=n}}

// Dauer eines Konzertprogramms
function progDur(c){let s=0,miss=0;for(const i of c.items){const x=byId(srcOf(c,i)),d=x&&m(x).dur;if(d)s+=d;else miss++}return{s,miss}}

// Detailansicht eines Stücks
DETAIL.push({id:'auff',label:'Aufführungen',count:x=>plays(x).length||'',html:x=>{const p=plays(x);return`${p.length?`<p class="mu mb6">${p.length}× gespielt, zuletzt am ${fmt(p[0].date)}</p>`+p.map(h=>`<div class="it"><span>${esc(h.name)}<small>${fmt(h.date)}</small></span></div>`).join(''):'<span class="mu">Noch nie an einem Konzert gespielt.</span>'}`}});

// Ansicht «Statistik»: Kennzahlen, Meistgespielt (mit Balken), Aufführungen nach Jahr, Genres, Komponisten, Wiederentdecken. Zeitraum wählbar.
const SP=[['','Alle Jahre'],['10','10 Jahre'],['5','5 Jahre'],['2','2 Jahre']];
function statData(){const all=hList(),from=S.hp?(()=>{const y=new Date();y.setFullYear(y.getFullYear()-+S.hp);return y.toLocaleDateString('sv-SE')})():'',hl=all.filter(h=>h.date>=from),cnt=new Map(),last=new Map();
 for(const h of all)for(const i of h.items)if(!last.has(i.id)||h.date>last.get(i.id))last.set(i.id,h.date);
 for(const h of hl)for(const i of h.items){const r=cnt.get(i.id)||{n:0,last:'',i};r.n++;if(h.date>r.last)r.last=h.date;cnt.set(i.id,r)}
 return{all,hl,cnt,last,from}}
const hbar=(v,max,h)=>`<span class="hbw"><span class="hb" style="width:${Math.max(4,Math.round(v/max*100))}%;--h:${h}"></span></span>`;
VIEWS.statistik=()=>{const{all,hl,cnt,last}=statData(),top=[...cnt.values()].sort((a,b)=>b.n-a.n||b.last.localeCompare(a.last)||hTitle(a.i).localeCompare(hTitle(b.i),'de')),max=top.length?top[0].n:1,
 never=S.data.filter(x=>!last.has(x.id)).length,items=hl.reduce((a,h)=>a+h.items.length,0),
 old=(()=>{const y=new Date();y.setFullYear(y.getFullYear()-5);const lim=y.toLocaleDateString('sv-SE');return S.data.filter(x=>last.has(x.id)&&last.get(x.id)<lim).sort((a,b)=>last.get(a.id).localeCompare(last.get(b.id))).slice(0,8)})(),
 gen=new Map(),comp=new Map();for(const h of hl)for(const i of h.items){const x=byId(i.id);gen.set(x?x.g:'',(gen.get(x?x.g:'')||0)+1);const c=x&&m(x).composer;if(c)comp.set(c,(comp.get(c)||0)+1)}
 const gs=[...gen].filter(([g])=>g).sort((a,b)=>b[1]-a[1]),cs=[...comp].sort((a,b)=>b[1]-a[1]).slice(0,8),gmax=gs.length?gs[0][1]:1,cmax=cs.length?cs[0][1]:1,shown=S.hall?top:top.slice(0,12),years=[...new Set(hl.map(h=>h.date.slice(0,4)))],st=(n,l,a)=>`<div class="st${a?' lnk" '+a:'"'}><b>${n}</b><span>${l}</span></div>`;
 if(!all.length)return`<div class="bar"><h1>Statistik</h1><button class="b p" data-a="hnew">Aufführung nachtragen</button></div><div class="pan"><p class="mu">Noch keine Aufführungen. Konzerte erscheinen hier automatisch, sobald ihr Datum vorbei ist. Ältere Konzerte kannst du mit «Aufführung nachtragen» erfassen.</p></div>`;
 return`<div class="bar"><h1>Statistik</h1><div class="row tools"><div class="seg txt">${SP.map(([v,l])=>`<button class="${(S.hp||'')===v?'on':''}" data-a="hper" data-v="${v}">${l}</button>`).join('')}</div><button class="b p" data-a="hnew">Aufführung nachtragen</button></div></div>
 <div class="stats">${st(hl.length,'Aufführungen')}${st(cnt.size,'verschiedene Stücke gespielt')}${st(hl.length?(items/hl.length).toFixed(1).replace('.0','').replace('.',','):'–','Stücke pro Konzert im Schnitt')}${st(never,'Stücke noch nie gespielt',never?'data-a="flt" data-v="never"':'')}</div>
 <div class="sg"><div class="pan"><h3>Meistgespielt</h3>${shown.map((r,k)=>{const x=byId(r.i.id);return`<div class="hr"${x?` data-a="sel" data-v="${esc(x.id)}"`:''}><span class="hn">${k+1}</span><span class="ht"><b>${esc(hTitle(r.i))}</b><small>${x?esc([m(x).composer,nice(x.g)].filter(Boolean).join(' · ')):'Gelöschtes Stück'}</small></span>${hbar(r.n,max,x?hue(x.g):0)}<span class="hc">${r.n}×</span><small class="hl">${fmt(r.last)}</small></div>`}).join('')||'<span class="mu">Im gewählten Zeitraum keine Aufführungen.</span>'}${top.length>12?`<div class="mt"><button class="b sm" data-a="hall">${S.hall?'Weniger anzeigen':`Alle ${top.length} anzeigen`}</button></div>`:''}</div>
 <div class="pan"><h3>Aufführungen</h3><div class="hpl">${years.map(y=>{const hy=hl.filter(h=>h.date.startsWith(y));return`<h6>${y}</h6>`+hy.map(h=>`<div class="hp" data-a="hshow" data-v="${h.k}"><span>${esc(h.name)}</span><small>${fmt(h.date).slice(0,6)} · ${h.items.length} St.</small></div>`).join('')}).join('')}</div></div></div>
 <div class="sg3"><div class="pan"><h3>Nach Genre</h3>${gs.map(([g,n])=>`<div class="hr2"><span>${esc(nice(g))}</span>${hbar(n,gmax,hue(g))}<span class="hc">${n}</span></div>`).join('')||'<span class="mu">–</span>'}</div>
 <div class="pan"><h3>Komponisten</h3>${cs.map(([c,n])=>`<div class="hr2"><span>${esc(c)}</span>${hbar(n,cmax,220)}<span class="hc">${n}</span></div>`).join('')||'<span class="mu">Noch keine Komponisten erfasst.</span>'}</div>
 <div class="pan"><h3>Wiederentdecken</h3><p class="mu mb6">Gespielt, aber seit über 5 Jahren nicht mehr</p>${old.map(x=>`<div class="hr2" data-a="sel" data-v="${esc(x.id)}"><span>${esc(m(x).title)}</span><small class="mu">zuletzt ${last.get(x.id).slice(0,4)}</small></div>`).join('')||'<span class="mu">Keine solchen Stücke.</span>'}</div></div>`};
NAV.push({view:'statistik',label:'Statistik',count:()=>Object.keys(H()).length||null});

// Dialog für eine Aufführung: anzeigen, nachtragen, bearbeiten
let HE=null; // {k, name, date, items:[{id,t}]}
const hHits=()=>pkHtml(HE.q,'hadd',x=>HE.items.some(i=>i.id===x.id));
PLI.h={mv:'hmv',rm:'hrm',set(o){hKeep();HE.items=o.map(i=>HE.items[i]);hDlg()}};
function hDlg(){const d=$('#dlg');
 d.className='';d.innerHTML=`<h2>${HE.k?'Aufführung bearbeiten':'Aufführung nachtragen'}</h2><label>Name<input id="h_n" value="${esc(HE.name)}" placeholder="z. B. Jahreskonzert 2019"></label><label>Datum<input id="h_d" type="date" max="${today()}" value="${esc(HE.date)}"></label>
 <h3>Programm (${HE.items.length})</h3>${pliHtml('h',HE.items.map(i=>({h:esc(hTitle(i))})))}
 <input id="h_q" class="mt" placeholder="Stück suchen und hinzufügen …" aria-label="Stück suchen und hinzufügen" value="${esc(HE.q||'')}" autocomplete="off"><div id="h_r">${hHits()}</div>
 <div class="row dlgb">${HE.k?'<button class="b dg" data-a="hdel">Löschen</button>':''}<button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="hsave">Speichern</button></div>`;
 if(!d.open)d.showModal()}
const hKeep=()=>{if($('#h_n')){HE.name=$('#h_n').value;HE.date=$('#h_d').value}};
document.addEventListener('input',e=>{if(e.target.id==='h_q'&&HE){HE.q=e.target.value;$('#h_r').innerHTML=hHits()}});

Object.assign(A,{
 hper(v){S.hp=v;render()},
 hall(){S.hall=!S.hall;render()},
 hnew(){HE={k:'',name:'',date:'',items:[],q:''};hDlg();$('#h_n').focus()},
 hshow(k){const h=H()[k];if(!h)return;if(h.c&&S.C.some(c=>c.name===h.c))return A.csel(h.c);HE={k,name:h.name,date:h.date,items:h.items.map(i=>({...i})),q:''};hDlg()},
 hadd(id){hKeep();const x=byId(id);HE.items.push({id,t:m(x).title});HE.q='';hDlg();$('#h_q').focus()},
 hmv(v){hKeep();if(pliSwap(HE.items,v))hDlg()},
 hrm(k){hKeep();HE.items.splice(+k,1);hDlg()},
 async hsave(){hKeep();const name=HE.name.trim();if(!name)return toast('Bitte einen Namen eingeben',1);if(!/^\d{4}-\d{2}-\d{2}$/.test(HE.date))return toast('Bitte ein Datum wählen',1);if(HE.date>today())return toast('Das Datum liegt in der Zukunft. Geplante Konzerte bitte unter «Konzerte» anlegen, sie erscheinen nach dem Konzert von selbst in der Statistik.',1);if(!HE.items.length)return toast('Bitte mindestens ein Stück hinzufügen',1);
  const zw=hList().find(h=>h.k!==HE.k&&h.date===HE.date);
  if(zw&&!await ask('Schon erfasst?',`Am ${fmt(HE.date)} ist schon die Aufführung «${esc(zw.name)}» mit ${pl(zw.items.length,'Stück','Stücken')} eingetragen. Ein zweiter Eintrag zählt die Stücke doppelt.`,[[false,'Abbrechen'],[true,'Trotzdem speichern','p']]))return;
  const old=HE.k&&H()[HE.k];H()[HE.k||hid()]={name,date:HE.date,c:old?old.c:'',items:HE.items.map(i=>({id:i.id,t:hTitle(i)}))};lg(saveM(),{k:'e',i:'',o:'Statistik',t:`Aufführung «${name}» (${fmt(HE.date)}) `+(old?'geändert':'nachgetragen'),x:HE.items.map(i=>i.id)});$('#dlg').close();HE=null;S.view='statistik';render();toast('Aufführung gespeichert')},
 async hdel(){if(!await sure('Aufführung löschen?',`«${esc(HE.name)}» wird aus der Statistik entfernt.`))return;delete H()[HE.k];lgE(saveM(),'Statistik',`Aufführung «${HE.name}» gelöscht`);$('#dlg').close();HE=null;render();toast('Aufführung gelöscht')},
 // Dauer aus einer Demoaufnahme eines Konzerts übernehmen, in dem das Stück vorkommt
 async sugDur(){const x=byId(S.sel),t=norm(m(x).title),cs=S.C.filter(c=>inC(c,x)&&(c.audio||c.ha));if(!cs.length)return toast('Das Stück ist in keinem Konzert mit Demoaufnahmen',1);
  const found=await work('Demoaufnahmen werden gesucht …',async()=>{const o=[];for(const c of cs){if(typeof loadAudio==='function')await loadAudio(c);for(const a of c.au||[]){const n=norm(a.n.replace(/\.[a-z0-9]+$/i,'').replace(/^\d+\s*[-_.]?\s*/,''));if(n&&(n.includes(t)||t.includes(n)))o.push(a)}}return o});
  if(!found.length)return toast('Keine Demoaufnahme mit passendem Namen gefunden',1);
  const a=found.length===1?found[0]:await ask('Welche Aufnahme?','Mehrere Aufnahmen passen zu diesem Stück.',[[null,'Abbrechen'],...found.slice(0,4).map(f=>[f,f.n])]);if(!a)return;
  const s=await work('Dauer wird gelesen …',()=>audioDur(a.h));if(!s)return toast('Die Dauer konnte nicht gelesen werden',1);const e=$('#e_du');if(e)e.value=fmtDur(Math.round(s));toast('Dauer aus «'+a.n+'» übernommen')},
});
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'');
// Dauer einer Audiodatei in Sekunden: zuerst aus den OneDrive-Angaben, sonst aus dem Datei-Kopf
async function audioDur(h){const j=await gf(`/drives/${h.drive}/items/${h.id}`);if(j.audio&&j.audio.duration)return j.audio.duration/1000;const u=j['@microsoft.graph.downloadUrl']||j['@content.downloadUrl'];if(!u)return 0;
 return new Promise(o=>{const a=new Audio();const t=setTimeout(()=>o(0),20000);a.preload='metadata';a.onloadedmetadata=()=>{clearTimeout(t);o(isFinite(a.duration)?a.duration:0)};a.onerror=()=>{clearTimeout(t);o(0)};a.src=u})}
SAFE.add('hper');SAFE.add('hall');
