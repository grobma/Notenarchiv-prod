// Modul Neues Stück: ein Dialog für «Neues Stück» und «Einsortieren». Beim Einsortieren sind die losen PDFs und die Angaben aus dem Dateinamen schon drin.
// OR: Stand des offenen Dialogs {g: Genre-Ordner der losen PDFs, n: ihre Namen (leer bei «Neues Stück»), c: Konzert, in das das Stück danach kommt, v: Ansicht für den Rückweg ('' = Stückseite)}.
// Vom Computer gewählte PDFs sammelt NF (archiv.js).
let OR=null;
// häufigste Besetzung im Archiv (ab 3 Stücken): steht bei neuen Stücken schon drin (OR.iv). «Angaben suchen» behandelt sie wie ein leeres Feld
const topInstr=()=>{const n=new Map();for(const x of S.data){const i=m(x).instr;if(i)n.set(i,(n.get(i)||0)+1)}const b=[...n].sort((a,b)=>b[1]-a[1])[0];return b&&b[1]>=3?b[0]:''};
const orForm=()=>!!(OR&&newForm());
// nach einer Aktualisierung im Hintergrund oder einem Fehler: die Dateien, die noch lose im Genre-Ordner liegen
const orFiles=()=>S.orph.filter(o=>o.g===OR.g&&OR.n.includes(o.n));
// vorhandenes Stück mit gleichem Titel im gewählten Genre
function orEx(){const t=($('#e_t').value||'').trim(),tf=fname(t).toLowerCase(),g=gVal();return tf&&g&&S.data.find(y=>y.g===g&&(y.p.toLowerCase()===tf||m(y).title.toLowerCase()===t.toLowerCase()))||null}
function orHint(){if(!orForm())return;const x=OR.id?null:orEx(),e=$('#or_ex'),k=x?x.id:'';if(e.dataset.k===k)return;e.dataset.k=k;if(!x){e.innerHTML='';return}
 // anderer Arrangeur: vermutlich ein anderes Stück
 const d=m(x),a=$('#e_a').value.trim().toLowerCase(),other=!!(a&&d.arranger&&d.arranger.toLowerCase()!==a);
 e.innerHTML=`<div class="warn mb"><b>«${esc(d.title)}» gibt es schon</b>${esc([d.composer,d.arranger&&'arr. '+d.arranger].filter(Boolean).map((v,i)=>(i?', ':' (')+v).join(''))}${d.composer||d.arranger?')':''}<label class="ck mt8"><input type="checkbox" id="or_to"${other?'':' checked'}> Zu diesem Stück hinzufügen statt ein eigenes anzulegen. PDFs kommen dazu, leere Angaben werden ergänzt, vorhandene bleiben.</label></div>`}
document.addEventListener('input',e=>{if(e.target.closest('#dlg')&&/^e_/.test(e.target.id))orHint()});
async function orSave(st){if(!orForm())return;const v=pvals(),tf=fname(v.title),g=v.genre,fs=orFiles(),up=NF.filter(f=>/\.pdf$/i.test(f.name));
 if(!tf||!g)return toast('Bitte Titel und Genre angeben',1);if(gBad(g))return toast(gBad(g),1);if(isNaN(v.dur))return toast('Dauer bitte als Minuten:Sekunden eingeben, z. B. 4:30',1);
 if(OR.n.length&&!fs.length&&!up.length)return toast('Diese PDFs liegen nicht mehr lose im Genre-Ordner. Vielleicht hat sie jemand anders einsortiert.',1);
 // «Angaben suchen» kann den Titel geändert haben: den Hinweis zuerst zeigen, nicht still zusammenlegen
 const weiter=OR.id&&byId(OR.id),k0=$('#or_ex').dataset.k||'';orHint();if(!weiter&&($('#or_ex').dataset.k||'')!==k0&&$('#or_to')){$('#or_ex').scrollIntoView({block:'center'});return toast('Diesen Titel gibt es schon. Bitte den Hinweis prüfen und nochmals speichern.',1)}
 const to=$('#or_to'),ex=weiter||(to&&to.checked?orEx():null),dup=ex?[...fs.map(f=>f.n),...up.map(f=>f.name)].filter(n=>ex.pdfs.some(p=>p.n.toLowerCase()===n.toLowerCase())):[];
 if(dup.length)return toast(`«${m(ex).title}» hat schon eine PDF mit diesem Namen: ${dup.join(', ')}`,1);
 const name=ex?ex.p:folderFor(g,tf,v.arranger||v.composer,null),id=ex?ex.id:g+'/'+name,O=OR,all=fs.length+up.length;
 await work(`«${name}» wird gespeichert …`,async()=>{let gd=S.gh[g];if(!gd){gd=await S.root.getDirectoryHandle(g,{create:true});S.gh[g]=gd;if(!S.G.includes(g))S.G.push(g)}
  const pd=ex?ex.dir:await gd.getDirectoryHandle(name,{create:true});let x=ex,k=0;if(!x){x={id,g,p:name,dir:pd,gdir:gd,pdfs:[],cover:'',cf:null,cfid:'',mod:Date.now()};O.id=id;S.data.push(x);S.data.sort((a,b)=>a.p.localeCompare(b.p,'de'))}
  // jede Datei gleich nachführen, damit nach einem Fehler nur der Rest übrig bleibt
  try{for(const f of fs){prog(`Verschiebe ${f.n} (${k+1} von ${all})`,k++/all);await f.h.move(pd,f.n);x.pdfs.push({n:f.n,h:f.h});S.orph=S.orph.filter(o=>o!==f)}
   for(const f of up){prog(`${f.name} (${k+1} von ${all})`,k++/all);x.pdfs.push({n:f.name,h:await put(pd,f.name,f)});NF=NF.filter(q=>q!==f)}}
  finally{x.pdfs.sort((a,b)=>a.n.localeCompare(b.n,'de'));x.mod=Date.now()}});
 const{genre,...f}=v;f.dur=f.dur||0;const d=S.M.pieces[id];if(ex&&!weiter&&f.instr===O.iv)f.instr='';   // nur vermutet: einem vorhandenen Stück nicht unterschieben
 S.M.pieces[id]=d?{...d,...Object.fromEntries(Object.entries(f).filter(([k,w])=>w&&!d[k]))}:{...f,...(ex?{title:m(ex).title}:{}),fav:false};
 const x=byId(id),fl=[...fs.map(q=>q.n),...up.map(q=>q.name)],own=ex||name===tf?'':`, Ordner heisst «${name}», weil der Titel schon existiert`;
 lgS(saveM(),x,fs.length?'Einsortiert: '+fl.join(', '):ex?(fl.length?'PDFs hinzugefügt: '+fl.join(', '):'Angaben ergänzt'):`Stück angelegt in «${nice(g)}»`+(fl.length?` mit ${pl(fl.length,'PDF','PDFs')}`:''));
 SG=null;NF=[];OR=null;$('#dlg').close();if(!O.v){S.view='pieces';S.genre='';S.sel=id;S.tab='noten'}render();
 toast((fs.length?`${pl(all,'Datei','Dateien')} einsortiert`:ex&&!weiter?`Zu «${m(ex).title}» hinzugefügt`:'Stück angelegt')+own);st=st&&x.pdfs.length&&typeof stStart==='function';
 // aus der Konzertsuche: gleich ins Konzert kopieren; checkC meldet, falls die Kopie vom Archiv abweicht
 if(O.v==='druck'&&typeof DR!=='undefined'&&DR){DR.ids.push(id);DR.q='';DR.out=null;render()}
 if(O.c){await addToC(O.c,x);checkC(S.C.find(c=>c.name===O.c));if((S.cq||'').trim()&&!crHtml().includes('data-a=')){S.cq='';render()}if(st)return A.cRec(id)}
 // gleich erkennen; beim Einsortieren danach zurück zur Liste oder Suche
 else if(st){S.sel=id;try{await stStart(x,!stOf(x))}finally{if(O.v){if(ED&&ED.id===id)ED.ret=O.v;else{S.sel=null;S.view=O.v;render()}}}return}
 if(typeof bgAdd==='function')bgAdd(x)}
