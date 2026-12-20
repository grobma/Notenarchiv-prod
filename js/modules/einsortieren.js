// Modul Einsortieren: PDFs, die direkt in einem Genre-Ordner liegen, in Stückordner verschieben
// Gruppen: Dateien mit gleichem Titel, Komponist und Arrangeur (nur die Stimme unterscheidet sich) gehören zum selben Stück
const orphGroups=()=>{const q=new Map();for(const o of S.orph){const p=parseName(o.n),k=o.g+'\0'+[p.t,p.c,p.a].join('|').toLowerCase();if(!q.has(k))q.set(k,{g:o.g,gd:o.gd,name:p.t,p,files:[]});q.get(k).files.push(o)}return[...q.values()].sort((a,b)=>a.g.localeCompare(b.g,'de')||a.name.localeCompare(b.name,'de'))};
const orphCards=g=>{const a=orphGroups().map((q,i)=>[q,i]).filter(([q])=>!g||q.g===g);return a.slice(0,60).map(([q,i])=>`<div class="pan"><datalist id="dl${i}">${S.data.filter(x=>x.g===q.g).map(x=>`<option value="${esc(x.p)}">`).join('')}</datalist><div class="sp row"><b>${esc(nice(q.g))}</b><span class="mu">${pl(q.files.length,'Datei','Dateien')}</span></div>${q.files.map(f=>`<div class="it"><a data-a="pdfo" data-v="${S.orph.indexOf(f)}">${esc(f.n)}</a></div>`).join('')}${orphForm(q,i)}</div>`).join('')+(a.length>60?`<p class="mu">… und ${a.length-60} weitere Gruppen. Sie erscheinen, sobald die obigen einsortiert sind.</p>`:'')};
function orph(){return`<div class="bar"><h1>Einsortieren<small>${pl(S.orph.length,'PDF','PDFs')}</small></h1></div><p class="lead mu">Diese PDFs liegen direkt in einem Genre-Ordner, es fehlt der Stückordner. Ein neuer Name legt den Ordner an, ein vorhandener Name sortiert dort ein.</p>`+(orphCards()||'<p class="mu">Alles einsortiert.</p>')}
const orphForm=(q,i)=>{const p=q.p;return`<div class="mt row"><input id="o_${i}" list="dl${i}" value="${esc(p.t)}" class="f2" placeholder="Titel / Name des Stückordners"><input id="oc_${i}" value="${esc(p.c)}" class="f1" placeholder="Komponist"><input id="oa_${i}" value="${esc(p.a)}" class="f1" placeholder="Arrangeur"><button class="b p" data-a="osort" data-v="${i}">Einsortieren</button>${typeof stStart==='function'?`<button class="b" data-a="osortSt" data-v="${i}" title="Einsortieren und gleich die Stimmen erkennen">+ Stimmen</button>`:''}</div>`};
Object.assign(A,{
 async pdfo(i){const f=S.orph[+i];return A.showPdf(f.n,f.h)},
 async osort(v,st){const gr=orphGroups()[+v],val=id=>($('#'+id+v).value||'').trim(),title=val('o_'),tf=fname(title),comp=val('oc_'),arr=val('oa_');if(!tf)return toast('Bitte einen Titel angeben',1);
  let name=tf;const ex=S.data.find(y=>y.g===gr.g&&y.p.toLowerCase()===tf.toLowerCase());if(ex){const ea=m(ex).arranger;if(arr&&ea&&ea.toLowerCase()!==arr.toLowerCase())name=folderFor(gr.g,tf,arr,null);else name=ex.p}
  await work(`Sortiere in «${name}» ein …`,async()=>{const pd=await gr.gd.getDirectoryHandle(name,{create:true});let k=0;for(const f of gr.files){prog(`Verschiebe ${f.n} (${k+1} von ${gr.files.length})`,k++/gr.files.length);await f.h.move(pd,f.n)}
   const add=gr.files.map(f=>({n:f.n,h:f.h})),x=S.data.find(y=>y.g===gr.g&&y.p===name);if(x)x.pdfs=[...x.pdfs,...add].sort((a,b)=>a.n.localeCompare(b.n,'de'));else S.data.push({id:gr.g+'/'+name,g:gr.g,p:name,dir:pd,gdir:gr.gd,pdfs:add,cover:'',cf:null,cfid:'',mod:Date.now()});S.data.sort((a,b)=>a.p.localeCompare(b.p,'de'));S.orph=S.orph.filter(o=>!gr.files.includes(o))});
  const id=gr.g+'/'+name,mm=S.M.pieces[id]||{title,composer:'',arranger:'',difficulty:'',instr:'',notes:'',fav:false};S.M.pieces[id]={...mm,composer:mm.composer||comp,arranger:mm.arranger||arr};saveM();render();toast(`${pl(gr.files.length,'Datei','Dateien')} einsortiert`);
  // mit «+ Stimmen»: gleich erkennen, danach zurück zum Einsortieren
  if(st){const x=byId(id);if(x&&x.pdfs.length){S.sel=id;await stStart(x,true);if(ED&&ED.id===id)ED.ret='orph';else{S.sel=null;S.view='orph';render()}}}},
 osortSt(v){return A.osort(v,true)},
 otog(){S.oo=!S.oo;render()},
});
VIEWS.orph=orph;
