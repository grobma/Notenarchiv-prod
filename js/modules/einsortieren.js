// Modul Einsortieren: PDFs, die direkt in einem Genre-Ordner liegen, in Stückordner verschieben
// Gruppen: Dateien mit gleichem Titel, Komponist und Arrangeur (nur die Stimme unterscheidet sich) gehören zum selben Stück
const orphGroups=()=>{const q=new Map();for(const o of S.orph){const p=parseName(o.n),k=o.g+'\0'+[p.t,p.c,p.a].join('|').toLowerCase();if(!q.has(k))q.set(k,{g:o.g,gd:o.gd,name:p.t,p,files:[]});q.get(k).files.push(o)}return[...q.values()].sort((a,b)=>a.g.localeCompare(b.g,'de')||a.name.localeCompare(b.name,'de'))};
const orphKey=q=>q.g+'/'+q.files[0].n;
const orphMeta=q=>[q.p.c,q.p.a&&'arr. '+q.p.a,nice(q.g),pl(q.files.length,'PDF','PDFs')].filter(Boolean).join(' · ');
const orphBtn=q=>`<button class="b sm" data-a="osort" data-v="${esc(orphKey(q))}">Einsortieren</button>`;
const orphCards=g=>{const a=orphGroups().filter(q=>!g||q.g===g);return a.slice(0,60).map(q=>`<div class="pan"><div class="sp row"><div class="f1"><b>${esc(q.name)}</b><br><span class="mu">${esc(orphMeta(q))}</span></div>${orphBtn(q)}</div>${q.files.map(f=>`<div class="it"><a data-a="pdfo" data-v="${S.orph.indexOf(f)}">${esc(f.n)}</a></div>`).join('')}</div>`).join('')+(a.length>60?`<p class="mu">… und ${a.length-60} weitere Gruppen. Sie erscheinen, sobald die obigen einsortiert sind.</p>`:'')};
// Suche in der Stückliste: noch nicht einsortierte Stücke, die zum Suchtext passen (Titel, Komponist, Arrangeur, Genre, PDF-Namen)
const orphFind=s=>{const hit=hits(s);return orphGroups().filter(q=>hit(`${q.p.t} ${q.p.c} ${q.p.a} ${nice(q.g)} ${q.files.map(f=>f.n).join(' ')}`))};
const orphRows=a=>a.map(q=>`<div class="it"><span><a data-a="pdfo" data-v="${S.orph.indexOf(q.files[0])}" title="PDF ansehen">${esc(q.name)}</a><small>${esc(orphMeta(q))}</small></span>${orphBtn(q)}</div>`).join('');
const orphHits=a=>`<div class="pan"><h3>Noch nicht einsortiert</h3>${orphRows(a.slice(0,20))}${a.length>20?`<p class="mu">… und ${a.length-20} weitere. Suche genauer eingeben. <button class="b sm" data-a="nav" data-v="orph">Alle anzeigen</button></p>`:''}</div>`;
function orph(){return`<div class="bar"><h1>Einsortieren<small>${pl(S.orph.length,'PDF','PDFs')}</small></h1></div><p class="lead mu">Diese PDFs liegen direkt in einem Genre-Ordner, es fehlt der Stückordner. «Einsortieren» öffnet das Formular mit allen Angaben, gespeichert wird erst dort.</p>`+(orphCards()||'<p class="mu">Alles einsortiert.</p>')}

