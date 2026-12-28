// Modul Gleichzeitig: Änderungen anderer Verwalter erscheinen von selbst, und die App warnt, wenn zwei dasselbe bearbeiten.
// Kein eigener Speicher im Archiv. Alle 10 s, allein alle 30 s (mit awTick, anwesend.js), fragt die App nur zwei Versionskennungen ab: von _notenarchiv.json
// (Angaben) und vom Protokoll dieses Monats. Im Protokoll steht, wer was geändert hat; nur diese Stücke werden neu eingelesen,
// dazu die Ordnerlisten von Archiv, Genres und Konzerten.
// Übernommen wird nur, wenn es nichts stört (lvFree): nicht während Formular, Dialog, Stimmen-Editor, laufender Arbeit oder Wiedergabe.
// Daten und Anzeige wechseln immer zusammen, weil Knöpfe mit der Position in der Liste arbeiten.
// seen: Protokoll-Eintrag → Zeit (null = noch kein Ausgangsstand), tag: Versionskennung des Protokolls, q: Einträge anderer, noch nicht übernommen,
// due: es gibt etwas zu übernehmen, wait: frühestens dann, key/hit: was hier gerade offen ist und der letzte fremde Eintrag dazu
const lvNeu=r=>({r,seen:null,mo:'',tag:null,q:[],due:false,wait:0,on:false,run:false,key:'',hit:null});
let LV=lvNeu(null);
const lvMine=new Set();   // Kennungen der Einträge aus diesem Tab (prot in protokoll.js)
const lvOf=()=>LV.r===S.root?LV:(LV=lvNeu(S.root));
const lvDue=()=>{const a=lvOf();a.due=true};
const lvNow=()=>prMonth(Date.now());

/* ---------- Erkennen ---------- */
// Einträge aufnehmen; der erste Aufruf legt nur den Ausgangsstand fest
function lvFeed(a,mo,j,tag){const l=j&&j.e||[],first=!a.seen;if(first)a.seen=new Map();const neu=[];
 for(const e of l){if(a.seen.get(e.id)===e.d)continue;a.seen.set(e.id,e.d);if(!first&&!lvMine.has(e.id)&&Date.now()-Date.parse(e.d)<864e5)neu.push(e)}
 a.mo=mo;a.tag=tag;if(!neu.length)return;
 a.q.push(...neu);a.due=true;for(const e of neu)if(lvHit(e,a.key))a.hit=e;
 if(PR&&PR.id===a.r.id&&PR.ent.has(mo))PR.ent.set(mo,l)}
const lvRead=async(a,mo)=>{const o=await appRead(a.r,prFile(mo));return()=>lvFeed(a,mo,o.j,o.tag)};
// Ausgangsstand beim ganzen Einlesen (refresh in data.js): vorher lesen, erst danach übernehmen, damit nichts dazwischen verloren geht
async function lvBase(){const a=lvOf(),n=a.q.length;try{const f=await lvRead(a,lvNow());return()=>{const k=a.q.length;f();a.q.splice(k);a.q.splice(0,n);if(!a.q.length)a.due=false}}catch{return()=>{}}}
// Eine Runde, aufgerufen von awTick, sobald die Anmeldung noch gilt
async function lvTick(){const a=lvOf(),r=a.r;if(!r||S.stale||S.rf||a.on)return;a.on=true;
 try{const mut=S.mut,mo=lvNow(),j=await gf('/$batch',{method:'POST',headers:JH,body:JSON.stringify({requests:[r.base()+':/_notenarchiv.json',appPath(r,prFile(mo))].map((u,i)=>({id:String(i),method:'GET',url:u+'?$select=id,eTag'}))})});
  const g=i=>{const q=j.responses.find(q=>q.id===String(i));if(q&&q.status===200)return q.body.eTag;if(q&&q.status===404)return null;throw new Error('Abfrage '+(q&&q.status))};
  const mt=g(0),pt=g(1);
  if(pt!==a.tag||mo!==a.mo||!a.seen){const f=await lvRead(a,mo);if(S.root===r)f()}
  // Während hier gespeichert wird, wechselt die Kennung durch die eigene Änderung: dann erst in der nächsten Runde vergleichen
  if(S.root===r&&mt&&mt!==S.etag&&S.mut===mut&&!Q.n)a.due=true}
 catch(e){console.warn('Änderungen abfragen:',e)}finally{a.on=false}
 lvWarn();lvGo()}
