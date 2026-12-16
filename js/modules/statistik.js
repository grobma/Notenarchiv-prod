// Modul Statistik: Aufführungen und Dauer
// Aufführungen werden in _notenarchiv.json unter «history» gespeichert, getrennt von den Konzertordnern:
//   history[hid] = {name, date, c: Name des Konzerts (leer bei nachgetragenen oder gelöschten Konzerten), items: [{id, t}]}
// Ein Konzert wird automatisch eingetragen, sobald sein Datum vorbei ist (syncHist). Beim Löschen des Konzerts bleibt der Eintrag.

const H=()=>S.M.history||(S.M.history={});
const hid=()=>'h'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const today=()=>new Date().toLocaleDateString('sv-SE');
const hList=()=>Object.entries(H()).map(([k,h])=>({k,...h})).sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name,'de'));
// Aufführungen eines Stücks, neueste zuerst
const plays=x=>hList().filter(h=>h.items.some(i=>i.id===x.id));
const lastPlay=x=>{const p=plays(x);return p.length?p[0].date:''};
// Titel eines Eintrags: aktueller Titel, sonst der beim Eintragen gespeicherte (für gelöschte Stücke)
const hTitle=i=>{const x=byId(i.id);return x?m(x).title:i.t};

// Vergangene Konzerte in die Aufführungen übernehmen bzw. nachführen. Liefert true, wenn sich etwas geändert hat.
function syncHist(){const h=H(),td=today();let ch=false;
 for(const c of S.C){const e=Object.entries(h).find(([,v])=>v.c===c.name),past=c.date&&c.date<td&&c.items.length;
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
DETAIL.push(x=>{const p=plays(x);return`<h3>Aufführungen</h3>${p.length?`<p class="mu mb6">${p.length}× gespielt, zuletzt am ${fmt(p[0].date)}</p>`+p.map(h=>`<div class="it"><span>${esc(h.name)}<small>${fmt(h.date)}</small></span></div>`).join(''):'<span class="mu">Noch nie an einem Konzert gespielt.</span>'}`});

// Ansicht «Statistik»
VIEWS.statistik=()=>{const hl=hList(),cnt=new Map();for(const h of hl)for(const i of h.items){const r=cnt.get(i.id)||{n:0,last:'',i};r.n++;if(h.date>r.last)r.last=h.date;cnt.set(i.id,r)}
 const top=[...cnt.values()].sort((a,b)=>b.n-a.n||b.last.localeCompare(a.last)).slice(0,15),never=S.data.filter(x=>!cnt.has(x.id)).length,years=[...new Set(hl.map(h=>h.date.slice(0,4)))];
 return`<div class="bar"><h1>Statistik<small>${hl.length} Aufführungen</small></h1><button class="b p" data-a="hnew">Aufführung nachtragen</button></div>
 <div class="cg"><div class="pan"><h3>Meistgespielt</h3>${top.map(r=>{const x=byId(r.i.id);return`<div class="it">${x?`<a data-a="sel" data-v="${esc(x.id)}">${esc(hTitle(r.i))}</a>`:`<span>${esc(r.i.t)} <small>gelöscht</small></span>`}<small>${r.n}× · zuletzt ${fmt(r.last)}</small></div>`}).join('')||'<span class="mu">Noch keine Aufführungen.</span>'}${never?`<div class="mt"><a data-a="flt" data-v="never">${never} Stücke noch nie gespielt</a></div>`:''}</div>
 <div class="pan"><h3>Alle Aufführungen</h3>${years.map(y=>`<h6>${y}</h6>`+hl.filter(h=>h.date.startsWith(y)).map(h=>`<div class="it"><a data-a="hshow" data-v="${h.k}">${esc(h.name)}</a><small>${fmt(h.date)} · ${h.items.length} Stücke${h.c&&S.C.some(c=>c.name===h.c)?'':' · ohne Ordner'}</small></div>`).join('')).join('')||'<span class="mu">Vergangene Konzerte erscheinen hier automatisch. Ältere Konzerte kannst du nachtragen.</span>'}</div></div>`};
NAV.push({view:'statistik',label:'Statistik',count:()=>Object.keys(H()).length||null});

// Dialog für eine Aufführung: anzeigen, nachtragen, bearbeiten
let HE=null; // {k, name, date, items:[{id,t}]}
function hDlg(){const d=$('#dlg'),q=(HE.q||'').toLowerCase().trim(),r=q?S.data.filter(x=>!HE.items.some(i=>i.id===x.id)&&`${m(x).title} ${m(x).composer} ${nice(x.g)}`.toLowerCase().includes(q)).slice(0,8):[];
 d.className='';d.innerHTML=`<h2>${HE.k?'Aufführung bearbeiten':'Aufführung nachtragen'}</h2><label>Name<input id="h_n" value="${esc(HE.name)}" placeholder="z. B. Jahreskonzert 2019"></label><label>Datum<input id="h_d" type="date" value="${esc(HE.date)}"></label>
 <h3>Programm (${HE.items.length})</h3>${HE.items.map((i,k)=>`<div class="it"><b class="nr">${k+1}</b><span>${esc(hTitle(i))}</span><button class="mini del" data-a="hrm" data-v="${k}" title="Entfernen" aria-label="Entfernen">${IC.rm}</button></div>`).join('')}
 <input id="h_q" class="mt" placeholder="Stück suchen und hinzufügen …" value="${esc(HE.q||'')}" autocomplete="off"><div id="h_r">${r.map(x=>`<div class="it"><span>${esc(m(x).title)}<small>${esc(nice(x.g))}</small></span><button class="b sm" data-a="hadd" data-v="${esc(x.id)}">+ Hinzufügen</button></div>`).join('')}</div>
 <div class="row dlgb">${HE.k?'<button class="b dg" data-a="hdel">Löschen</button>':''}<button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="hsave">Speichern</button></div>`;
 if(!d.open)d.showModal()}
const hKeep=()=>{if($('#h_n')){HE.name=$('#h_n').value;HE.date=$('#h_d').value}};
document.addEventListener('input',e=>{if(e.target.id==='h_q'&&HE){HE.q=e.target.value;hKeep();const p=e.target.selectionStart;hDlg();const i=$('#h_q');i.focus();i.setSelectionRange(p,p)}});

Object.assign(A,{
 hnew(){HE={k:'',name:'',date:'',items:[],q:''};hDlg();$('#h_n').focus()},
 hshow(k){const h=H()[k];if(!h)return;if(h.c&&S.C.some(c=>c.name===h.c))return A.csel(h.c);HE={k,name:h.name,date:h.date,items:h.items.map(i=>({...i})),q:''};hDlg()},
 hadd(id){hKeep();const x=byId(id);HE.items.push({id,t:m(x).title});HE.q='';hDlg();$('#h_q').focus()},
 hrm(k){hKeep();HE.items.splice(+k,1);hDlg()},
 hsave(){hKeep();const name=HE.name.trim();if(!name)return toast('Bitte einen Namen eingeben',1);if(!/^\d{4}-\d{2}-\d{2}$/.test(HE.date))return toast('Bitte ein Datum wählen',1);if(!HE.items.length)return toast('Bitte mindestens ein Stück hinzufügen',1);
  const old=HE.k&&H()[HE.k];H()[HE.k||hid()]={name,date:HE.date,c:old?old.c:'',items:HE.items.map(i=>({id:i.id,t:hTitle(i)}))};saveM();$('#dlg').close();HE=null;S.view='statistik';render();toast('Aufführung gespeichert')},
 async hdel(){if(!await sure('Aufführung löschen?',`«${esc(HE.name)}» wird aus der Statistik entfernt.`))return;delete H()[HE.k];saveM();$('#dlg').close();HE=null;render();toast('Aufführung gelöscht')},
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
