// Archiv einlesen, Metadaten speichern, Hintergrund-Warteschlange, Schnellstart-Index, Ordner verschieben
async function put(dir,name,blob,cb){const h=await dir.getFileHandle(name,{create:true});h.cb=cb;const w=await h.createWritable();await w.write(blob);await w.close();return h}
const has=async(dir,n,k)=>{try{await(k?dir.getDirectoryHandle(n):dir.getFileHandle(n));return true}catch{return false}};
// Gleichzeitiges Speichern: eigene Änderungen (gegenüber dem zuletzt geladenen Stand) auf den neuen Stand der anderen anwenden
// Verglichen wird pro Feld: Nur wenn beide dasselbe Feld verschieden geändert haben, gilt die eigene Fassung, und cf hält fest, was überschrieben wurde.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),clone0=o=>JSON.parse(JSON.stringify(o));
// leere Werte («», 0, false, fehlt) gelten bei Stücken und Konzerten als gleich, weil m() fehlende Felder so ergänzt
const same0=(a,b)=>same(a||null,b||null);
// Reihenfolge im Programm: eigene Reihenfolge, dazu was andere aufgenommen, ohne das, was andere entfernt haben
function mergeL(a,b,t){if(same(a,b))return t;if(same(t,b))return a;const A=new Set(a),B=new Set(b),T=new Set(t),o=a.filter(i=>T.has(i)||!B.has(i));
 t.forEach((i,n)=>{if(A.has(i)||B.has(i))return;const k=n?o.indexOf(t[n-1]):-1;o.splice(n?(k<0?o.length:k+1):0,0,i)});return o}
const orderBoth=(a,b,t)=>{const c=l=>l.filter(i=>a.includes(i)&&b.includes(i)&&t.includes(i));return!same(c(a),c(b))&&!same(c(t),c(b))&&!same(c(a),c(t))};
// Objekt Schlüssel für Schlüssel zusammenführen; sub: Schlüssel, die selbst nochmals so zusammengeführt werden; hit(Schlüssel, meins, anderes) bei Widerspruch
function mergeO(a,b,t,eq,sub,hit){const o={...t};for(const k of new Set([...Object.keys(a),...Object.keys(b)])){if(eq(a[k],b[k]))continue;
  if(sub.includes(k)&&t[k]){o[k]=mergeO(a[k]||{},b[k]||{},t[k],same,[],()=>{});continue}
  if(k==='order'&&Array.isArray(t[k])&&a[k]){o[k]=mergeL(a[k],b[k]||[],t[k]);if(orderBoth(a[k],b[k]||[],t[k]))hit(k);continue}
  if(!eq(t[k],b[k])&&!eq(t[k],a[k]))hit(k,a[k],t[k]);if(a[k]===undefined)delete o[k];else o[k]=a[k]}return o}
function mergeM(mine,base,theirs,cf=[]){const o={};for(const k of['pieces','concerts','history','cfg']){const a=mine[k]=mine[k]||{},b=base[k]||{},t=theirs[k]||{},r=o[k]={...t};
  if(k==='cfg'){o[k]=mergeO(a,b,t,same,['mg','learn'],f=>cf.push({k,f}));continue}
  for(const id of new Set([...Object.keys(a),...Object.keys(b)])){const x=a[id],y=b[id],z=t[id];if(same(x,y))continue;
   if(x===undefined){delete r[id];continue}
   if(k==='history'){
    // dieselbe Aufführung, von zwei Browsern selbst eingetragen: nur einmal behalten
    if(!y&&!z&&x.c&&Object.values(t).some(h=>h.c===x.c))continue;r[id]=x;continue}
   if(!z){r[id]=x;continue}
   // fehlt der Titel, gilt der Ordnername
   const w=k==='pieces'?q=>({title:id.slice(id.indexOf('/')+1),...q}):q=>q||{};
   r[id]=mergeO(w(x),w(y),w(z),same0,k==='concerts'?['src','am']:[],(f,m,n)=>cf.push({k,id,f,m,n}))}}
 return o}