// Stört das Übernehmen gerade nicht?
function lvFree(){if(S.stale||S.rf||Q.n||S.edit||S.be||(typeof ED!=='undefined'&&ED)||!$('#nav')||document.querySelector('dialog[open],.prog .drag,#busy.on'))return false;
 if([...document.querySelectorAll('#body audio')].some(e=>!e.paused))return false;
 const f=document.activeElement;return!(f&&f.closest('#body')&&f.matches('input,select,textarea'))||Date.now()-awLast>8000}
function lvGo(){const a=LV;if(a.due&&a.r===S.root&&!a.run&&Date.now()>=a.wait&&Date.now()-awLast<AWI&&lvFree())lvPull(a)}
setInterval(lvGo,2000);

/* ---------- Übernehmen ---------- */
async function lvPull(a){a.run=true;a.wait=Date.now()+1e4;const r=a.r,gen=S.gen,mut=S.mut,n=a.q.length,ents=a.q.slice();
 try{await msalApp.acquireTokenSilent({scopes:SC,account:acct});   // nur still, siehe awTick
  const j=await metaGet(r);if(!j.tag)return;const touch=new Set(),tc=new Set();
  for(const e of ents)for(const i of[e.i,e.pv])if(i)(e.k==='s'?touch:tc).add(i);
  const N=await lvScan(r,touch);
  // inzwischen hier etwas geändert oder angefangen: später nochmals, mit frischem Stand
  if(S.root!==r||S.gen!==gen||S.mut!==mut||!lvFree())return;
  const x=byId(S.sel),c=cur(),xi=S.sel,ci=S.cid;
  metaMerge(j,[],1);lvCommit(N,touch,tc);applyTheme();
  S.sel=x?(S.data.includes(x)?x.id:null):S.sel;S.cid=c?(S.C.includes(c)?c.name:null):S.cid;
  a.q.splice(0,n);a.due=a.q.length>0;a.hit=null;lvRender();snapSave();
  const k=cur();if(k&&S.view==='concerts'){ensureNum(k);loadAudio(k);checkC(k)}
  // kurze Meldung nur, wenn es das betrifft, was gerade offen ist
  const me=S.view==='pieces'&&xi?'s:'+xi:S.view==='concerts'&&ci?'k:'+ci:'',e=ents.filter(e=>lvHit(e,me)).pop(),t=$('#toast');
  if(e&&!(t&&t.classList.contains('show')&&t.classList.contains('err')))toast(`«${e.o}», geändert von ${lvWho(e)}: ${lvTxt(e)}`)}
 catch(e){a.wait=Date.now()+3e4;console.warn('Änderungen übernehmen:',e)}
 finally{a.run=false}}
// Ordnerlisten lesen; den Inhalt eines Stückordners nur, wenn er neu ist oder geändert wurde (touch)
async function lvScan(r,touch){const top=await rest(r),gens=top.filter(([g,h])=>h.kind==='directory'&&!/^[_.]/.test(g)&&g!==LITN),lit=top.find(([g,h])=>g===LITN&&h.kind==='directory');
 const gk=await kidsOf(gens.map(e=>e[1])),ps=[],orph=[],gh={};
 gens.forEach(([g,gd],i)=>{gh[g]=gd;for(const[p,h]of gk[i])if(h.kind==='directory')ps.push({g,gd,p,h});else if(/\.pdf$/i.test(p))orph.push({g,gd,n:p,h})});
 const old=new Map(S.data.map(x=>[x.id,x])),need=ps.filter(q=>{const id=q.g+'/'+q.p,o=old.get(id);return!o||!o.dir||o.dir.id!==q.h.id||touch.has(id)});
 (await kidsOf(need.map(q=>q.h))).forEach((k,i)=>need[i].k=pieceOf(k));
 const ck=lit?(await kidsOf([lit[1]]))[0].filter(([n,d])=>d.kind==='directory'):[],ik=await kidsOf(ck.map(e=>e[1]));
 return{G:gens.map(e=>e[0]),gh,lit:lit?lit[1]:null,orph,ps,ck,ik}}
