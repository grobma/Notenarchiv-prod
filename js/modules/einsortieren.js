// Modul Einsortieren: PDFs, die direkt in einem Genre-Ordner liegen, in Stückordner verschieben
// Gruppen: Dateien mit gleichem Titel, Komponist und Arrangeur (nur die Stimme unterscheidet sich) gehören zum selben Stück
const orphGroups=()=>{const q=new Map();for(const o of S.orph){const p=parseName(o.n),k=o.g+'\0'+[p.t,p.c,p.a].join('|').toLowerCase();if(!q.has(k))q.set(k,{g:o.g,gd:o.gd,name:p.t,p,files:[]});q.get(k).files.push(o)}return[...q.values()].sort((a,b)=>a.g.localeCompare(b.g,'de')||a.name.localeCompare(b.name,'de'))};
const orphKey=q=>q.g+'/'+q.files[0].n;
// conc: Formular in der Konzertsuche (einsortieren und gleich ins Konzert)
const orphCards=(g,k,conc)=>{const a=orphGroups().map((q,i)=>[q,i]).filter(([q])=>(!g||q.g===g)&&(!k||orphKey(q)===k));return a.slice(0,60).map(([q,i])=>`<div class="pan"><datalist id="dl${i}">${S.data.filter(x=>x.g===q.g).map(x=>`<option value="${esc(x.p)}">`).join('')}</datalist><div class="sp row"><b>${esc(nice(q.g))}</b><span class="mu">${pl(q.files.length,'Datei','Dateien')}</span></div>${q.files.map(f=>`<div class="it"><a data-a="pdfo" data-v="${S.orph.indexOf(f)}">${esc(f.n)}</a></div>`).join('')}${orphForm(q,i,conc)}</div>`).join('')+(a.length>60?`<p class="mu">… und ${a.length-60} weitere Gruppen. Sie erscheinen, sobald die obigen einsortiert sind.</p>`:'')};
// Suche in der Stückliste: noch nicht einsortierte Stücke, die zum Suchtext passen (Titel, Komponist, Arrangeur, Genre, PDF-Namen); S.ok = aufgeklapptes Formular
const orphFind=s=>{const hit=hits(s);return orphGroups().filter(q=>hit(`${q.p.t} ${q.p.c} ${q.p.a} ${nice(q.g)} ${q.files.map(f=>f.n).join(' ')}`))};
const orphRows=(a,conc)=>a.map(q=>{const k=orphKey(q),o=S.ok===k;return`<div class="it"><span><a data-a="pdfo" data-v="${S.orph.indexOf(q.files[0])}" title="PDF ansehen">${esc(q.name)}</a><small>${esc([q.p.c,q.p.a&&'arr. '+q.p.a,nice(q.g),pl(q.files.length,'PDF','PDFs')].filter(Boolean).join(' · '))}</small></span><button class="b sm" data-a="ohit" data-v="${esc(k)}" aria-expanded="${o}">${o?'Schliessen':'Einsortieren …'}</button></div>${o?orphCards(q.g,k,conc):''}`}).join('');
const orphHits=a=>`<div class="pan"><h3>Noch nicht einsortiert</h3>${orphRows(a.slice(0,20))}${a.length>20?`<p class="mu">… und ${a.length-20} weitere. Suche genauer eingeben. <button class="b sm" data-a="nav" data-v="orph">Alle anzeigen</button></p>`:''}</div>`;
function orph(){return`<div class="bar"><h1>Einsortieren<small>${pl(S.orph.length,'PDF','PDFs')}</small></h1></div><p class="lead mu">Diese PDFs liegen direkt in einem Genre-Ordner, es fehlt der Stückordner. Ein neuer Name legt den Ordner an, ein vorhandener Name sortiert dort ein.</p>`+(orphCards()||'<p class="mu">Alles einsortiert.</p>')}
const orphForm=(q,i,conc)=>{const p=q.p;return`<div class="mt row"><input id="o_${i}" list="dl${i}" value="${esc(p.t)}" class="f2" placeholder="Titel / Name des Stückordners"><input id="oc_${i}" value="${esc(p.c)}" class="f1" placeholder="Komponist"><input id="oa_${i}" value="${esc(p.a)}" class="f1" placeholder="Arrangeur">${conc?`<button class="b p" data-a="osortC" data-v="${i}">Einsortieren und hinzufügen</button>`:`<button class="b p" data-a="osort" data-v="${i}">Einsortieren</button>`}${!conc&&typeof stStart==='function'?`<button class="b" data-a="osortSt" data-v="${i}" title="Einsortieren und gleich die Stimmen erkennen">Einsortieren und Stimmen erkennen</button>`:''}</div>`};
Object.assign(A,{
 async pdfo(i){const f=S.orph[+i];return A.showPdf(f.n,f.h)},
 async osort(v,st){const gr=orphGroups()[+v],val=id=>($('#'+id+v).value||'').trim(),title=val('o_'),tf=fname(title),comp=val('oc_'),arr=val('oa_');if(!tf)return toast('Bitte einen Titel angeben',1);
  let name=tf;const ex=S.data.find(y=>y.g===gr.g&&y.p.toLowerCase()===tf.toLowerCase());if(ex){const ea=m(ex).arranger;if(arr&&ea&&ea.toLowerCase()!==arr.toLowerCase())name=folderFor(gr.g,tf,arr,null);else name=ex.p}
  await work(`Sortiere in «${name}» ein …`,async()=>{const pd=await gr.gd.getDirectoryHandle(name,{create:true});let k=0;for(const f of gr.files){prog(`Verschiebe ${f.n} (${k+1} von ${gr.files.length})`,k++/gr.files.length);await f.h.move(pd,f.n)}
   const add=gr.files.map(f=>({n:f.n,h:f.h})),x=S.data.find(y=>y.g===gr.g&&y.p===name);if(x)x.pdfs=[...x.pdfs,...add].sort((a,b)=>a.n.localeCompare(b.n,'de'));else S.data.push({id:gr.g+'/'+name,g:gr.g,p:name,dir:pd,gdir:gr.gd,pdfs:add,cover:'',cf:null,cfid:'',mod:Date.now()});S.data.sort((a,b)=>a.p.localeCompare(b.p,'de'));S.orph=S.orph.filter(o=>!gr.files.includes(o))});
  const id=gr.g+'/'+name,mm=S.M.pieces[id]||{title,composer:'',arranger:'',difficulty:'',instr:'',notes:'',fav:false};S.M.pieces[id]={...mm,composer:mm.composer||comp,arranger:mm.arranger||arr};lgS(saveM(),byId(id),'Einsortiert: '+gr.files.map(f=>f.n).join(', '));render();toast(`${pl(gr.files.length,'Datei','Dateien')} einsortiert`);
  // mit «Einsortieren und Stimmen erkennen»: gleich erkennen, danach zurück zum Einsortieren
  if(st){const x=byId(id);if(x&&x.pdfs.length){S.sel=id;await stStart(x,true);if(ED&&ED.id===id)ED.ret='orph';else{S.sel=null;S.view='orph';render()}}}
  else if(typeof bgAdd==='function')bgAdd(byId(id));
  return id},
 // aus der Konzertsuche: einsortieren und gleich ins Konzert kopieren; checkC meldet, falls die Kopie vom Archiv abweicht
 async osortC(v){const n=S.cid,id=await A.osort(v),x=id&&byId(id);if(!x)return;await addToC(n,x);checkC(S.C.find(c=>c.name===n))},
 osortSt(v){return A.osort(v,true)},
 ohit(k){S.ok=S.ok===k?'':k;const r=S.view==='concerts'&&$('#cr');if(r){r.innerHTML=crHtml();tabs()}else render()},
 otog(){S.oo=!S.oo;render()},
});
VIEWS.orph=orph;
