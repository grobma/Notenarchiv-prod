// Modul Konzerte: Konzerte unter «Aktuelle Literatur», Programm, Nummerierung, Kopieren
// Konzertordner: autonome Nummerierung, c.items = Soll-Namen, c.h = Ordner-Handles
const nn=(o,i)=>String(i+1).padStart(2,'0')+' - '+base(o);
const cmeta=c=>{S.M.concerts[c.name]={date:c.date,order:c.items.map(base)}};
function ensureNum(c){if(S.stale||!c||!c.items.some((o,i)=>o!==nn(o,i)))return null;
 return enq(`Nummerierung «${c.name}»`,async()=>{const ord=c.items.slice();for(let i=0;i<ord.length;i++){const o=ord[i],w=nn(o,i),h=c.h[o];if(o===w||!h)continue;await h.rename(w);delete c.h[o];c.h[w]=h;c.items=c.items.map(x=>x===o?w:x)}cmeta(c);await save();if(S.view==='concerts')render()})}
function concerts(){const cs=[...S.C].sort((a,b)=>(b.date||'').localeCompare(a.date||'')),c=cur();
 return`<div class="bar"><h1>Konzerte</h1><button class="b p" data-a="cnew">Neues Konzert</button></div><div class="cg"><div class="pan" style="padding:8px">${cs.map(k=>`<div class="ni ${k.name===S.cid?'on':''}" data-a="csel" data-v="${esc(k.name)}"><span>${esc(k.name)}</span><small>${k.items.length}</small></div>`).join('')||'<span class="mu" style="padding:8px;display:block">Noch keine Konzerte.</span>'}</div>
 <div>${c?`<div class="pan"><div class="row" style="justify-content:space-between"><div><h2>${esc(c.name)}</h2><span class="mu">${c.date?c.date.split('-').reverse().join('.'):'Ohne Datum'} · ${c.items.length} Stücke · Ordner «Aktuelle Literatur/${esc(c.name)}»</span></div><div class="row"><button class="b" data-a="cedit">Umbenennen / Datum</button><button class="b dg" data-a="cdel">Löschen</button></div></div></div>
 <div class="pan"><h3>Programm</h3>${c.items.map((p,i)=>{const x=byP(base(p));return`<div class="it"><b style="width:22px">${i+1}</b><span>${esc(x?m(x).title:base(p))}<small>${esc(x?m(x).composer||nice(x.g):'Nicht im Archiv')}</small></span><button class="mini" data-a="cmove" data-v="${i},-1">↑</button><button class="mini" data-a="cmove" data-v="${i},1">↓</button><button class="mini" data-a="crem" data-v="${i}">✕</button></div>`}).join('')||'<span class="mu">Noch keine Stücke im Programm.</span>'}
 <div style="margin-top:12px"><input id="cs" placeholder="Stück im Archiv suchen und hinzufügen …" value="${esc(S.cq||'')}" autocomplete="off"><div id="cr">${crHtml()}</div></div></div>${audioPan(c)}`:'<p class="mu">Wähle links ein Konzert oder lege ein neues an.</p>'}</div></div>`}
async function addToC(name,xs){const c=S.C.find(k=>k.name===name);xs=[].concat(xs).filter(Boolean);if(!c||!xs.length)return toast('Bitte zuerst ein Konzert und Stücke wählen',1);let n=0,dup=0;
 await work('Kopiere ins Konzert …',async()=>{for(let k=0;k<xs.length;k++){const x=xs[k];if(inC(c,x.p)){dup++;continue}const st=await c.dir.getDirectoryHandle('.copying-'+x.p,{create:true}),nm=nn(x.p,c.items.length);
  for(let j=0;j<x.pdfs.length;j++){prog(`«${x.p}»: Datei ${j+1} von ${x.pdfs.length} (Stück ${k+1} von ${xs.length})`,(k+j/x.pdfs.length)/xs.length);await put(st,x.pdfs[j].n,await x.pdfs[j].h.getFile())}
  prog(`«${x.p}» wird abgeschlossen …`,(k+.95)/xs.length);const nd=await moveDir(st,c.dir,nm,c.dir);c.items.push(nm);c.h[nm]=nd;cmeta(c);n++}});
 if(n){saveM();ensureNum(c)}
 render();toast(n?`${n} Stück(e) ins Konzert kopiert`+(dup?`, ${dup} schon vorhanden`:''):'Die gewählten Stücke sind schon im Konzert',!n)}