const CFN={title:'Titel',composer:'Komponist',arranger:'Arrangeur',instr:'Besetzung',difficulty:'Schwierigkeit',dur:'Dauer',notes:'Bemerkungen',st:'Stimmen',date:'Datum',mb:'Konzert oder Mappe',order:'Reihenfolge',mo:'Motto',bes:'Besetzung',tpl:'Vorlagen',acc:'Standardfarbe',inv:'Einladungslink'};
// Meldung, was beim Zusammenführen überschrieben wurde; Felder ohne Namen (z. B. Favorit, Stand der Mappen) zählen nicht
const cfText=cf=>cf.filter(c=>CFN[c.f]).map(c=>{const v=c.f==='date'?fmt(c.n):c.f==='dur'?fmtDur(c.n):typeof c.n==='string'?c.n:'',n=c.k==='cfg'?'Einstellungen':`«${c.k==='pieces'?(S.M.pieces[c.id]||{}).title||c.id:c.id}»`;return`${n}, ${CFN[c.f]}${v?` (überschrieben: «${v.length>60?v.slice(0,60)+'…':v}»)`:''}`}).join('; ');
// Vor dem Schreiben gesperrt, solange die Angaben-Datei fehlt oder beschädigt ist (S.noM, siehe sicherung.js); ohne Kennung nur anlegen, nie überschreiben
async function save(t=0,cf=[]){if(S.noM)throw new Error('Die Angaben des Archivs fehlen. Bitte zuerst zurückholen.');const r=S.root,hd={'Content-Type':'application/octet-stream'};if(S.etag)hd['If-Match']=S.etag;const body=JSON.stringify(S.M,null,1);
 try{const j=await gf(`/drives/${r.drive}/items/${r.id}:/_notenarchiv.json:/content${S.etag?'':'?@microsoft.graph.conflictBehavior=fail'}`,{method:'PUT',headers:hd,body});S.etag=j.eTag;S.baseM=JSON.parse(body);
  if(t){const x=cfText(cf);if(x)toast('Jemand anderes hat gleichzeitig dasselbe geändert. Es gilt deine Fassung: '+x,1);else toast('Gleichzeitige Änderungen von jemand anderem wurden übernommen')}}
 catch(e){if(e.status!==412&&!(e.status===404&&S.etag)&&!(e.status===409&&!S.etag))throw e;if(t>=3)throw new Error('Speichern nicht möglich, weil gleichzeitig jemand anderes speichert. Bitte nochmals versuchen.');
  metaMerge(await metaGet(r),cf);if(typeof lvDue==='function')lvDue();else S.err=1;return save(t+1,cf)}}
// _notenarchiv.json lesen, ohne etwas zu verändern: {tag, M}
async function metaGet(r){let j={},tag=null;try{const it=await gf(`/drives/${r.drive}/items/${r.id}:/_notenarchiv.json?$select=id,eTag`);tag=it.eTag;const s=await(await gf(`/drives/${r.drive}/items/${it.id}/content`,{},1)).text();try{j=JSON.parse(s);if(!j||typeof j!=='object')throw 0}catch{throw Object.assign(new Error('Die Datei «_notenarchiv.json» ist beschädigt und kann nicht gelesen werden'),{bad:1,tag})}}catch(e){if(e.status!==404)throw e;tag=null}
 let c=j.concerts||{};if(Array.isArray(c)){const o={};c.forEach(k=>o[k.name]={date:k.date,order:(k.items||[]).map(i=>i.split('/').pop())});c=o}return{tag,M:{pieces:j.pieces||{},concerts:c,history:j.history||{},cfg:j.cfg||{}}}}