// Liste der PDFs im Dialog: lose Dateien und vom Computer gewählte
const orList=()=>[...orFiles().map(f=>({n:f.n,l:1})),...NF.map(f=>({n:f.name}))];
function orShow(){const l=orList();$('#n_f').innerHTML=l.map((f,i)=>`<div class="it"><a data-a="orPdf" data-v="${i}" title="PDF in neuem Tab ansehen">${esc(f.n)}</a><button class="mini del" data-a="orDel" data-v="${i}" title="${f.l?'Nicht mit einsortieren':'Entfernen'}" aria-label="${esc(f.n)} ${f.l?'nicht mit einsortieren':'entfernen'}">${IC.rm}</button></div>`).join('');
 // ohne PDFs gibt es nichts zu erkennen: dann ist «Speichern» der Hauptknopf (auch für Enter)
 const b=$('#n_stb');if(b){b.disabled=!l.length;b.title=l.length?'':'Zuerst PDFs hinzufügen';b.classList.toggle('p',!!l.length);$('#n_sv').classList.toggle('p',!l.length)}}
function neuDlg(d,g,o){NF=[];SG=null;OR=o;o.iv=d.instr?'':topInstr();const e=$('#dlg');e.className='neudlg';
 e.innerHTML=`<h2>Neues Stück</h2>${dzHtml('n_dz','npf','PDFs hinzufügen')}<div class="pcols">${pform({title:'',composer:'',arranger:'',instr:o.iv,difficulty:'',notes:'',...d},g,true)}</div><div id="or_ex"></div>${o.c?`<p class="mu">Das Stück kommt danach ${kt({name:o.c},'ins Konzert','in die Mappe')} «${esc(o.c)}».</p>`:''}<div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" id="n_sv" data-a="orSave">Speichern</button>${typeof stStart==='function'?'<button class="b" id="n_stb" data-a="orSaveSt">Speichern und Stimmen erkennen</button>':''}</div>`;
 orShow();e.showModal();$('#e_t').focus();orHint()}
Object.assign(A,{
 newp(){S.edit=false;render();neuDlg({},S.genre,{g:'',n:[],c:'',v:''})},
 orSave(){return orSave(false)},orSaveSt(){return orSave(true)},
 // eine lose PDF bleibt dabei im Genre-Ordner liegen
 orDel(i){const f=orList()[+i];if(!f)return;if(f.l)OR.n=OR.n.filter(n=>n!==f.n);else NF=NF.filter(q=>q.name!==f.n);orShow()},
 // neuer Tab, damit der Dialog offen bleibt; er muss vor dem Laden aufgehen, sonst sperrt ihn der Browser
 async orPdf(i){const f=orList()[+i];if(!f)return;const w=window.open('','_blank');if(!w)return toast('Der Browser hat den neuen Tab blockiert',1);
  try{const q=f.l?await orFiles().find(o=>o.n===f.n).h.getFile():NF.find(o=>o.name===f.n);w.location=URL.createObjectURL(new Blob([await q.arrayBuffer()],{type:'application/pdf'}))}catch(e){w.close();throw e}},
});
