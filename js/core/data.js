// Archiv einlesen, Metadaten speichern, Hintergrund-Warteschlange, Schnellstart-Index, Ordner verschieben
async function put(dir,name,blob,cb){const h=await dir.getFileHandle(name,{create:true});h.cb=cb;const w=await h.createWritable();await w.write(blob);await w.close();return h}
const has=async(dir,n,k)=>{try{await(k?dir.getDirectoryHandle(n):dir.getFileHandle(n));return true}catch{return false}};
// Gleichzeitiges Speichern: eigene Änderungen (gegenüber dem zuletzt geladenen Stand) auf den neuen Stand der anderen anwenden
const mergeM=(mine,base,theirs)=>{const o={pieces:{...theirs.pieces},concerts:{...theirs.concerts}};for(const k of['pieces','concerts']){const b=base[k]||{};for(const id of new Set([...Object.keys(mine[k]),...Object.keys(b)])){if(JSON.stringify(mine[k][id])===JSON.stringify(b[id]))continue;if(mine[k][id]===undefined)delete o[k][id];else o[k][id]=mine[k][id]}}return o};
async function save(t=0){const r=S.root,hd={'Content-Type':'application/octet-stream'};if(S.etag)hd['If-Match']=S.etag;const body=JSON.stringify(S.M,null,1);try{const j=await gf(`/drives/${r.drive}/items/${r.id}:/_notenarchiv.json:/content`,{method:'PUT',headers:hd,body});S.etag=j.eTag;S.baseM=JSON.parse(body);if(t)toast('Gleichzeitige Änderungen von jemand anderem wurden übernommen')}catch(e){if(e.status!==412)throw e;if(t>=3)throw new Error('Speichern nicht möglich, weil gleichzeitig jemand anderes speichert. Bitte nochmals versuchen.');const mine=S.M,b=S.baseM||{pieces:{},concerts:{}};await loadMeta();S.M=mergeM(mine,b,S.M);S.err=1;return save(t+1)}}
async function loadMeta(){let j={};S.etag=null;try{const it=await gf(`/drives/${S.root.drive}/items/${S.root.id}:/_notenarchiv.json?$select=id,eTag`);S.etag=it.eTag;j=JSON.parse(await(await gf(`/drives/${S.root.drive}/items/${it.id}/content`,{},1)).text())}catch(e){if(e.status!==404)throw e}
 let c=j.concerts||{};if(Array.isArray(c)){const o={};c.forEach(k=>o[k.name]={date:k.date,order:(k.items||[]).map(i=>i.split('/').pop())});c=o}S.M={pieces:j.pieces||{},concerts:c};S.baseM=JSON.parse(JSON.stringify(S.M))}
const rest=async d=>{const a=[];for await(const e of d.entries())a.push(e);return a};
async function kidsOf(dirs,cb){const res=[],ch=[];let nx=0,done=0;for(let i=0;i<dirs.length;i+=20)ch.push(i);
 await Promise.all([0,1,2,3].map(async()=>{while(nx<ch.length){const i=ch[nx++],part=dirs.slice(i,i+20),j=await gf('/$batch',{method:'POST',headers:JH,body:JSON.stringify({requests:part.map((d,k)=>({id:String(k),method:'GET',url:`${d.base()}/children?$top=999&$select=id,name,folder,remoteItem,webUrl,lastModifiedDateTime`}))})});
  for(const r of j.responses){const k=+r.id,d=part[k];res[i+k]=r.status===200&&!r.body['@odata.nextLink']?r.body.value.map(c=>[c.name,wrap(c,d.drive,d)]):await rest(d)}done+=part.length;if(cb)cb(done)}}));return res}