// Eigene Änderungen, die noch nicht gespeichert sind, bleiben beim Neu-Einlesen erhalten. Fehlt die Datei oder ist sie beschädigt, entscheidet sichCheck (sicherung.js)
async function loadMeta(){let j;const leer={pieces:{},concerts:{},history:{},cfg:{}};try{j=await metaGet(S.root)}catch(e){if(!e.bad)throw e;j={tag:e.tag,M:leer,bad:1}}
 if(!S.stale&&S.baseM&&!S.noM&&!j.bad&&!same(S.M,S.baseM)){metaMerge(j,[],1);S.metaW='';return applyTheme()}
 S.metaW=j.bad?'kaputt':j.tag?'':'fehlt';if(!S.metaW)S.noM='';S.etag=j.tag;S.M=j.M;S.baseM=clone0(S.M);applyTheme()}
// Gelesenen Stand übernehmen und eigene, noch nicht gespeicherte Änderungen darauf anwenden
function metaMerge(j,cf,still){if(!j.tag&&S.baseM)j={tag:null,M:clone0(S.baseM)};   // Datei verschwunden: aus dem eigenen Stand neu anlegen
 S.M=mergeM(S.M,S.baseM||{pieces:{},concerts:{}},j.M,cf);S.baseM=clone0(j.M);S.etag=j.tag;if(concSync()&&!still&&S.view==='concerts'&&$('#nav'))(typeof lvRender==='function'?lvRender:render)()}
// Offene Konzerte (S.C) nachführen, sonst schriebe die nächste eigene Änderung (cmeta) den alten Stand zurück. Stücke, die andere eben
// aufgenommen haben, sind hier noch nicht eingelesen: c.pend hält sie im Programm, bis lvPull (gleichzeitig.js) die Ordner liest
function concSync(){let ch=false;for(const c of S.C){const k=S.M.concerts[c.name];if(!k)continue;const s=JSON.stringify([c.date,c.items]),o=(k.order||[]).map(base),ix=i=>{const n=o.indexOf(base(i));return n<0?999:n};
  c.date=k.date||'';c.items=[...c.items].sort((a,b)=>ix(a)-ix(b));c.src={...(k.src||{})};c.pend=o.filter(b=>!c.items.some(i=>base(i)===b));if(s!==JSON.stringify([c.date,c.items]))ch=true}
 return ch}
const rest=async d=>{const a=[];for await(const e of d.entries())a.push(e);return a};
async function kidsOf(dirs,cb){const res=[],ch=[];let nx=0,done=0;for(let i=0;i<dirs.length;i+=20)ch.push(i);
 await Promise.all([0,1,2,3].map(async()=>{while(nx<ch.length){const i=ch[nx++],part=dirs.slice(i,i+20),j=await gf('/$batch',{method:'POST',headers:JH,body:JSON.stringify({requests:part.map((d,k)=>({id:String(k),method:'GET',url:`${d.base()}/children?$top=999&$select=id,name,folder,remoteItem,webUrl,lastModifiedDateTime`}))})});
  for(const r of j.responses){const k=+r.id,d=part[k];res[i+k]=r.status===200&&!r.body['@odata.nextLink']?r.body.value.map(c=>[c.name,wrap(c,d.drive,d)]):await rest(d)}done+=part.length;if(cb)cb(done)}}));return res}
