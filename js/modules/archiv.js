// Modul Archiv: Stückliste, Filter, Cover, Stückseite mit Reitern, gemeinsames Stück-Formular, PDFs, neues Stück
let NF=[];
// Hinweis in allen Rückfragen vor dem Löschen von Dateien
const PAPK='Es liegt danach noch eine Weile im Papierkorb von OneDrive.';
// PDFs zu einem Stück, gewählt oder ins Fenster gezogen. In «Neues Stück» und beim Bearbeiten (Feld #n_dz) sammelt NF die
// Dateien bis zum Anlegen oder Speichern; im Reiter «Noten» (Feld #p_dz) werden sie sofort hochgeladen
const nfZone=()=>{const d=document.querySelector('dialog[open]');return d?(newForm()?d.querySelector('#n_dz'):null):$('#detail #n_dz')||$('#detail #p_dz')};
const dzHtml=(id,a,l)=>`<div class="ndz mb" id="${id}"><div class="row"><button class="b" data-a="${a}">${l}</button><span class="mu ndh">oder PDFs hierher ziehen</span></div>${id==='n_dz'?'<div id="n_f"></div>':''}</div>`;
function nfShow(){const e=$('#n_f');if(!e)return;if(orForm())return orShow();e.innerHTML=NF.map((f,i)=>`<div class="it"><span>${esc(f.name)}</span><button class="mini del" data-a="npdel" data-v="${i}" title="Entfernen" aria-label="${esc(f.name)} entfernen">${IC.del}</button></div>`).join('')+(S.edit&&NF.length?'<p class="mu">Wird beim Speichern hochgeladen.</p>':'');}
// nur PDFs, die das Stück noch nicht hat; sagt, was übersprungen wurde
function pdfOnly(l,x){const pdf=l.filter(f=>/\.pdf$/i.test(f.name)),ok=pdf.filter(f=>!x||!x.pdfs.some(p=>p.n.toLowerCase()===f.name.toLowerCase())),b=l.length-pdf.length,d=pdf.length-ok.length;
 if(b||d)toast([b?pl(b,'Datei','Dateien')+' übersprungen, nur PDFs sind möglich':'',d?pl(d,'PDF','PDFs')+' übersprungen, gleicher Name schon vorhanden':''].filter(Boolean).join('. '),1);return ok}
// gleicher Name ersetzt die frühere Auswahl; bei «Neues Stück» füllt der Dateiname leere Felder
function nfAdd(l){const neu=newForm(),ok=pdfOnly(l,neu?(orForm()?{pdfs:orFiles()}:null):byId(S.sel));for(const f of ok){const i=NF.findIndex(q=>q.name.toLowerCase()===f.name.toLowerCase());if(i<0)NF.push(f);else NF[i]=f}
 nfShow();const t=$('#e_t');if(neu&&ok.length&&t&&!t.value)A.sgName();orHint()}
// hochladen; was oben ist, verschwindet aus der Liste, damit ein zweiter Versuch nach einem Fehler nur den Rest lädt
async function pdfUp(x,l){const n=l.length;let k=0;try{await work('PDFs werden hochgeladen …',async()=>{while(l.length){const f=l[0],h=await put(x.dir,f.name,f,p=>prog(`${f.name} (${k+1} von ${n})`,(k+p)/n));x.pdfs.push({n:f.name,h});l.shift();k++}})}finally{if(k){x.pdfs.sort((a,b)=>a.n.localeCompare(b.n,'de'));x.mod=Date.now()}nfShow()}return k}
// Ablegen gilt im ganzen Fenster: sonst öffnet der Browser eine daneben abgelegte PDF und die Eingaben sind weg
const nfDrag=e=>!!e.dataTransfer&&[...e.dataTransfer.types].includes('Files')&&nfZone(),nfHot=z=>{for(const e of document.querySelectorAll('.ndz'))e.classList.toggle('on',e===z)};
for(const n of['dragenter','dragover'])document.addEventListener(n,e=>{const z=nfDrag(e);if(!z)return;e.preventDefault();e.dataTransfer.dropEffect='copy';const d=z.closest('details');if(d)d.open=true;nfHot(z)});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)nfHot(null)});
document.addEventListener('drop',e=>{const z=nfDrag(e);if(!z)return;e.preventDefault();nfHot(null);const l=[...e.dataTransfer.files];if(z.id==='n_dz')nfAdd(l);else run('pdfin',l)});
const cvs=(x,t)=>`--h:${hue(x.g)}`+(x.cover?`;background-image:url(${x.cover})`:'');
const art=(x,t)=>{if(x.cover)return'';const k=hue(t+'~')%4,L=n=>[...Array(5)].map((_,i)=>n(i)).join('');let s;
 if(k===0)s=L(i=>`<path class="a2" d="M0 ${44+i*9}C60 ${44+i*9} 110 ${22+i*9} 200 ${34+i*9}"/>`)+'<path class="a1" d="M60 200A110 110 0 0 1 200 92V200Z"/>';
 else if(k===1)s=L(i=>`<path class="a2" d="M0 ${96+i*9}L200 ${40+i*9}"/>`)+'<path class="a1" d="M0 200L200 78V200Z"/>';
 else if(k===2)s=L(i=>`<path class="a2" d="M0 ${58+i*9}H130"/>`)+'<path class="a1" d="M110 200V132H146V104H174V76H200V200Z"/>';
 else s=L(i=>`<path class="a2" d="M${6+i*9} 200V120Q${6+i*9} ${50+i*8} ${80+i*9} ${50+i*8}H200"/>`)+'<path class="a1" d="M90 200A110 110 0 0 1 200 100V200Z"/>';
 return`<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">${s}</svg>`};