const Q={p:Promise.resolve(),n:0};
const chip=()=>{const e=$('#chip');if(!e)return;const t=Q.n?'Speichert im Hintergrund …':S.rf?'Aktualisiert im Hintergrund …':'';e.textContent=t;e.className=t?'on':''};
function enq(label,f,silent){Q.n++;chip();return Q.p=Q.p.then(f).catch(e=>{if(!silent){toast(label+': '+e.message,1);S.err=1}}).finally(()=>{Q.n--;chip();if(!Q.n&&S.err){S.err=0;refresh(true).catch(()=>{})}})}
const saveM=()=>enq('Speichern',()=>save());
// Index (Schnellstart): lokal in IndexedDB und als _index.json im Archiv
const skey=()=>'snap:'+S.root.drive+':'+S.root.id;
const snapOf=()=>({v:1,M:S.M,G:S.G,orph:S.orph.map(o=>[o.g,o.n]),data:S.data.map(x=>({g:x.g,p:x.p,pdfs:x.pdfs.map(f=>f.n),cfid:x.cfid||'',mod:x.mod||0})),C:S.C.map(c=>({name:c.name,date:c.date,items:c.items,src:c.src||{},audio:!!(c.audio||c.ha)}))});
async function readSnap(){try{let s=await idb(skey());if(!s){s=await(await gf(`/drives/${S.root.drive}/items/${S.root.id}:/_index.json:/content`,{},1)).text();S.remoteSnap=s;idb(skey(),s)}S.localSnap=s;const j=JSON.parse(s);return j.v===1&&j.data?j:null}catch{return null}}
function snapSave(rem){try{const s=JSON.stringify(snapOf());if(s!==S.localSnap){S.localSnap=s;idb(skey(),s)}if(rem&&s!==S.remoteSnap){S.remoteSnap=s;enq('Index',()=>up(S.root.drive,S.root.id,'_index.json',new Blob([s])),1)}}catch{}}
function applySnap(s){S.M=s.M||{pieces:{},concerts:{}};S.G=s.G||[];S.gh={};S.lit=null;S.orph=s.orph.map(([g,n])=>({g,gd:null,n,h:null}));S.data=s.data.map(d=>({id:d.g+'/'+d.p,g:d.g,p:d.p,dir:null,gdir:null,pdfs:d.pdfs.map(n=>({n,h:null})),cover:'',cf:null,cfid:d.cfid,mod:d.mod}));S.C=s.C.map(c=>({name:c.name,dir:null,date:c.date,items:c.items,src:c.src||{},h:{},audio:null,ha:c.audio,au:null}));S.stale=true}
async function scan(){const gen=S.gen,P=(t,f)=>prog(t,f),out=[],orph=[],G=[],gh={},C=[];P('Archiv wird gelesen …',.05);const top=await rest(S.root);
 const gens=top.filter(([g,h])=>h.kind==='directory'&&!/^[_.]/.test(g)&&g!=='Aktuelle Literatur'),litE=top.find(([g,h])=>g==='Aktuelle Literatur'&&h.kind==='directory');
 P('Genres lesen …',.1);const gk=await kidsOf(gens.map(e=>e[1])),ps=[];
 gens.forEach(([g,gd],i)=>{G.push(g);gh[g]=gd;for(const[p,h]of gk[i]){if(h.kind==='directory')ps.push([g,gd,p,h]);else if(/\.pdf$/i.test(p))orph.push({g,gd,n:p,h})}});
 const pk=await kidsOf(ps.map(q=>q[3]),n=>P(`Stücke lesen: ${n} von ${ps.length}`,.15+.7*n/ps.length));
 ps.forEach(([g,gd,p,pd],i)=>{const pdfs=[];let cf=null,mod=0;for(const[n,fh]of pk[i]){if(fh.kind!=='file')continue;if(/\.pdf$/i.test(n)){mod=Math.max(mod,fh.mod||0);pdfs.push({n,h:fh})}else if(/^cover\.(jpe?g|png|webp)$/i.test(n))cf=fh}
  pdfs.sort((a,b)=>a.n.localeCompare(b.n,'de'));out.push({id:g+'/'+p,g,p,dir:pd,gdir:gd,pdfs,cover:'',cf,cfid:cf?cf.id+'|'+(cf.mod||0):'',mod})});
 P('Konzerte lesen …',.9);
 if(litE){const ck=(await kidsOf([litE[1]]))[0].filter(([n,d])=>d.kind==='directory'),ik=await kidsOf(ck.map(e=>e[1]));ck.forEach(([n,d],i)=>{const kids=ik[i].filter(([q,qd])=>qd.kind==='directory'&&!q.startsWith('.')),au=kids.find(([q])=>/^audio$/i.test(q)),its=kids.filter(e=>e!==au),k=S.M.concerts[n]||{},o=(k.order||[]).map(base),h={};its.forEach(e=>h[e[0]]=e[1]);const it=its.map(e=>e[0]),ix=a=>{const j=o.indexOf(base(a));return j<0?999:j};it.sort((a,b)=>ix(a)-ix(b)||a.localeCompare(b,'de'));C.push({name:n,dir:d,date:k.date||'',items:it,src:{...(k.src||{})},h,audio:au?au[1]:null,ha:!!au,au:null})})}
 if(gen!==S.gen)return false;
 const old=new Map(S.data.map(x=>[x.id,x]));out.sort((a,b)=>a.p.localeCompare(b.p,'de'));for(const x of out){const o=old.get(x.id);if(o&&o.cover&&o.cfid===x.cfid)x.cover=o.cover}
 S.G=G;S.gh=gh;S.lit=litE?litE[1]:null;S.orph=orph;S.data=out;S.C=C;S.stale=false;P('Fertig',1);return true}
async function refresh(q){const g=++S.gen;S.quiet=!!q;S.rf=!!q;chip();try{await loadMeta();const ok=await scan();if(ok){if(S.sel&&!byId(S.sel))S.sel=null;if(S.cid&&!cur())S.cid=null;if(!(S.edit&&S.sel))render();snapSave(true);const c=cur();if(c&&S.view==='concerts'){ensureNum(c);if(typeof loadAudio==='function')loadAudio(c);if(typeof checkC==='function')checkC(c)}}}finally{if(g===S.gen){S.quiet=false;S.rf=false;chip()}}}
const reload=()=>work('Archiv wird aktualisiert …',()=>refresh(false));
async function moveDir(src,parent,name,from){try{return await src.move(parent,name)}catch(e){if(e.status===409||await has(parent,name,1))throw new Error(`Am Ziel gibt es schon einen Ordner «${name}». Es wurde nichts verschoben.`)}const d=await parent.getDirectoryHandle(name,{create:true});await copyDir(src,d);await from.removeEntry(src.name,{recursive:true});return d}
async function copyDir(a,b){for await(const[n,h]of a.entries())h.kind==='file'?await put(b,n,await h.getFile()):await copyDir(h,await b.getDirectoryHandle(n,{create:true}))}
const taken=(g,n,self)=>S.data.some(y=>y!==self&&y.g===g&&y.p.toLowerCase()===n.toLowerCase());
function folderFor(g,t,alt,self){alt=fname(alt);let n=t;if(taken(g,n,self)){n=alt?`${t} (${alt})`:t;for(let k=2;taken(g,n,self);k++)n=`${t} (${alt?alt+' ':''}${k})`}return n}