// n: alle offenen Arbeiten, s: davon Änderungen von Hand (ohne stille wie Index und Protokoll), sv: wartendes Speichern, das weitere Änderungen mitnimmt
const Q={p:Promise.resolve(),n:0,s:0,sv:null},LITN='Aktuelle Literatur';
const chip=()=>{const e=$('#chip');if(!e)return;const t=S.off?'⚠ Noch nicht gespeichert, neuer Versuch läuft …':Q.n?'Speichert im Hintergrund …':S.rf?'Aktualisiert im Hintergrund …':typeof bgTxt==='function'?bgTxt():'';e.textContent=t;e.className=t?'on':''};
function enq(label,f,silent){Q.n++;if(!silent)Q.s++;S.mut++;Q.sv=null;chip();return Q.p=Q.p.then(f).catch(e=>{if(!silent){toast(label+': '+e.message,1);S.err=1}}).finally(()=>{Q.n--;if(!silent)Q.s--;chip();if(!Q.n&&S.err){S.err=0;refresh(true).catch(()=>{})}})}
// enq liefert den Rückgabewert von f, bei einem Fehler undefined; saveM liefert 1, wenn gespeichert ist (fürs Protokoll)
// Mehrere Änderungen kurz hintereinander werden zusammen geschrieben: wartet schon ein Speichern als letzte Arbeit, nimmt es die neue Änderung mit
function saveM(){if(Q.sv)return Q.sv;const r=S.root,p=enq('Speichern',async()=>{await new Promise(o=>setTimeout(o,250));if(Q.sv===p)Q.sv=null;return saveR(r)});return Q.sv=p}
// Ist OneDrive gerade nicht erreichbar oder die Datei gesperrt, von selbst weiter versuchen statt aufgeben
const vorbei=e=>e.net||e.auth||[408,423,429].includes(e.status)||e.status>=500;
const svWait=t=>new Promise(o=>{const f=()=>{clearTimeout(h);removeEventListener('online',f);o()},h=setTimeout(f,t);addEventListener('online',f)});
async function saveR(r){for(let t=0;;t++){if(S.root!==r)return;
 try{await save();if(t){S.off='';chip();toast('Wieder verbunden, alles ist gespeichert')}return 1}
 catch(e){if(!vorbei(e)){S.off='';S.baseM=null;throw e}
  S.off=e.message;chip();if(!t)toast(`Noch nicht gespeichert: ${e.net?'keine Verbindung zu OneDrive':e.message.replace(/ Bitte.*$/,'').replace(/\.$/,'')}. Die App versucht es von selbst weiter. Bitte die Seite offen lassen.`,1);await svWait(Math.min(30000,3000*2**t))}}}
// Speichern, auf das ein Formular wartet: Fehler kommen zurück, statt dass weiter versucht wird
const saveF=()=>S.off?Promise.reject(netE()):new Promise((ok,no)=>enq('Speichern',()=>save().then(()=>ok(1),no)));

/* ---------- Umbenennen ohne Datenverlust ---------- */
// Angaben hängen am Namen des Ordners. Darum: 1. Angaben zusätzlich unter dem neuen Namen speichern (mv: [alter Name, Zeit]),
// 2. Ordner umbenennen (f), 3. der Aufrufer entfernt den alten Eintrag. Bricht es dazwischen ab, bringt mvHeal es beim nächsten Einlesen in Ordnung.
// l: [[Bereich 'pieces'|'concerts', alter Schlüssel, neuer Schlüssel, Angaben], …]
async function mvMeta(l,f){for(const[k,o,n,d]of l)S.M[k][n]={...(d||S.M[k][o]),mv:[o,Date.now()]};
 const undo=()=>{for(const[k,,n]of l)delete S.M[k][n]};
 try{await saveF()}catch(e){undo();throw e}
 try{return await f()}catch(e){if(e.status){undo();saveM()}throw e}}
// Stück-ID überall nachführen: Konzerte und Statistik
function idRefs(o,n){if(S.seq)S.seq=S.seq.map(i=>i===o?n:i);if(S.ms&&S.ms.delete(o))S.ms.add(n);for(const c of[...S.C,...Object.values(S.M.concerts)])for(const b in c.src||{})if(c.src[b]===o)c.src[b]=n;if(typeof histRename==='function')histRename(o,n)}
function mvHeal(){let ch=false;const has={pieces:new Set(S.data.map(x=>x.id)),concerts:new Set(S.C.map(c=>c.name))};
 for(const k of['pieces','concerts'])for(const[n,d]of Object.entries(S.M[k])){if(!d||!d.mv||Date.now()-d.mv[1]<3e5)continue;ch=true;const o=d.mv[0],{mv,...q}=d;
  if(!has[k].has(n)){delete S.M[k][n];continue}
  S.M[k][n]=q;if(has[k].has(o))continue;delete S.M[k][o];if(k==='pieces')idRefs(o,n);else if(typeof histConcert==='function')histConcert(o,n)}
 return ch}