// Cover: Cache + Miniaturen, nur für sichtbare Kacheln
// Neues Cover immer als cover.jpg, höchstens 1200 px (auch HEIC/GIF usw., sofern der Browser sie lesen kann)
async function coverJpg(f){let bm;try{bm=await createImageBitmap(f)}catch{throw new Error('Dieses Bildformat kann der Browser nicht lesen. Bitte ein JPG- oder PNG-Bild wählen.')}const s=Math.min(1,1200/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*s);c.height=Math.round(bm.height*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);if(bm.close)bm.close();return new Promise((o,e)=>c.toBlob(b=>b?o(b):e(new Error('Das Bild konnte nicht umgewandelt werden')),'image/jpeg',.85))}
const ini=t=>((String(t).match(/[\p{L}\d]/u)||['♪'])[0]).toUpperCase();
function paint(x){const u=x.cover;if(!u)return;const e=document.querySelector(`.t[data-v="${CSS.escape(x.id)}"] .cv`);if(e){e.style.backgroundImage=`url(${u})`;e.classList.remove('ph');const sv=e.querySelector('svg');if(sv)sv.remove()}if(S.sel===x.id){const b=document.querySelector('#detail .big');if(b){b.style.backgroundImage=`url(${u})`;b.classList.remove('ph');const sv=b.querySelector('svg');if(sv)sv.remove()}}}
async function loadCover(x){if(x.cover||!x.cfid||x.lc)return;x.lc=1;try{let b=await idb('cv:'+x.cfid);if(!b&&x.cf){try{b=await(await gf(`/drives/${x.cf.drive}/items/${x.cf.id}/thumbnails/0/large/content`,{},1)).blob()}catch{b=await x.cf.getFile()}if(b)idb('cv:'+x.cfid,b)}if(b){x.cover=URL.createObjectURL(b);paint(x)}}catch{}x.lc=0}
let IO;function lazy(){if(!('IntersectionObserver'in window))return;IO=IO||new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){IO.unobserve(e.target);const x=byId(e.target.dataset.v);if(x)loadCover(x)}},{rootMargin:'400px'});document.querySelectorAll('.t[data-v]').forEach(t=>{const x=byId(t.dataset.v);if(x&&!x.cover&&x.cfid)IO.observe(t)})}
// Stücksuche zum Hinzufügen, überall gleich (Konzert, Druck, Aufführung, Zusammenführen): Titel, Komponist, Arrangeur und Genre, höchstens 12 Treffer.
// act: Aktion des Knopfs, not(x): schon dabei, orph: auch noch nicht einsortierte Stücke anbieten, l: Beschriftung
function pkHtml(q,act,not,orph,l='Hinzufügen'){q=(q||'').trim();if(!q)return'';const hit=hits(q),all=S.data.filter(x=>!not(x)&&hit(`${m(x).title} ${m(x).composer} ${m(x).arranger} ${nice(x.g)}`)),oh=orph&&typeof orphFind==='function'?orphFind(q):[],more=n=>n>12?`<p class="mu">… und ${n-12} weitere. Suche genauer eingeben.</p>`:'';
 return all.slice(0,12).map(x=>`<div class="it"><span>${esc(m(x).title)}<small>${esc([m(x).composer,m(x).arranger&&'arr. '+m(x).arranger,nice(x.g)].filter(Boolean).join(' · '))}</small></span><button class="b sm" data-a="${act}" data-v="${esc(x.id)}">${l}</button></div>`).join('')+more(all.length)
  +(oh.length?`<h6>Noch nicht einsortiert</h6>${orphRows(oh.slice(0,12))}${more(oh.length)}`:'')+(!all.length&&!oh.length?'<span class="mu">Keine passenden Stücke im Archiv.</span>':'')}
// Programmliste, überall gleich: ziehen am Griff, ↑ ↓ und entfernen. PLI[Art] = {mv, rm: Aktionen (data-v «i,±1» bzw. «i»), set(Reihenfolge): nach dem Ziehen, ok: darf gerade gezogen werden}
const PLI={};
const pliHtml=(k,rows)=>`<div class="prog" data-pl="${k}">${rows.map(({h,b='',t='Entfernen'},i)=>`<div class="it" data-i="${i}"><span class="grip" title="Ziehen zum Verschieben">${IC.grip}</span><b class="nr">${i+1}</b><span>${h}</span>${b}<button class="mini mv" data-a="${PLI[k].mv}" data-v="${i},-1" title="Nach oben" aria-label="Nach oben">↑</button><button class="mini mv" data-a="${PLI[k].mv}" data-v="${i},1" title="Nach unten" aria-label="Nach unten">↓</button><button class="mini del" data-a="${PLI[k].rm}" data-v="${i}" title="${t}" aria-label="${t}">${IC.rm}</button></div>`).join('')}</div>`;
document.addEventListener('pointerdown',e=>{const g=e.target.closest('.prog .grip');if(!g)return;const row=g.closest('[data-i]'),box=row.parentElement,P=PLI[box.dataset.pl];if(!P||P.ok&&!P.ok())return;e.preventDefault();row.classList.add('drag');
 const mv=ev=>{const el=document.elementFromPoint(ev.clientX,ev.clientY),o=el&&el.closest('[data-i]');if(o&&o!==row&&o.parentElement===box){const r=o.getBoundingClientRect();box.insertBefore(row,ev.clientY<r.top+r.height/2?o:o.nextSibling)}},
 up=()=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);row.classList.remove('drag');const ord=[...box.querySelectorAll('[data-i]')].map(r=>+r.dataset.i);if(ord.some((v,i)=>v!==i))P.set(ord)};
 // Ereignisse am Dokument, weil das Verschieben der Zeile eine Zeiger-Erfassung am Griff aufheben würde
 document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up)});
