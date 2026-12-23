// Modul Archivpflege: PDF umbenennen oder ersetzen, Genre umbenennen und löschen, zwei Stücke zusammenführen, Inventarliste.

/* ---------- PDF umbenennen oder ersetzen ---------- */
// PE: offener Dialog {id: Stück, n: PDF-Name, f: gewählte neue Datei}
let PE=null;
// Dateiname in der Stimmen-Erkennung (_stimmen.json) nachführen, damit die Zuteilung nach dem Umbenennen weiter gilt
async function stfRename(x,o,n){if(!x.sj)return;const j=JSON.parse(await(await x.sj.getFile()).text()),f=k=>k===o?n:k;
 for(const q of j.files||[])q.n=f(q.n);for(const q of j.pages||[])q.f=f(q.f);for(const v of j.voices||[])for(const a of v.parts||[])a.f=f(a.f);
 j.ovr=(j.ovr||[]).map(([k,v])=>[k.startsWith(o+':')?n+k.slice(o.length):k,v]);
 x.sj=await put(x.dir,STF,new Blob([JSON.stringify(j)],{type:'application/json'}))}
async function pdfEdit(){const x=byId(PE.id),p=x&&x.pdfs.find(q=>q.n===PE.n),up=PE.f;if(!p)return toast('Diese PDF gibt es nicht mehr',1);
 const o=p.n,n=(fname($('#pd_n').value.replace(/\.pdf$/i,''))||o.replace(/\.pdf$/i,''))+'.pdf';
 if(n===o&&!up)return $('#dlg').close();
 if(x.pdfs.some(q=>q!==p&&q.n.toLowerCase()===n.toLowerCase()))return toast(`«${m(x).title}» hat schon eine PDF mit dem Namen «${n}»`,1);
 const st=stOf(x);
 await work('PDF wird gespeichert …',async()=>{
  // Inhalt unter dem bisherigen Namen ersetzen: OneDrive behält die alte Fassung im Versionsverlauf, Freigabelinks bleiben gültig
  if(up){const h=await put(x.dir,o,up,f=>prog(`${o} wird ersetzt …`,f*.9));p.h=h}
  if(n!==o){await p.h.move(x.dir,n);p.h.name=n;p.n=n;try{await stfRename(x,o,n)}catch(e){await p.h.move(x.dir,o);p.h.name=o;p.n=o;throw e}}
  if(typeof bgDrop==='function'&&!st)await bgDrop(x)});
 x.pdfs.sort((a,b)=>a.n.localeCompare(b.n,'de'));x.mod=Date.now();
 // Nur umbenannt: die Erkennung gilt weiter. Ersetzt: alte Zeit behalten, dann meldet stChanged «seit der Erkennung geändert»
 if(st&&st.f&&n!==o)S.M.pieces[x.id]={...m(x),st:{...st,f:st.f.map(([k,t])=>k===o?[n,up?t:Date.now()]:[k,t])}};
 SJ=null;if(typeof PJ!=='undefined')PJ.delete(x.id);
 lgS(st&&n!==o?saveM():1,x,[up?`PDF ersetzt: ${o}`:'',n!==o?`PDF umbenannt: «${o}» → «${n}»`:''].filter(Boolean).join('; '));
 $('#dlg').close();PE=null;render();toast(up?'PDF ersetzt':'PDF umbenannt');if(!st&&typeof bgAdd==='function')bgAdd(x)}

/* ---------- Genre umbenennen und löschen ---------- */
async function gnRename(g,n){const gd=S.gh[g];if(!gd)throw new Error('Der Genre-Ordner wurde nicht gefunden. Bitte das Archiv mit ↻ neu einlesen.');
 const xs=S.data.filter(x=>x.g===g),idn=x=>n+'/'+x.p;
 await work(`«${nice(g)}» wird umbenannt …`,()=>mvMeta(xs.filter(x=>S.M.pieces[x.id]).map(x=>['pieces',x.id,idn(x)]),()=>gd.rename(n)));
 for(const x of xs){const o=x.id,k=idn(x),d=S.M.pieces[k];x.g=n;x.id=k;delete S.M.pieces[o];if(d){const{mv,...q}=d;S.M.pieces[k]=q}idRefs(o,k)}
 S.gh[n]=gd;delete S.gh[g];S.G=[...new Set(S.G.map(q=>q===g?n:q))];for(const o of S.orph)if(o.g===g)o.g=n;
 if(typeof PJ!=='undefined')PJ.clear();if(typeof BG!=='undefined'){BG.has.clear();BG.q=BG.q.map(i=>i.startsWith(g+'/')?n+i.slice(g.length):i)}SJ=null;S.genre=n;
 await saveM()}