// Index (Schnellstart): lokal in IndexedDB und als _app/index.json im Archiv
const skey=()=>'snap:'+S.root.drive+':'+S.root.id;
const snapOf=()=>({v:1,M:S.M,G:S.G,orph:S.orph.map(o=>[o.g,o.n]),data:S.data.map(x=>({g:x.g,p:x.p,pdfs:x.pdfs.map(f=>f.n),cfid:x.cfid||'',mod:x.mod||0})),C:S.C.map(c=>({name:c.name,date:c.date,items:c.items,src:c.src||{},audio:!!(c.audio||c.ha)}))});
async function readSnap(){try{let s=await idb(skey());if(!s){s=await(await gf(appPath(S.root,'index.json')+':/content',{},1)).text();S.remoteSnap=s;idb(skey(),s)}S.localSnap=s;const j=JSON.parse(s);return j.v===1&&j.data?j:null}catch{return null}}
function snapSave(rem){if(S.noM)return;try{const s=JSON.stringify(snapOf());if(s!==S.localSnap){S.localSnap=s;idb(skey(),s)}if(rem&&s!==S.remoteSnap){S.remoteSnap=s;const r=S.root;enq('Index',()=>appPut(r,'index.json',s),1)}}catch{}}
function applySnap(s){S.M=s.M||{pieces:{},concerts:{}};S.G=s.G||[];S.gh={};S.lit=null;S.orph=s.orph.map(([g,n])=>({g,gd:null,n,h:null}));S.data=s.data.map(d=>({id:d.g+'/'+d.p,g:d.g,p:d.p,dir:null,gdir:null,pdfs:d.pdfs.map(n=>({n,h:null})),cover:'',cf:null,cfid:d.cfid,mod:d.mod}));S.C=s.C.map(c=>({name:c.name,dir:null,date:c.date,items:c.items,src:c.src||{},h:{},audio:null,ha:c.audio,au:null}));S.stale=true;applyTheme()}
// Inhalt eines Stückordners (ae: Entwurf einer früheren Version, siehe appTidy)
function pieceOf(kids){const pdfs=[];let cf=null,mod=0,sj=null,vd=null,ae=null;for(const[n,fh]of kids){if(fh.kind!=='file'){if(n.toLowerCase()==='stimmen')vd=fh;continue}if(/\.pdf$/i.test(n)){mod=Math.max(mod,fh.mod||0);pdfs.push({n,h:fh})}else if(/^cover\.(jpe?g|png|webp)$/i.test(n))cf=fh;else if(n==='_stimmen.json')sj=fh;else if(n===ALTE)ae=fh}
 pdfs.sort((a,b)=>a.n.localeCompare(b.n,'de'));return{pdfs,cf,cfid:cf?cf.id+'|'+(cf.mod||0):'',mod,sj,vd,ae}}