// Vorhandene Objekte bleiben dieselben (erkannt am Ordner), damit laufende Hintergrundarbeiten nicht ins Leere greifen
function lvCommit(N,touch,tc){const px=new Map(S.data.filter(x=>x.dir).map(x=>[x.dir.id,x])),pc=new Map(S.C.filter(c=>c.dir).map(c=>[c.dir.id,c]));
 S.data=N.ps.map(({g,gd,p,h,k})=>{const id=g+'/'+p,x=px.get(h.id)||{cover:'',cfid:''};
  if(k){if(typeof BG!=='undefined')BG.has.delete(x.id);if(typeof PJ!=='undefined')PJ.delete(x.id);if(SJ&&SJ.id===x.id)SJ=null;if(k.cfid!==x.cfid)x.cover='';const{ae,...o}=k;Object.assign(x,o)}
  return Object.assign(x,{id,g,p,dir:h,gdir:gd})}).sort((a,b)=>a.p.localeCompare(b.p,'de'));
 S.G=N.G;S.gh=N.gh;S.lit=N.lit;S.orph=N.orph;
 S.C=N.ck.map(([n,d],i)=>{const o=pc.get(d.id),k=concOf(n,d,N.ik[i]);if(!o)return k;
  const keep=!tc.has(n)&&!tc.has(o.name)&&o.ha===k.ha;if(keep)k.au=o.au;delete o.mp;delete o.am;delete o.pend;return Object.assign(o,k)})}
// Neu zeichnen, ohne dass Bildlauf, aufgeklappte Bereiche oder der Cursor im Suchfeld verloren gehen
function lvRender(){const b=$('#body'),f=document.activeElement,id=f&&b.contains(f)&&f.id,s=id&&f.selectionStart,st=b.scrollTop,det=()=>[...b.querySelectorAll('details')],op=det().map(d=>d.open);
 render();const d=det();if(d.length===op.length)d.forEach((e,i)=>e.open=op[i]);b.scrollTop=st;
 const n=id&&document.getElementById(id);if(n){n.focus({preventScroll:true});if(s!=null)try{n.setSelectionRange(s,s)}catch{}}}

/* ---------- Warnen ---------- */
// Was ist hier gerade zum Bearbeiten offen? 's:<Stück>' im Formular oder Stimmen-Editor, 'k:<Konzert>'. Steht auch im Anwesenheits-Eintrag (b)
const lvKey=()=>S.sel&&byId(S.sel)&&(S.view==='pieces'&&S.edit||S.view==='stimmen'&&S.st==='edit')?'s:'+S.sel:S.view==='concerts'&&cur()?'k:'+S.cid:'';
const lvHit=(e,key)=>!!key&&key[0]===e.k&&(e.i===key.slice(2)||e.pv===key.slice(2));
const lvWho=e=>acct&&e.u===acct.username?'dir an einem anderen Gerät oder Tab':e.n||e.u||'jemand anderem';
const lvTxt=e=>e.t.length>160?e.t.slice(0,160)+'…':e.t;
// andere, die dasselbe gerade offen haben, als Satz; '' = niemand
function lvAlso(key){if(AW.st!=='ok')return'';const l=AW.l.filter(x=>x.b===key);if(!l.length)return'';const ns=[...new Set(l.filter(x=>!awMe(x)).map(x=>x.n))],was=key[0]==='s'?'dieses Stück':kt({name:key.slice(2)},'dieses Konzert','diese Mappe');
 if(!ns.length)return`Du hast ${was} auch an einem anderen Gerät offen.`;
 return`${ns.join(' und ')} ${ns.length>1?(key[0]==='s'?'bearbeiten':'haben'):key[0]==='s'?'bearbeitet':'hat'} ${was} gerade auch${key[0]==='s'?'':' offen'}.`}