/* ---------- Zwei Stücke zusammenführen ---------- */
// MGE: offener Dialog {a: Stück, das verschwindet, b: Stück, das bleibt, q: Suche}
let MGE=null;
const mgeHits=()=>pkHtml(MGE.q,'mgePick',x=>x.id===MGE.a,0,'Wählen');
function mgeDlg(){const a=byId(MGE.a),b=MGE.b&&byId(MGE.b),d=$('#dlg'),t=x=>`<b>${esc(m(x).title)}</b><small>${esc([m(x).composer,m(x).arranger&&'arr. '+m(x).arranger,nice(x.g),pl(x.pdfs.length,'PDF','PDFs')].filter(Boolean).join(' · '))}</small>`;d.className='';
 d.innerHTML=`<h2>Stücke zusammenführen</h2><p class="mu mb10">Für doppelt erfasste Stücke. PDFs, fehlende Angaben, Konzerte und Aufführungen gehen auf das Stück über, das bleibt.</p>
 <h3 class="mt">Wird aufgelöst</h3><div class="it"><span>${t(a)}</span></div><h3 class="mt">Bleibt</h3>${b?`<div class="it"><span>${t(b)}</span><button class="b sm" data-a="mgePick" data-v="">Anderes wählen</button></div><div class="mt"><button class="b sm" data-a="mgeSwap">⇅ Umgekehrt</button></div>`
  :`<input id="mge_q" placeholder="Stück suchen …" aria-label="Stück suchen" value="${esc(MGE.q)}" autocomplete="off"><div id="mge_r">${mgeHits()}</div>`}
 <div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="mgeGo"${b?'':' disabled'}>Zusammenführen</button></div>`;
 if(!d.open)d.showModal();if(!b)$('#mge_q').focus()}
async function mgeRun(a,b){const da=m(a),db=m(b),free=n=>{if(!b.pdfs.some(p=>p.n.toLowerCase()===n.toLowerCase()))return n;const r=n.replace(/\.pdf$/i,'');for(let i=2;;i++){const k=`${r} (${i}).pdf`;if(!b.pdfs.some(p=>p.n.toLowerCase()===k.toLowerCase()))return k}},n=a.pdfs.length;
 // hat das bleibende Stück noch keine Noten, kommt die Stimmen-Erkennung mit
 const all=!b.pdfs.length&&!b.sj;
 await work('Stücke werden zusammengeführt …',async()=>{let k=0;
  while(a.pdfs.length){const p=a.pdfs[0],t=free(p.n);prog(`${p.n} wird verschoben …`,k++/(n+2));await p.h.move(b.dir,t);p.h.name=t;a.pdfs.shift();b.pdfs.push({n:t,h:p.h})}
  if(all&&a.sj){await a.sj.move(b.dir,STF);b.sj=a.sj;a.sj=null;if(a.vd){await a.vd.move(b.dir,STD);b.vd=a.vd;a.vd=null}}
  if(!b.cf&&a.cf){await a.cf.move(b.dir,a.cf.name);b.cf=a.cf;b.cfid=a.cfid;b.cover=a.cover;a.cf=null}
  b.pdfs.sort((p,q)=>p.n.localeCompare(q.n,'de'));b.mod=Date.now();
  const f={...db};for(const q of['composer','arranger','instr','difficulty','notes','dur','fav'])if(!f[q]&&da[q])f[q]=da[q];if(all&&da.st)f.st=da.st;
  if(db.notes&&da.notes&&db.notes!==da.notes)f.notes=db.notes+'\n'+da.notes;
  S.M.pieces[b.id]=f;idRefs(a.id,b.id);for(const h of Object.values(H()))h.items=h.items.filter((i,j)=>i.id!==b.id||h.items.findIndex(q=>q.id===b.id)===j);
  prog('Angaben werden gespeichert …',(n+1)/(n+2));await saveF();
  // erst jetzt ist alles beim anderen Stück
  await a.dir.del();if(typeof bgDrop==='function')await bgDrop(a)});
 S.data=S.data.filter(x=>x!==a);delete S.M.pieces[a.id];if(typeof PJ!=='undefined'){PJ.delete(a.id);PJ.delete(b.id)}SJ=null;
 lgS(saveM(),b,`Zusammengeführt mit «${da.title}» (${nice(a.g)}), ${pl(n,'PDF','PDFs')} übernommen`,{pv:a.id});
 S.view='pieces';S.sel=b.id;S.tab='noten';$('#dlg').close();MGE=null;render();toast('Stücke zusammengeführt');if(typeof bgAdd==='function')bgAdd(b)}