// in einer Liste zwei Nachbarn tauschen: v = «i,±1»; false am Rand
const pliSwap=(a,v)=>{const[i,d]=v.split(',').map(Number),j=i+d;if(j<0||j>=a.length)return false;[a[i],a[j]]=[a[j],a[i]];return true};
// Filter und Suche: Titel, Komponist, Arrangeur, Genre, Besetzung, Bemerkungen, PDF-Namen
// Angaben, die jedes Stück haben sollte; der Arrangeur zählt nicht, weil Originalwerke keinen haben
const miss=d=>!d.composer||!d.difficulty||!d.instr;
// Gewähltes Genre; die Suche gilt immer fürs ganze Archiv
const gsel=()=>S.q.trim()?'':S.genre;
const list=()=>{const q=S.q.trim(),hit=hits(q),g=gsel();return S.data.filter(x=>{const d=m(x);return(!g||x.g===g)&&(!S.fav||d.fav)&&(!S.fc||d.composer===S.fc)&&(!S.fa||d.arranger===S.fa)&&(!S.fd||d.difficulty===S.fd)&&(!S.miss||miss(d))&&(!S.nop||!x.pdfs.length)&&(!S.nst||typeof stFilt!=='function'||stFilt(x))&&(!S.ns||notSince(x))&&(!q||hit(`${d.title} ${d.composer} ${d.arranger} ${nice(x.g)} ${d.instr} ${d.notes} ${x.pdfs.map(f=>f.n).join(' ')}`))})};
const nflt=()=>[S.fc,S.fa,S.fd,S.miss,S.nop,S.fav,S.ns,S.nst].filter(Boolean).length;
// Statistik-Filter und Sortierung (Funktionen aus statistik.js, falls geladen)
const hasStat=()=>typeof lastPlay==='function';
const notSince=x=>{if(!hasStat())return true;const l=lastPlay(x);if(S.ns==='never')return!l;const y=new Date();y.setFullYear(y.getFullYear()-+S.ns);return!l||l<y.toLocaleDateString('sv-SE')};
// Sortierung: Klick auf eine Spaltenüberschrift (Liste) oder Auswahl «Sortieren»; leere Werte immer am Schluss
const SK={title:['Titel',x=>m(x).title.toLowerCase()],genre:['Genre',x=>nice(x.g).toLowerCase()],composer:['Komponist',x=>(m(x).composer||'').toLowerCase()],arranger:['Arrangeur',x=>(m(x).arranger||'').toLowerCase()],last:['Zuletzt gespielt',x=>hasStat()?lastPlay(x):''],count:['Am häufigsten gespielt',x=>hasStat()?plays(x).length:0],dur:['Dauer',x=>m(x).dur||0],pdfs:['Anzahl PDFs',x=>x.pdfs.length]};
const sdef=k=>['last','count','dur','pdfs'].includes(k)?-1:1;
// Sortierwerte einmal pro Stück bestimmen, nicht bei jedem Vergleich
const deC=new Intl.Collator('de');
const sorted=l=>{const k=SK[S.sort]?S.sort:'title',f=SK[k][1],d=S.sdir||sdef(k),em=v=>v===''||v===0;return l.map(x=>[x,f(x),m(x).title]).sort(([,A,a],[,B,b])=>{if(k!=='title'&&em(A)!==em(B))return em(A)?1:-1;const r=typeof A==='number'?A-B:deC.compare(String(A),String(B));return r*d||deC.compare(a,b)}).map(e=>e[0])};
const opts=(k,v,all)=>`<select data-f="${k}"><option value="">${all}</option>${[...new Set(S.data.map(x=>m(x)[v]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de')).map(o=>`<option ${o===S[k]?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
const NS=[['never','Nie gespielt'],['2','Seit 2 Jahren nicht gespielt'],['3','Seit 3 Jahren nicht gespielt'],['5','Seit 5 Jahren nicht gespielt'],['10','Seit 10 Jahren nicht gespielt']];
// Filter: ein Knopf mit ausklappbarem Feld, aktive Filter als kleine Chips mit ✕
const fpanel=()=>`<div class="fpan" role="dialog" aria-label="Filter"><div class="fgrid"><label>Komponist${opts('fc','composer','Alle')}</label><label>Arrangeur${opts('fa','arranger','Alle')}</label><label>Schwierigkeit${opts('fd','difficulty','Alle')}</label>${hasStat()?`<label>Gespielt<select data-f="ns"><option value="">Alle</option>${NS.map(([v,l])=>`<option value="${v}" ${S.ns===v?'selected':''}>${l}</option>`).join('')}</select></label>`:''}</div><div class="row fch"><button class="chip ${S.fav?'on':''}" data-a="favf">★ Favoriten</button><button class="chip ${S.miss?'on':''}" data-a="miss">Angaben fehlen</button><button class="chip ${S.nop?'on':''}" data-a="nopf">Ohne PDF</button>${typeof stFilt==='function'?`<button class="chip ${S.nst==='no'?'on':''}" data-a="nstf" data-v="no">Stimmen nicht erkannt</button><button class="chip ${S.nst==='miss'?'on':''}" data-a="nstf" data-v="miss">Stimmen unvollständig</button>`:''}</div><div class="row sp mt8"><button class="b sm" data-a="fclr">Alle zurücksetzen</button><button class="b sm p" data-a="ftog">Fertig</button></div></div>`;
const chips=()=>{const c=[];if(S.fav)c.push(['fav','★ Favoriten']);if(S.fc)c.push(['fc','Komponist: '+S.fc]);if(S.fa)c.push(['fa','Arrangeur: '+S.fa]);if(S.fd)c.push(['fd',S.fd]);if(S.ns)c.push(['ns',(NS.find(n=>n[0]===S.ns)||['',''])[1]]);if(S.miss)c.push(['miss','Angaben fehlen']);if(S.nop)c.push(['nop','Ohne PDF']);if(S.nst)c.push(['nst',S.nst==='no'?'Stimmen nicht erkannt':'Stimmen unvollständig']);
 return c.length?`<div class="row chips">${c.map(([k,l])=>`<button class="chip on" data-a="fx" data-v="${k}" title="Filter entfernen">${esc(l)} <span aria-hidden="true">✕</span></button>`).join('')}${c.length>1?'<button class="chip lnk" data-a="fclr">Alle entfernen</button>':''}</div>`:''};
const hcol=(k,l)=>{const on=(S.sort||'title')===k,d=S.sdir||sdef(k);return`<span class="sh ${on?'on':''}" data-a="srt" data-v="${k}" aria-sort="${on?(d>0?'ascending':'descending'):'none'}">${l}${on?(d>0?' ▲':' ▼'):''}</span>`};
function pieces(){const l=sorted(list()),on=S.genre&&!S.q?S.orph.filter(o=>o.g===S.genre).length:0,oc=on&&S.oo?orphCards(S.genre):'',n=nflt(),
 // Suche ohne Filter: auch noch nicht einsortierte Stücke anzeigen (Filter gelten nur für Stücke mit Angaben)
 oh=S.q.trim()&&!n&&typeof orphFind==='function'?orphFind(S.q):[],
 tile=x=>{const d=m(x);return`<div class="t ${S.sel===x.id?'sel':''}" data-a="sel" data-v="${esc(x.id)}"><div class="cv ${x.cover?'':'ph'}" style="${cvs(x,d.title)}">${art(x,d.title)}<span class="pill">${esc(nice(x.g))}</span>${d.fav?'<span class="star">★</span>':''}</div><b>${esc(d.title)}</b><small>${esc([d.composer,d.arranger&&'arr. '+d.arranger].filter(Boolean).join(' · ')||nice(x.g))}</small></div>`};
 return`<div class="phd"><div class="bar"><h1>${S.q.trim()?'Suche im ganzen Archiv':esc(S.genre?nice(S.genre):'Stücke')}<small>${l.length}</small></h1><div class="row tools"><div class="fwrap"><button class="b ${n?'on':''}" data-a="ftog" aria-expanded="${!!S.fopen}">${IC.filter}<span>Filter</span>${n?`<span class="cnt">${n}</span>`:''}</button>${S.fopen?fpanel():''}</div><select id="ssel" title="Sortieren" aria-label="Sortieren">${Object.entries(SK).filter(([k])=>hasStat()||!['last','count'].includes(k)).map(([k,[lb]])=>`<option value="${k}" ${(S.sort||'title')===k?'selected':''}>↕ ${lb}</option>`).join('')}</select><div class="seg"><button class="${S.mode==='grid'?'on':''}" data-a="mode" data-v="grid" title="Kacheln" aria-label="Kacheln">${IC.grid}</button><button class="${S.mode==='list'?'on':''}" data-a="mode" data-v="list" title="Liste" aria-label="Liste">${IC.list}</button></div>${typeof lstMenu==='function'?lstMenu():''}</div></div>${chips()}${S.mode==='list'&&l.length?`<div class="r hd">${hcol('title','Titel')}${hcol('genre','Genre')}${hcol('composer','Komponist')}${hcol('arranger','Arrangeur')}${hasStat()?hcol('last','Gespielt'):'<span></span>'}${hcol('pdfs','PDFs')}</div>`:''}</div>`+
 (on?`<button class="b obar" data-a="otog">${S.oo?'▾':'▸'} ${pl(on,'PDF','PDFs')} ohne Stückordner in diesem Genre – einsortieren</button>${oc}`:'')+
 (oh.length?orphHits(oh):'')+
 (!l.length&&oh.length?'':!l.length&&!on?`<p class="mu">${S.q.trim()?`Nichts gefunden zu «${esc(S.q.trim())}».`:'Keine Stücke gefunden.'} ${n?'Es ist noch ein Filter aktiv. <button class="b sm" data-a="fclr">Filter entfernen</button>':'Passe die Suche an oder lege ein neues Stück an.'}</p>`:S.mode==='grid'?`<div class="grid">${l.map(tile).join('')}</div>`:`<div class="list lt">${l.map(x=>{const d=m(x);return`<div class="r ${S.sel===x.id?'sel':''}" data-a="sel" data-v="${esc(x.id)}"><b>${d.fav?'★ ':''}${esc(d.title)}</b><span>${esc(nice(x.g))}</span><span>${esc(d.composer||'–')}</span><span>${esc(d.arranger||'–')}</span><span>${hasStat()&&lastPlay(x)?fmt(lastPlay(x)):'–'}</span><span>${x.pdfs.length}</span></div>`}).join('')}</div>`)}
// Gemeinsames Formular für «Neues Stück» und «Bearbeiten» (Felder e_*)
const DIF=['','Leicht','Mittel','Schwer'];
function pform(d,g,neu){const gs=genres(),ins=[...new Set(S.data.map(x=>m(x).instr).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
 return`<div class="row mb sgb"><button class="b" data-a="sgFind">Angaben suchen</button><span class="mu">Durchsucht Dateinamen, Noten, Archiv und Internet.</span></div><div id="sug"></div><label>Titel<input id="e_t" value="${esc(d.title)}"></label><label>Genre<select id="e_g" onchange="$('#e_ngw').hidden=this.value!==''">${gs.map(q=>`<option value="${esc(q)}" ${q===g?'selected':''}>${esc(nice(q))}</option>`).join('')}<option value="" ${gs.length?'':'selected'}>Neues Genre anlegen</option></select></label><label id="e_ngw" ${gs.length?'hidden':''}>Name des neuen Genres<input id="e_ng"></label><div class="two"><label>Komponist<input id="e_c" value="${esc(d.composer)}"></label><label>Arrangeur<input id="e_a" value="${esc(d.arranger)}"></label></div><label>Besetzung<input id="e_i" value="${esc(d.instr)}" list="e_il"><datalist id="e_il">${ins.map(i=>`<option value="${esc(i)}">`).join('')}</datalist></label><label>Schwierigkeit<select id="e_d">${DIF.map(v=>`<option ${v===d.difficulty?'selected':''} value="${v}">${v||'Nicht angegeben'}</option>`).join('')}</select></label><div class="row al"><label class="f1">Dauer<input id="e_du" value="${fmtDur(d.dur)}" placeholder="z. B. 4:30"></label>${neu?'':'<button class="b mb10" data-a="sugDur">Aus Demoaufnahme</button>'}</div><label>Bemerkungen<textarea id="e_n" rows="3">${esc(d.notes)}</textarea></label>`}
// Genre aus dem Formular; gibt es den neuen Namen schon in anderer Schreibweise, gilt das vorhandene. gBad: Namen, die die App für sich braucht
const gVal=()=>{const v=$('#e_g').value;if(v)return v;const n=fname($('#e_ng').value);return genres().find(g=>g.toLowerCase()===n.toLowerCase())||n};
const gBad=g=>/^[_.]/.test(g)||g.toLowerCase()===LITN.toLowerCase()?`«${g}» geht nicht als Genre. Der Name darf nicht mit «_» oder «.» beginnen und nicht «${LITN}» heissen.`:'';
const pvals=()=>{const g=i=>($('#'+i).value||'').trim();return{title:g('e_t'),genre:gVal(),composer:g('e_c'),arranger:g('e_a'),instr:g('e_i'),difficulty:g('e_d'),notes:g('e_n'),dur:parseDur(g('e_du'))}};
// Stückseite: Kopf mit Cover und wichtigsten Angaben, darunter Reiter (Noten, Angaben, Konzerte und Reiter aus Modulen)
const TABS=[{id:'noten',label:'Noten'},{id:'angaben',label:'Angaben'},{id:'konzerte',label:'Konzerte'}];
// PDFs eines Stücks (wird auch vom Modul Stimmen verwendet)
const pdfsHtml=x=>`${x.pdfs.map((f,i)=>`<div class="it"><a data-a="pdf" data-v="${i}" title="${esc(f.n)}">${esc(f.n)}</a>${typeof pdfEdit==='function'?`<button class="mini" data-a="pdfEd" data-v="${i}" title="PDF umbenennen oder ersetzen" aria-label="${esc(f.n)} umbenennen oder ersetzen">${IC.edit}</button>`:''}<button class="mini del" data-a="delpdf" data-v="${i}" title="PDF löschen" aria-label="PDF löschen">${IC.del}</button></div>`).join('')||'<span class="mu">Noch keine PDFs.</span>'}<div class="mt">${dzHtml('p_dz','addpdf','PDFs hinzufügen')}</div>`;
const pmenu=(x,d)=>`<div class="pmenu" role="menu">${typeof druck==='function'?`<button role="menuitem" data-a="drPiece" data-v="${esc(x.id)}">Drucken</button>`:''}<button role="menuitem" data-a="cv">${x.cover?'Cover ändern':'Cover wählen'}</button>${x.cover?'<button role="menuitem" data-a="cvdel">Cover entfernen</button>':''}<a role="menuitem" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent([d.title,d.composer,d.arranger].filter(Boolean).join(' '))}">Im Internet suchen ↗</a><button role="menuitem" data-a="prShow" data-v="s">Verlauf anzeigen</button>${x.dir?(x.dir.web?`<a role="menuitem" href="${esc(x.dir.web)}" target="_blank" rel="noopener">Ordner in OneDrive öffnen ↗</a>`:'<button role="menuitem" data-a="od">Ordner in OneDrive öffnen ↗</button>'):''}${typeof mgeRun==='function'?'<button role="menuitem" data-a="mge">Mit anderem Stück zusammenführen</button>':''}<hr><button role="menuitem" class="dgt" data-a="delp">Stück löschen</button></div>`;
function ptabs(x){const ext=DETAIL.filter(t=>t&&t.id);return[...TABS,...ext]}
function piece(x){const d=m(x),tabs=ptabs(x),t=tabs.find(k=>k.id===S.tab)||tabs[0],p=hasStat()?plays(x):[];
 const facts=[d.difficulty,d.dur?fmtDur(d.dur):'',d.instr,p.length?`${p.length}× gespielt, zuletzt ${fmt(p[0].date)}`:''].filter(Boolean);
 const top=`<div class="ptop"><button class="b" data-a="close">← ${S.bk?esc(bkName(S.bk)):S.q.trim()?'Suche':esc(S.genre?nice(S.genre):'Stücke')}</button>${S.edit?'':`<div class="row"><button class="mini favb" data-a="fav" data-v="${esc(x.id)}" title="${d.fav?'Aus Favoriten entfernen':'Zu Favoriten'}" aria-label="${d.fav?'Aus Favoriten entfernen':'Zu Favoriten'}">${d.fav?'★':'☆'}</button><button class="b" data-a="edit">Bearbeiten</button><div class="mwrap"><button class="b mbtn" data-a="pmenu" aria-label="Weitere Aktionen" aria-haspopup="menu" aria-expanded="${!!S.pm}">⋯</button>${S.pm?pmenu(x,d):''}</div></div>`}</div>`;
 const hero=`<div class="phero"><div class="big cv ${x.cover?'':'ph'}" style="${cvs(x,d.title)}">${art(x,d.title)}</div><div class="pinfo"><span class="gtag" style="--h:${hue(x.g)}">${esc(nice(x.g))}</span><h1>${esc(d.title)}</h1><p class="mu">${esc([d.composer,d.arranger&&'arr. '+d.arranger].filter(Boolean).join(' · ')||'Komponist und Arrangeur nicht angegeben')}</p>${facts.length?`<div class="facts">${facts.map(f=>`<span>${esc(f)}</span>`).join('')}</div>`:''}</div></div>`;
 if(S.edit)return`<div id="detail" class="ppage">${top}${hero}<div class="pan pedit"><h3>Angaben bearbeiten</h3><div class="pcols">${pform(d,x.g,false)}</div>${dzHtml('n_dz','npf','PDFs hinzufügen')}<div class="row dlgb"><button class="b" data-a="cancel">Abbrechen</button><button class="b p" data-a="saveEdit">Speichern</button></div></div></div>`;
 return`<div id="detail" class="ppage">${top}${hero}<div class="ptabs" role="tablist">${tabs.map(k=>{const c=k.count?k.count(x):'';return`<button role="tab" aria-selected="${k===t}" class="${k===t?'on':''}" data-a="ptab" data-v="${k.id}">${esc(k.label)}${c!==''&&c!=null?`<small>${c}</small>`:''}</button>`}).join('')}</div><div class="pan ptab">${tabHtml(t,x)}</div></div>`}
function tabHtml(t,x){const d=m(x);
 if(t.id==='noten')return typeof stTab==='function'?stTab(x):`<h3>PDFs</h3>${pdfsHtml(x)}`;
 if(t.id==='angaben')return`<dl><dt>Titel</dt><dd>${esc(d.title)}</dd><dt>Komponist</dt><dd>${esc(d.composer||'–')}</dd><dt>Arrangeur</dt><dd>${esc(d.arranger||'–')}</dd><dt>Besetzung</dt><dd>${esc(d.instr||'–')}</dd><dt>Genre</dt><dd>${esc(nice(x.g))}</dd><dt>Schwierigkeit</dt><dd>${esc(d.difficulty||'–')}</dd><dt>Dauer</dt><dd>${d.dur?fmtDur(d.dur):'–'}</dd><dt>Ordner</dt><dd>${esc(x.g+' / '+x.p)}</dd></dl>${d.notes?`<h3>Bemerkungen</h3><p class="notes">${esc(d.notes)}</p>`:''}${DETAIL.filter(f=>typeof f==='function').map(f=>f(x)).join('')}`;
 if(t.id==='konzerte'){const ord=c=>(c.date||'9999')+c.name,cs=[...S.C].sort((a,b)=>ord(b).localeCompare(ord(a))),inn=cs.filter(c=>inC(c,x)),out=cs.filter(c=>!inC(c,x));
  return`<h3>Im Programm von</h3>${inn.map(c=>`<div class="it"><span><a data-a="csel" data-v="${esc(c.name)}">${esc(c.name)}</a><small>${c.date?fmt(c.date):kt(c,'Ohne Datum','Mappe')}</small></span><button class="mini del" data-a="rmc" data-v="${esc(c.name)}" title="${kt(c,'Aus dem Konzert entfernen','Aus der Mappe entfernen')}" aria-label="${kt(c,'Aus dem Konzert entfernen','Aus der Mappe entfernen')}">${IC.rm}</button></div>`).join('')||'<span class="mu">Das Stück ist in keinem Konzert und in keiner Mappe.</span>'}
  ${out.length?`<h3>Zu Konzert oder Mappe hinzufügen</h3><div class="row"><select id="pcsel" class="f2" aria-label="Konzert oder Mappe wählen"><option value="">Konzert oder Mappe wählen …</option>${cOpts(out)}</select><button class="b" data-a="pcadd">Hinzufügen</button></div>`:S.C.length?'':'<p class="mu">Noch kein Konzert angelegt.</p>'}`}
 return t.html?t.html(x):''}
Object.assign(A,{
 fav(v){const d=m(byId(v));S.M.pieces[v]={...d,fav:!d.fav};render();lgS(saveM(),byId(v),d.fav?'Aus den Favoriten entfernt':'Zu den Favoriten hinzugefügt')},
 edit(){SG=null;NF=[];S.edit=true;S.eb={...m(byId(S.sel)),g:byId(S.sel).g};render()},cancel(){SG=null;NF=[];S.edit=false;render()},
 async saveEdit(){const x=byId(S.sel),g=i=>$('#'+i).value.trim();let v=S.sel,old=m(x),gv=gVal();if(!gv)return toast('Bitte einen Genre-Namen eingeben',1);if(gBad(gv))return toast(gBad(gv),1);if(isNaN(parseDur(g('e_du'))))return toast('Dauer bitte als Minuten:Sekunden eingeben, z. B. 4:30',1);
  const f={title:g('e_t')||old.title,composer:g('e_c'),arranger:g('e_a'),difficulty:g('e_d'),instr:g('e_i'),notes:g('e_n'),dur:parseDur(g('e_du'))};
  // Hat jemand anderes das Stück geändert, seit das Formular offen ist (S.eb)? Unveränderte Felder übernehmen dessen Stand, bei Widerspruch nachfragen
  if(typeof lvFresh==='function'&&S.eb){const w=await work('Wird gespeichert …',()=>lvFresh(x));if(!S.edit||byId(S.sel)!==x)return;if(w==='weg')return toast(`«${old.title}» wurde inzwischen von ${lvBy('s:'+v)} gelöscht. Deine Eingaben sind nicht gespeichert.`,1);
   const by=lvBy('s:'+v),b=S.eb,cf=[];v=S.sel;old=m(x);
   for(const k in f){if(same0(f[k],b[k]))f[k]=old[k]||(k==='dur'?0:'');else if(!same0(old[k],b[k])&&!same0(old[k],f[k]))cf.push(k)}
   if(gv===b.g)gv=x.g;else if(x.g!==b.g&&x.g!==gv)cf.push('g');
   if(cf.length){const s=(k,q)=>k==='dur'?fmtDur(q):q,r=await lvAsk(by,cf.map(k=>k==='g'?['Genre',nice(gv),nice(x.g)]:[CFN[k],s(k,f[k]),s(k,old[k])]));if(!r)return;if(r==='t')for(const k of cf)if(k==='g')gv=x.g;else f[k]=old[k]}}
  const tt=f.title;
  // neue PDFs zuerst hochladen, solange der Ordner noch am alten Ort ist; bei einem Fehler bleibt das Formular offen
  const pn=NF.map(f=>f.name);if(NF.length)await pdfUp(x,NF);
  const np=folderFor(gv,fname(tt)||x.p,f.arranger||f.composer,x),ren=gv!==x.g||np!==x.p,op=x.p;let id=v;
  if(ren){id=gv+'/'+np;
   // zuerst den Ordner umbenennen: lehnt OneDrive ab, bleibt alles beim Alten und das Formular offen
   await work('Stück wird umbenannt …',()=>mvMeta([['pieces',v,id,{...old,...f}]],async()=>{let gd=S.gh[gv];if(!gd){gd=await S.root.getDirectoryHandle(gv,{create:true});S.gh[gv]=gd}await x.dir.move(gd,np);x.gdir=gd}));
   for(const c of S.C){const cu=itemOf(c,x);if(!cu)continue;c.src=c.src||{};let nw=cu;if(np!==op){let b=np;if(c.items.some(i=>i!==cu&&base(i).toLowerCase()===b.toLowerCase()))b=`${np} (${nice(gv)})`;nw=cu.slice(0,cu.length-base(cu).length)+b}delete c.src[base(cu)];c.src[base(nw)]=id;if(nw!==cu){const mp=(S.M.concerts[c.name]||{}).mp;if(mp&&mp.pr)mp.pr=mp.pr.map(b=>b===base(cu)?base(nw):b);const h=c.h[cu];c.items=c.items.map(i=>i===cu?nw:i);delete c.h[cu];c.h[nw]=h;if(h)enq(`Konzert «${c.name}» anpassen`,()=>h.rename(nw).catch(async e=>{c.items=c.items.map(i=>i===nw?cu:i);delete c.h[nw];c.h[cu]=h;delete c.src[base(nw)];c.src[base(cu)]=id;cmeta(c);await save().catch(()=>{});throw e}))}cmeta(c)}
   if(!S.G.includes(gv))S.G.push(gv);x.g=gv;x.p=np;x.id=id;delete S.M.pieces[v];S.data.sort((a,b)=>a.p.localeCompare(b.p,'de'))}
  else{const vor=S.M.pieces[v];S.M.pieces[v]={...old,...f};try{await work('Wird gespeichert …',saveF)}catch(e){if(vor)S.M.pieces[v]=vor;else delete S.M.pieces[v];throw e}}
  if(id!==v){const{mv,...q}=S.M.pieces[id];S.M.pieces[id]=q;idRefs(v,id)}{const ch=prDiff(old,m(x));if(id!==v&&v.split('/')[0]!==gv)ch.push(`Genre: «${nice(v.split('/')[0])}» → «${nice(gv)}»`);if(pn.length)ch.push('PDFs hinzugefügt: '+pn.join(', '));const sv=id!==v?saveM():1;if(ch.length||id!==v)lgS(sv,x,ch.join('; ')||'Ordner umbenannt',id!==v?{pv:v}:{})}
  S.edit=false;S.sel=id;render();toast('Gespeichert');
  // Titel, Komponist oder Dauer erscheinen auf der Mitgliederseite: Liste neu veröffentlichen, wenn das Stück in einem veröffentlichten Konzert ist
  if(typeof mgPubBg==='function'&&typeof mgShown==='function'&&S.C.some(c=>mgShown(c)&&inC(c,byId(id))))mgPubBg()},
 async pdf(i){const f=byId(S.sel).pdfs[i];return A.showPdf(f.n,f.h)},
 async showPdf(n,h){const u=await work('PDF wird geladen …',async()=>URL.createObjectURL(new Blob([await(await h.getFile()).arrayBuffer()],{type:'application/pdf'})),1);if(S.pdfU)URL.revokeObjectURL(S.pdfU);S.pdfU=u;const d=$('#dlg'),mob=matchMedia('(max-width:900px)').matches;d.className='wide';d.innerHTML=`<div class="sp mb10 row"><b>${esc(n)}</b><div class="row"><a class="b" href="${u}" target="_blank">In neuem Tab</a><button class="b" data-a="dclose">Schliessen</button></div></div>${mob?`<a class="pdfm b p" href="${u}" target="_blank">PDF öffnen</a>`:`<iframe src="${u}" class="pdff"></iframe>`}`;d.showModal()},
 async addpdf(){return A.pdfin(await pickFiles('.pdf,application/pdf',true))},
 async pdfin(l){const x=byId(S.sel),ok=x?pdfOnly(l,x):[];if(!ok.length)return;let n=ok.length;const pn=ok.map(f=>f.name);try{n=await pdfUp(x,ok)}finally{render()}lgS(1,x,'PDFs hinzugefügt: '+pn.join(', '));toast(pl(n,'PDF','PDFs')+' hinzugefügt')},
 async cv(){const[f]=await pickFiles('image/*',false);if(!f)return;const x=byId(S.sel),oc=x.cf;await work('Cover wird hochgeladen …',async()=>{const b=await coverJpg(f),nm='cover.jpg',h=await put(x.dir,nm,b);if(oc&&oc.name.toLowerCase()!==nm)await oc.del();x.cf=h;x.cfid=(h.id||'')+'|'+Date.now();x.cover=URL.createObjectURL(b);idb('cv:'+x.cfid,b)});render();lgS(1,x,oc?'Cover geändert':'Cover hinzugefügt');toast('Cover gespeichert')},
 cvdel(){const x=byId(S.sel),h=x.cf;return sure('Cover entfernen?',`Das Cover von «${esc(m(x).title)}» wird aus dem Stückordner gelöscht.`,'Entfernen').then(ok=>{if(!ok)return;x.cf=null;x.cover='';x.cfid='';render();if(h)lgS(enq('Cover entfernen',async()=>{await h.del();return 1}),x,'Cover entfernt');toast('Cover entfernt')})},
 async delpdf(i){const x=byId(S.sel),f=x.pdfs[+i];if(!await sure('PDF löschen?',`«${esc(f.n)}» wird aus dem Stückordner gelöscht. ${PAPK}`))return;x.pdfs.splice(+i,1);render();lgS(enq('PDF löschen',async()=>{await f.h.del();return 1}),x,`PDF gelöscht: ${f.n}`);toast('PDF gelöscht')},
 async delp(){const x=byId(S.sel),cs=S.C.filter(c=>inC(c,x)).map(c=>c.name);if(!await sure('Stück löschen?',`«${esc(m(x).title)}» wird mit ${x.pdfs.length===1?'der PDF-Datei':`allen ${x.pdfs.length} PDF-Dateien`} gelöscht. ${PAPK}`+(cs.length?`<br><br>Die Kopien in «${cs.map(esc).join('», «')}» bleiben erhalten.`:'')+(typeof lvAlso==='function'&&lvAlso('s:'+x.id)?`<br><br><b>${esc(lvAlso('s:'+x.id))}</b>`:''),'Stück löschen'))return;const ti=m(x).title;
  // erst wenn der Ordner wirklich weg ist, auch die Angaben löschen
  await work('Stück wird gelöscht …',async()=>{await x.dir.del();if(typeof bgDrop==='function')await bgDrop(x)});
  S.data=S.data.filter(y=>y!==x);delete S.M.pieces[x.id];S.sel=null;S.edit=false;render();lgS(saveM(),x,`Stück gelöscht (${pl(x.pdfs.length,'PDF','PDFs')})`,{o:ti});toast('Stück gelöscht')},
 async npf(){nfAdd(await pickFiles('.pdf,application/pdf',true))},
 npdel(i){NF.splice(+i,1);nfShow()},
 async dclose(){if(dlgDirty()&&!await VERW())return;$('#dlg').close()},
 cput(v){return addToC(v,byId(S.sel))},
 pcadd(){const v=($('#pcsel')||{}).value;if(!v)return toast('Bitte zuerst ein Konzert oder eine Mappe wählen',1);return addToC(v,byId(S.sel))},
 ptab(v){S.tab=v;render()},
 pmenu(){S.pm=!S.pm;render()},
 nopf(){S.nop=!S.nop;render()},
 fx(k){if(k==='fav'||k==='miss'||k==='nop')S[k]=false;else S[k]='';render()},
 srt(k){if((S.sort||'title')===k)S.sdir=-(S.sdir||sdef(k));else{S.sort=k;S.sdir=sdef(k)}render()},
 ftog(){S.fopen=!S.fopen;render()},
 flt(v){S.fc=S.fa=S.fd='';S.fav=false;S.q='';const q=$('#q');if(q)q.value='';S.miss=v==='miss';S.nop=v==='nop';S.ns=v==='never'?'never':'';S.nst=v==='nst'?'no':'';S.fopen=false;S.view='pieces';S.genre='';S.sel=null;render()},
 async od(){const x=byId(S.sel),j=await gf(`/drives/${x.dir.drive}/items/${x.dir.id}?$select=webUrl`);if(j.webUrl)window.open(j.webUrl,'_blank','noopener')},
});
VIEWS.pieces=()=>{const x=S.sel&&byId(S.sel);return x?piece(x):pieces()};

// Filterfeld schliessen bei Klick daneben; Sortieren über die Auswahl
document.addEventListener('click',e=>{if(S.fopen&&!e.target.closest('.fwrap')&&!e.target.closest('dialog')){S.fopen=false;render()}});
document.addEventListener('change',e=>{if(e.target.id==='ssel'){S.sort=e.target.value;S.sdir=sdef(S.sort);render()}});
SAFE.add('fx');SAFE.add('srt');
// Menü ⋯ schliessen bei Klick daneben
document.addEventListener('click',e=>{if(S.pm&&!e.target.closest('.mbtn')){S.pm=false;const p=$('.pmenu');if(p)p.remove();const b=$('.mbtn');if(b)b.setAttribute('aria-expanded','false')}});
SAFE.add('ptab');SAFE.add('pmenu');
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.pm){S.pm=false;render();return}if(e.key==='Escape'&&S.fopen&&!document.querySelector('dialog[open]')){S.fopen=false;render()}});