// Hinweis oben auf der Seite, ohne das Formular neu zu zeichnen
function lvWarn(){const b=$('#body');if(!b)return;const a=lvOf(),key=lvKey(),look=key||(S.view==='pieces'&&S.sel&&byId(S.sel)?'s:'+S.sel:''),t=[];
 if(look){const w=lvAlso(look);if(w)t.push(`<b>${esc(key?w:w.replace(' gerade auch.',' gerade.'))}</b>`)}
 if(key[0]==='s'&&a.hit)t.push(`Inzwischen geändert von ${esc(lvWho(a.hit))}: ${esc(lvTxt(a.hit))}`);
 if(key[0]==='s'&&t.length)t.push('Beim Speichern führt die App beide Änderungen zusammen. Habt ihr dasselbe geändert, fragt sie nach.');
 if(key[0]==='k'&&t.length)t.push('Änderungen erscheinen bei euch beiden nach etwa 10 Sekunden.');
 let e=$('#lvw');const h=t.join('<br>');if(!h){if(e)e.remove();return}
 if(!e){e=document.createElement('div');e.id='lvw';e.className='warn';e.setAttribute('role','status');b.prepend(e)}if(e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h}}
// nach jedem render(): beim Öffnen eines Formulars oder Konzerts gleich melden und nachschauen, nicht erst in der nächsten Runde
function lvSee(){const a=lvOf(),k=lvKey();if(k!==a.key){a.key=k;a.hit=null;clearTimeout(lvSee.t);if(k)lvSee.t=setTimeout(awTick,700)}lvWarn()}

/* ---------- Vor dem Speichern ---------- */
// Neusten Stand der Angaben holen und übernehmen, solange das Formular offen ist. x: Stück; wurde sein Ordner umbenannt oder verschoben,
// wird x nachgeführt. Liefert 'weg', wenn der Ordner gelöscht ist. Ohne Verbindung geht es ohne Prüfung weiter, save() führt dann zusammen.
async function lvFresh(x){const r=S.root;if(S.off)throw netE();await Q.p;
 try{const it=await jTag(r.base()+':/_notenarchiv.json');if(!it||it.eTag===S.etag)return'';
  const j=await metaGet(r);if(S.root!==r)return'';metaMerge(j);lvDue();
  try{const a=lvOf();(await lvRead(a,lvNow()))()}catch{}
  if(!x||!x.dir)return'';
  let d;try{d=await gf(x.dir.base()+'?$select=id,name,parentReference')}catch(e){if(e.status===404)return'weg';throw e}
  const pid=d.parentReference&&d.parentReference.id,gd=k=>S.gh[k]&&S.gh[k].id===pid;let g=gd(x.g)?x.g:Object.keys(S.gh).find(gd);
  if(!g){const p=wrap(await gf(`/drives/${x.dir.drive}/items/${pid}`),x.dir.drive,r);g=p.name;S.gh[g]=p;if(!S.G.includes(g))S.G.push(g)}
  if(d.name!==x.p||g!==x.g){const o=x.id,n=g+'/'+d.name;Object.assign(x,{id:n,g,p:d.name,gdir:S.gh[g]});if(!S.M.pieces[n]&&S.M.pieces[o]){S.M.pieces[n]=S.M.pieces[o];delete S.M.pieces[o]}if(S.sel===o)S.sel=n;lvOf().key=lvKey()}}
 catch(e){console.warn('Prüfen vor dem Speichern:',e)}return''}
// Wer hat das zuletzt geändert? Name aus dem Protokoll, falls schon bekannt
const lvBy=key=>{const e=lvOf().q.filter(e=>lvHit(e,key)).pop();return e?lvWho(e):'jemand anderem'};
// Beide haben dasselbe geändert. l: [[Feld, meine Fassung, andere Fassung]] als Text; liefert 'm' (meine), 't' (andere) oder null (zurück)
const lvAsk=(by,l)=>ask('Gleichzeitig geändert',`Das wurde inzwischen auch von ${esc(by)} geändert:</p><div class="lvc">${l.map(([f,a,b])=>`<div><b>${esc(f)}</b><span>Deine Fassung: ${esc(a||'leer')}</span><span>Andere Fassung: ${esc(b||'leer')}</span></div>`).join('')}</div><p class="mu">Welche Fassung soll gelten?`,[[null,'Zurück'],['t','Andere behalten'],['m','Meine speichern','p']]);