/* ---------- Formular «Einsortieren» (wie «Neues Stück») ---------- */
// OR: Gruppe im offenen Formular {g: Genre-Ordner, n: Dateinamen, c: Konzert, in das das Stück danach kommt, v: Ansicht für den Rückweg, no: ID des vorhandenen Stücks, zu dem die PDFs nicht sollen}
let OR=null;
const orForm=()=>!!(OR&&$('#dlg').open&&$('#or_f'));
// nach einer Aktualisierung im Hintergrund oder einem Fehler: die Dateien, die noch lose im Genre-Ordner liegen
const orFiles=()=>S.orph.filter(o=>o.g===OR.g&&OR.n.includes(o.n));
// vorhandenes Stück mit gleichem Titel im gewählten Genre
function orEx(){const t=($('#e_t').value||'').trim(),tf=fname(t).toLowerCase(),g=$('#e_g').value;return tf&&g&&S.data.find(y=>y.g===g&&(y.p.toLowerCase()===tf||m(y).title.toLowerCase()===t.toLowerCase()))||null}
function orHint(){if(!orForm())return;const x=orEx(),e=$('#or_ex'),k=x?x.id:'';if(e.dataset.k===k)return;e.dataset.k=k;if(!x){e.innerHTML='';return}
 // anderer Arrangeur: vermutlich ein anderes Stück
 const d=m(x),a=$('#e_a').value.trim().toLowerCase(),other=!!(a&&d.arranger&&d.arranger.toLowerCase()!==a);
 e.innerHTML=`<div class="warn mb"><b>«${esc(d.title)}» gibt es schon</b>${esc([d.composer,d.arranger&&'arr. '+d.arranger].filter(Boolean).map((v,i)=>(i?', ':' (')+v).join(''))}${d.composer||d.arranger?')':''}<label class="ck mt8"><input type="checkbox" id="or_to"${other?'':' checked'}> PDFs zu diesem Stück hinzufügen. Vorhandene Angaben bleiben, leere werden ergänzt.</label></div>`}
document.addEventListener('input',e=>{if(e.target.closest('#dlg')&&/^e_/.test(e.target.id))orHint()});
async function orSave(st){if(!orForm())return;const v=pvals(),tf=fname(v.title),g=v.genre,fs=orFiles(),up=NF.filter(f=>/\.pdf$/i.test(f.name));
 if(!tf||!g)return toast('Bitte Titel und Genre angeben',1);if(isNaN(v.dur))return toast('Dauer bitte als Minuten:Sekunden eingeben, z. B. 4:30',1);
 if(!fs.length)return toast('Diese PDFs liegen nicht mehr lose im Genre-Ordner. Vielleicht hat sie jemand anders einsortiert.',1);
 // «Angaben suchen» kann den Titel geändert haben: den Hinweis zuerst zeigen, nicht still zusammenlegen
 const k0=$('#or_ex').dataset.k||'';orHint();if(($('#or_ex').dataset.k||'')!==k0&&$('#or_to')){$('#or_ex').scrollIntoView({block:'center'});return toast('Diesen Titel gibt es schon. Bitte den Hinweis prüfen und nochmals speichern.',1)}
 const to=$('#or_to'),ex=to&&to.checked?orEx():null,dup=ex?[...fs.map(f=>f.n),...up.map(f=>f.name)].filter(n=>ex.pdfs.some(p=>p.n.toLowerCase()===n.toLowerCase())):[];
 if(dup.length)return toast(`«${m(ex).title}» hat schon eine PDF mit diesem Namen: ${dup.join(', ')}`,1);
 const name=ex?ex.p:folderFor(g,tf,v.arranger||v.composer,null),id=g+'/'+name,O=OR,all=fs.length+up.length;
 await work(`Sortiere in «${name}» ein …`,async()=>{let gd=S.gh[g];if(!gd){gd=await S.root.getDirectoryHandle(g,{create:true});S.gh[g]=gd;if(!S.G.includes(g))S.G.push(g)}
  const pd=ex?ex.dir:await gd.getDirectoryHandle(name,{create:true});let x=ex,k=0;if(!x){x={id,g,p:name,dir:pd,gdir:gd,pdfs:[],cover:'',cf:null,cfid:'',mod:Date.now()};S.data.push(x);S.data.sort((a,b)=>a.p.localeCompare(b.p,'de'))}
  // jede Datei gleich nachführen, damit nach einem Fehler nur der Rest übrig bleibt
  try{for(const f of fs){prog(`Verschiebe ${f.n} (${k+1} von ${all})`,k++/all);await f.h.move(pd,f.n);x.pdfs.push({n:f.n,h:f.h});S.orph=S.orph.filter(o=>o!==f)}
   for(const f of up){prog(`${f.name} (${k+1} von ${all})`,k++/all);x.pdfs.push({n:f.name,h:await put(pd,f.name,f)});NF=NF.filter(q=>q!==f)}}
  finally{x.pdfs.sort((a,b)=>a.n.localeCompare(b.n,'de'));x.mod=Date.now()}});
 const{genre,...f}=v;f.dur=f.dur||0;const d=S.M.pieces[id];
 S.M.pieces[id]=d?{...d,...Object.fromEntries(Object.entries(f).filter(([k,w])=>w&&!d[k]))}:{...f,...(ex?{title:m(ex).title}:{}),fav:false};
 const x=byId(id);lgS(saveM(),x,'Einsortiert: '+[...fs.map(q=>q.n),...up.map(q=>q.name)].join(', '));
 SG=null;NF=[];OR=null;$('#dlg').close();render();toast(`${pl(all,'Datei','Dateien')} einsortiert`+(ex||name===tf?'':`, Ordner heisst «${name}», weil der Titel schon existiert`));
 // aus der Konzertsuche: gleich ins Konzert kopieren; checkC meldet, falls die Kopie vom Archiv abweicht
 if(O.c){await addToC(O.c,x);checkC(S.C.find(c=>c.name===O.c));if((S.cq||'').trim()&&!crHtml().includes('data-a=')){S.cq='';render()}if(st)return A.cRec(id)}
 // gleich erkennen, danach zurück zur Liste oder Suche
 else if(st){S.sel=id;try{await stStart(x,!stOf(x))}finally{if(ED&&ED.id===id)ED.ret=O.v;else{S.sel=null;S.view=O.v;render()}}return}
 if(typeof bgAdd==='function')bgAdd(x)}