// Konzert aus dem Inhalt seines Ordners, Reihenfolge und Datum aus den Metadaten
function concOf(n,d,ent){const kids=ent.filter(([q,qd])=>qd.kind==='directory'&&!q.startsWith('.')),au=kids.find(([q])=>/^audio$/i.test(q)),its=kids.filter(e=>e!==au&&!/^mappen$/i.test(e[0])),k=S.M.concerts[n]||{},o=(k.order||[]).map(base),h={};its.forEach(e=>h[e[0]]=e[1]);const it=its.map(e=>e[0]),ix=a=>{const j=o.indexOf(base(a));return j<0?999:j};it.sort((a,b)=>ix(a)-ix(b)||a.localeCompare(b,'de'));return{name:n,dir:d,date:k.date||'',items:it,src:{...(k.src||{})},h,audio:au?au[1]:null,ha:!!au,au:null}}
async function scan(){const gen=S.gen,P=(t,f)=>prog(t,f),alt={top:[],ent:[]},out=[],orph=[],G=[],gh={},C=[];P('Archiv wird gelesen …',.05);const top=await rest(S.root);alt.top=top.filter(([n])=>ALTS.test(n));
 const gens=top.filter(([g,h])=>h.kind==='directory'&&!/^[_.]/.test(g)&&g!==LITN),litE=top.find(([g,h])=>g===LITN&&h.kind==='directory');
 P('Genres lesen …',.1);const gk=await kidsOf(gens.map(e=>e[1])),ps=[];
 gens.forEach(([g,gd],i)=>{G.push(g);gh[g]=gd;for(const[p,h]of gk[i]){if(h.kind==='directory')ps.push([g,gd,p,h]);else if(/\.pdf$/i.test(p))orph.push({g,gd,n:p,h})}});
 const pk=await kidsOf(ps.map(q=>q[3]),n=>P(`Stücke lesen: ${n} von ${ps.length}`,.15+.7*n/ps.length));
 ps.forEach(([g,gd,p,pd],i)=>{const{ae,...o}=pieceOf(pk[i]);out.push({id:g+'/'+p,g,p,dir:pd,gdir:gd,cover:'',...o});if(ae)alt.ent.push([out[out.length-1],ae])});
 P('Konzerte lesen …',.9);
 if(litE){const ck=(await kidsOf([litE[1]]))[0].filter(([n,d])=>d.kind==='directory'),ik=await kidsOf(ck.map(e=>e[1]));ck.forEach(([n,d],i)=>C.push(concOf(n,d,ik[i])))}
 if(gen!==S.gen)return false;
 const old=new Map(S.data.map(x=>[x.id,x]));out.sort((a,b)=>a.p.localeCompare(b.p,'de'));for(const x of out){const o=old.get(x.id);if(o&&o.cover&&o.cfid===x.cfid)x.cover=o.cover}
 S.G=G;S.gh=gh;S.lit=litE?litE[1]:null;S.orph=orph;S.data=out;S.C=C;S.alt=alt;S.stale=false;P('Fertig',1);return true}
async function refresh(q){const g=++S.gen;S.quiet=!!q;S.rf=!!q;chip();try{const[lv]=await Promise.all([typeof lvBase==='function'?lvBase():null,loadMeta()]),ok=await scan();if(ok){if(lv)lv();if(S.sel&&!byId(S.sel))S.sel=null;if(S.cid&&!cur())S.cid=null;if(S.metaW&&typeof sichCheck==='function')await sichCheck();if(!S.noM&&[mvHeal(),typeof syncHist==='function'&&syncHist()].some(Boolean))saveM();if(!(S.edit&&S.sel))render();snapSave(true);if(typeof sichRun==='function')sichRun(S.root);if(typeof mgDue==='function')mgDue();{const r=S.root,alt=S.alt,d=S.data;enq('Aufräumen',()=>appTidy(r,alt,d),1).then(()=>{if(S.root===r&&typeof bgScan==='function')bgScan()})}const c=cur();if(typeof prFlush==='function')prFlush();if(c&&S.view==='concerts'){ensureNum(c);if(typeof loadAudio==='function')loadAudio(c);if(typeof checkC==='function')checkC(c)}}}finally{if(g===S.gen){S.quiet=false;S.rf=false;chip()}}}
const reload=()=>work('Archiv wird aktualisiert …',()=>refresh(false),1);
async function moveDir(src,parent,name,from){try{return await src.move(parent,name)}catch(e){if(e.status===409||await has(parent,name,1))throw new Error(`Am Ziel gibt es schon einen Ordner «${name}». Es wurde nichts verschoben.`)}const d=await parent.getDirectoryHandle(name,{create:true});await copyDir(src,d);await from.removeEntry(src.name,{recursive:true});return d}
async function copyDir(a,b){for await(const[n,h]of a.entries())h.kind==='file'?await put(b,n,await h.getFile()):await copyDir(h,await b.getDirectoryHandle(n,{create:true}))}
const taken=(g,n,self)=>S.data.some(y=>y!==self&&y.g===g&&y.p.toLowerCase()===n.toLowerCase());
function folderFor(g,t,alt,self){alt=fname(alt);let n=t;if(taken(g,n,self)){n=alt?`${t} (${alt})`:t;for(let k=2;taken(g,n,self);k++)n=`${t} (${alt?alt+' ':''}${k})`}return n}
