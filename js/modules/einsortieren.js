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
function orph(){return`<div class="bar"><h1>Einsortieren<small>${pl(S.orph.length,'PDF','PDFs')}</small></h1></div><p class="lead mu">Diese PDFs liegen direkt in einem Genre-Ordner, es fehlt der Stückordner. «Einsortieren» öffnet «Neues Stück» mit den PDFs und den Angaben aus dem Dateinamen.</p>`+(orphCards()||'<p class="mu">Alles einsortiert.</p>')}

Object.assign(A,{
 async pdfo(i){const f=S.orph[+i];return A.showPdf(f.n,f.h)},
 // öffnet «Neues Stück» mit den PDFs und den Angaben aus dem Dateinamen (neues-stueck.js); in der Konzertsuche kommt das Stück danach ins Konzert
 osort(k){const q=orphGroups().find(q=>orphKey(q)===k);if(!q)return toast('Diese PDFs sind schon einsortiert',1);const p=q.p;
  neuDlg({title:p.t,composer:p.c,arranger:p.a},q.g,{g:q.g,n:q.files.map(f=>f.n),c:S.view==='concerts'?S.cid:'',v:S.view})},
 otog(){S.oo=!S.oo;render()},
});
VIEWS.orph=orph;