const crHtml=()=>{const c=cur(),q=(S.cq||'').trim().toLowerCase();if(!c)return'';const r=q?S.data.filter(x=>!inC(c,x.p)&&`${m(x).title} ${m(x).composer} ${m(x).arranger}`.toLowerCase().includes(q)).slice(0,12):[];return r.map(x=>`<label class="ck"><input type="checkbox" class="cx" value="${esc(x.id)}" ${S.cx.has(x.id)?'checked':''}><span>${esc(m(x).title)} <small class="mu">${esc(m(x).composer||nice(x.g))}</small></span></label>`).join('')+(q&&!r.length?'<span class="mu">Keine passenden Stücke im Archiv.</span>':'')+(S.cx.size?`<div style="margin-top:8px"><button class="b p" data-a="cadd">${S.cx.size} Stück(e) hinzufügen</button></div>`:'')};
document.addEventListener('input',e=>{if(e.target.id==='cs'){S.cq=e.target.value;$('#cr').innerHTML=crHtml()}});
Object.assign(A,{
 cnew(){A.cdlg(0)},
 cedit(){A.cdlg(1)},
 cdlg(e){const c=e?cur():null,d=$('#dlg');d.className='';d.innerHTML=`<h2>${c?'Konzert bearbeiten':'Neues Konzert'}</h2><label>Name (wird zum Ordnernamen)<input id="k_n" value="${esc(c?c.name:'')}"></label><label>Datum (TT.MM.JJJJ)<input id="k_d" value="${esc(c?fmt(c.date):'')}" placeholder="24.12.2026" inputmode="numeric" autocomplete="off"></label><div class="row" style="justify-content:flex-end"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="csave" data-v="${c?'e':'n'}">Speichern</button></div>`;d.showModal()},
 async csave(v){const iso=toISO($('#k_d').value);if(iso===null)return toast('Bitte das Datum als TT.MM.JJJJ eingeben, zum Beispiel 24.12.2026',1);let name=$('#k_n').value.trim().replace(bad,'-');if(!name)return toast('Bitte einen Namen eingeben',1);
  if(!/\b(19|20)\d{2}\b/.test(name)){if(iso)name+=' '+iso.slice(0,4);else{const y=prompt('Im Namen steht keine Jahreszahl und es ist kein Datum erfasst.\nJahreszahl für den Konzertnamen (leer lassen = ohne Jahreszahl):',String(new Date().getFullYear()));if(y===null)return;if(/^\s*(19|20)\d{2}\s*$/.test(y))name+=' '+y.trim();else if(y.trim())return toast('Bitte eine vierstellige Jahreszahl eingeben',1)}}
  if(v==='e'){const c=cur();if(name!==c.name){if(S.C.some(k=>k!==c&&k.name===name))return toast('Ein Konzert mit diesem Namen existiert bereits',1);await work('Konzert wird umbenannt …',()=>c.dir.rename(name));delete S.M.concerts[c.name];c.name=name}c.date=iso;S.cid=name;cmeta(c)}
  else{if(S.C.some(k=>k.name===name))return toast('Ein Konzert mit diesem Namen existiert bereits',1);await work('Konzert wird angelegt …',async()=>{S.lit=S.lit||await S.root.getDirectoryHandle('Aktuelle Literatur',{create:true});const d=await S.lit.getDirectoryHandle(name,{create:true});const c={name,dir:d,date:iso,items:[],h:{},audio:null,ha:false,au:null};S.C.push(c);cmeta(c)});S.cid=name}
  saveM();$('#dlg').close();render();toast('Gespeichert')},
 csel(v){S.cx.clear();S.cq='';S.view='concerts';S.cid=v;S.sel=null;render();const c=cur();if(c){ensureNum(c);loadAudio(c)}},
 cdel(){const c=cur();if(!confirm(`Konzert «${c.name}» samt kopierten Noten löschen? Das Archiv bleibt unverändert.`))return;S.C=S.C.filter(k=>k!==c);delete S.M.concerts[c.name];S.cid=null;render();enq('Konzert löschen',()=>c.dir.del());saveM()},
 async cadd(){const xs=[...S.cx].map(byId).filter(Boolean);S.cx.clear();await addToC(S.cid,xs)},
 rmc(v){const c=S.C.find(k=>k.name===v),p=byId(S.sel).p,it=c&&c.items.find(i=>base(i)===p);if(!it||!confirm(`«${p}» aus dem Konzert «${v}» entfernen? Das Original im Archiv bleibt erhalten.`))return;A.rmItem(c,it)},
 rmItem(c,it){const h=c.h[it];c.items=c.items.filter(i=>i!==it);delete c.h[it];cmeta(c);render();if(h)enq(`«${base(it)}» entfernen`,()=>h.del());ensureNum(c)||saveM();toast('Aus dem Konzert entfernt')},
 cmove(v){const[i,d]=v.split(',').map(Number),c=cur(),a=c.items,j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];cmeta(c);render();ensureNum(c)||saveM()},
 crem(v){const c=cur(),p=c.items[+v];if(!confirm(`«${base(p)}» aus dem Konzertordner entfernen? Das Original im Archiv bleibt erhalten.`))return;A.rmItem(c,p)},
 async toc(){const ns=[...document.querySelectorAll('.tcx:checked:not(:disabled)')].map(i=>i.value);if(!ns.length)return toast('Bitte mindestens ein Konzert ankreuzen',1);const x=byId(S.sel);for(const n of ns)await addToC(n,x)},
});
VIEWS.concerts=concerts;