Object.assign(A,{
 async pdfo(i){const f=S.orph[+i];return A.showPdf(f.n,f.h)},
 osort(k){const q=orphGroups().find(q=>orphKey(q)===k);if(!q)return toast('Diese PDFs sind schon einsortiert',1);const c=S.view==='concerts'?S.cid:'',p=q.p,d=$('#dlg');
  NF=[];SG=null;OR={g:q.g,n:q.files.map(f=>f.n),c,v:S.view};d.className='';
  d.innerHTML=`<h2>Einsortieren</h2><div id="or_f" class="mb">${q.files.map((f,i)=>`<div class="it"><a data-a="orPdf" data-v="${i}" title="PDF in neuem Tab ansehen">${esc(f.n)}</a></div>`).join('')}</div>${pform({title:p.t,composer:p.c,arranger:p.a,instr:'',difficulty:'',notes:''},q.g,true)}<div id="or_ex"></div>${dzHtml('n_dz','npf','Weitere PDFs hinzufügen')}${c?`<p class="mu">Das Stück kommt danach ins Konzert «${esc(c)}».</p>`:''}<div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button>${typeof stStart==='function'?'<button class="b" data-a="orSave">Speichern</button><button class="b p" data-a="orSaveSt">Speichern und Stimmen erkennen</button>':'<button class="b p" data-a="orSave">Speichern</button>'}</div>`;
  d.showModal();$('#e_t').focus();orHint()},
 // neuer Tab, damit das Formular offen bleibt; er muss vor dem Laden aufgehen, sonst sperrt ihn der Browser
 async orPdf(i){const f=orFiles().find(f=>f.n===OR.n[+i]);if(!f)return;const w=window.open('','_blank');if(!w)return toast('Der Browser hat den neuen Tab blockiert',1);try{w.location=URL.createObjectURL(new Blob([await(await f.h.getFile()).arrayBuffer()],{type:'application/pdf'}))}catch(e){w.close();throw e}},
 orSave(){return orSave(false)},orSaveSt(){return orSave(true)},
 otog(){S.oo=!S.oo;render()},
});
VIEWS.orph=orph;