/* ---------- Inventarliste ---------- */
// Menü ⋯ über der Stückliste
const lstMenu=()=>{const g=!S.q.trim()&&S.genre;return`<div class="mwrap"><button class="b mbtn" data-a="pmenu" aria-label="Weitere Aktionen" aria-haspopup="menu" aria-expanded="${!!S.pm}">⋯</button>${S.pm?`<div class="pmenu" role="menu"><button role="menuitem" data-a="invCsv">Liste für Excel herunterladen</button><button role="menuitem" data-a="invPrint">Liste drucken</button>${g?`<hr><button role="menuitem" data-a="gnRen">Genre umbenennen</button><button role="menuitem" class="dgt" data-a="gnDel">Genre löschen</button>`:''}</div>`:''}</div>`};
const INVC=[['Titel',x=>m(x).title],['Genre',x=>nice(x.g)],['Komponist',x=>m(x).composer],['Arrangeur',x=>m(x).arranger],['Besetzung',x=>m(x).instr],['Schwierigkeit',x=>m(x).difficulty],['Dauer',x=>fmtDur(m(x).dur)],['PDFs',x=>x.pdfs.length],['Stimmen',x=>stOf(x)?stOf(x).v.length:''],['Aufführungen',x=>plays(x).length],['Zuletzt gespielt',x=>lastPlay(x)?fmt(lastPlay(x)):''],['Bemerkungen',x=>m(x).notes]];
// Text für Excel: Strichpunkt als Trennzeichen (Schweizer Excel); was mit = + - @ beginnt, würde Excel als Formel ausführen
const csvQ=v=>{let s=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
const invTitle=()=>S.q.trim()?`Suche «${S.q.trim()}»`:S.genre?nice(S.genre):'Alle Stücke';

document.addEventListener('input',e=>{if(e.target.id==='mge_q'&&MGE){MGE.q=e.target.value;$('#mge_r').innerHTML=mgeHits()}});
Object.assign(A,{
 pdfEd(i){const x=byId(S.sel),p=x.pdfs[+i];if(!p)return;PE={id:x.id,n:p.n,f:null};const d=$('#dlg');d.className='';
  d.innerHTML=`<h2>PDF bearbeiten</h2><label>Name<input id="pd_n" value="${esc(p.n.replace(/\.pdf$/i,''))}" autocomplete="off"></label><h3>Inhalt ersetzen</h3><p class="mu mb10">Zum Beispiel durch einen besseren Scan. Die bisherige Fassung bleibt in OneDrive im Versionsverlauf der Datei.</p><div class="row"><button class="b" data-a="pdfPick">Neue PDF wählen</button><span class="mu" id="pd_f"></span><input type="hidden" id="pd_h"></div><div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="pdfSave">Speichern</button></div>`;d.showModal();$('#pd_n').focus()},
 async pdfPick(){const[f]=await pickFiles('.pdf,application/pdf',false);if(!f||!PE)return;if(!/\.pdf$/i.test(f.name))return toast('Bitte eine PDF wählen',1);PE.f=f;$('#pd_f').textContent=f.name;$('#pd_h').value=f.name},
 pdfSave(){return pdfEdit()},
 gnRen(){const g=S.genre;S.pm=false;render();const d=$('#dlg');d.className='';d.innerHTML=`<h2>Genre umbenennen</h2><label>Name<input id="gn_n" value="${esc(g)}" autocomplete="off"></label><p class="mu">Der Ordner in OneDrive heisst danach gleich. Eine Nummer am Anfang («01_») bestimmt die Reihenfolge und wird in der App nicht angezeigt.</p><div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="gnSave">Speichern</button></div>`;d.showModal();$('#gn_n').focus()},
 async gnSave(){const g=S.genre,n=fname($('#gn_n').value);if(!n)return toast('Bitte einen Namen eingeben',1);if(n===g)return $('#dlg').close();if(gBad(n))return toast(gBad(n),1);
  if(genres().some(q=>q!==g&&q.toLowerCase()===n.toLowerCase()))return toast(`Das Genre «${nice(n)}» gibt es schon. Um Stücke dorthin zu verschieben, beim Stück unter «Bearbeiten» das Genre ändern.`,1);
  await gnRename(g,n);lgE(1,'Genre',`«${nice(g)}» → «${nice(n)}»`);$('#dlg').close();render();toast('Genre umbenannt');if(typeof mgPubBg==='function'&&S.C.some(c=>mgShown(c)))mgPubBg()},
 async gnDel(){const g=S.genre,n=S.data.filter(x=>x.g===g).length+S.orph.filter(o=>o.g===g).length;S.pm=false;render();if(n)return toast(`In «${nice(g)}» sind noch ${pl(n,'Eintrag','Einträge')}. Ein Genre lässt sich nur löschen, wenn es leer ist. Stücke verschiebst du unter «Bearbeiten» in ein anderes Genre.`,1);
  if(!await sure('Genre löschen?',`Der leere Ordner «${esc(g)}» wird gelöscht.`,'Genre löschen'))return;const gd=S.gh[g];
  if(gd&&!await work('Genre wird gelöscht …',async()=>{if((await rest(gd)).length)return 0;await gd.del();return 1}))return toast('Im Ordner liegen noch andere Dateien. Bitte in OneDrive nachsehen.',1);
  S.G=S.G.filter(q=>q!==g);delete S.gh[g];S.genre='';render();lgE(1,'Genre',`«${nice(g)}» gelöscht`);toast('Genre gelöscht')},
 mge(){S.pm=false;render();MGE={a:S.sel,b:'',q:''};mgeDlg()},
 mgePick(v){MGE.b=v;mgeDlg()},
 mgeSwap(){[MGE.a,MGE.b]=[MGE.b,MGE.a];mgeDlg()},
 async mgeGo(){const a=byId(MGE.a),b=byId(MGE.b);if(!a||!b)return toast('Bitte zuerst das Stück wählen, das bleibt',1);
  if(!await sure('Stücke zusammenführen?',`«${esc(m(a).title)}» (${esc(nice(a.g))}) geht in «${esc(m(b).title)}» (${esc(nice(b.g))}) auf. Das lässt sich nicht automatisch rückgängig machen.`,'Zusammenführen'))return;return mgeRun(a,b)},
 invCsv(){S.pm=false;const l=sorted(list()),a=document.createElement('a'),csv='\ufeff'+[INVC.map(c=>c[0]),...l.map(x=>INVC.map(c=>c[1](x)))].map(r=>r.map(csvQ).join(';')).join('\r\n');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=`Notenarchiv ${fname(invTitle())} ${today()}.csv`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},30000);render();toast(`Liste mit ${pl(l.length,'Stück','Stücken')} heruntergeladen`)},
 invPrint(){S.pm=false;render();const l=sorted(list()),w=window.open('','_blank');if(!w)return toast('Der Browser hat den neuen Tab blockiert',1);const C=INVC.filter(c=>!['Besetzung','PDFs','Stimmen','Bemerkungen'].includes(c[0]));
  w.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Notenarchiv, ${esc(invTitle())}</title><style>@page{size:A4 landscape;margin:12mm}body{font:11px/1.35 system-ui,sans-serif;color:#000}h1{font-size:17px;margin:0 0 2px}p{margin:0 0 10px;color:#555}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:3px 6px;border-bottom:1px solid #ccc;vertical-align:top}thead{display:table-header-group}tr{break-inside:avoid}</style></head><body><h1>${esc(invTitle())}</h1><p>${pl(l.length,'Stück','Stücke')}, Stand ${fmt(today())}</p><table><thead><tr>${C.map(c=>`<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${l.map(x=>`<tr>${C.map(c=>`<td>${esc(c[1](x))}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`);w.document.close();w.focus();setTimeout(()=>w.print(),300)},
});
for(const a of['invCsv','invPrint'])SAFE.add(a);
