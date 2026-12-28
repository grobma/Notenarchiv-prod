// Modul Anwesenheit: wer hat das Archiv gerade offen? Eine Datei für alle im App-Ordner: _app/anwesend.json (ablage.js)
// = {v:1, l: {<Gerät>: {n: Name, u: Konto, w: wo (Text), b: was offen ist (lvKey, gleichzeitig.js), i: Minuten ohne Eingabe, t: Zeit, off: 1 = abgemeldet}}}
// Jeder Browser führt nur seinen eigenen Eintrag nach; Einträge, die älter als ein Tag sind, fallen beim Schreiben weg.
// Als anwesend gilt, wer sich in den letzten AWX gemeldet hat. Alle Zeiten sind Zeiten von OneDrive (AW.skew), nicht der Uhr des Computers.
// Läuft bewusst nicht über enq(): sonst stünde dauernd «Speichert im Hintergrund …» da.
const AWF='anwesend.json',AWT=3e4,AWTS=1e4,AWB=9e4,AWX=24e4,AWI=18e5; // Datei, Abfrage alle 30 s, alle 10 s, solange noch jemand da ist, eigene Meldung alle 90 s, gilt 4 Min., Pause nach 30 Min. ohne Eingabe
const AWK=DEV?'na_dev_geraet':'na_geraet';
// Kennung dieses Browsers (mehrere Tabs teilen sich eine)
let awId='';try{awId=localStorage.getItem(AWK)||''}catch{}
if(!/^[a-z0-9]{8,30}$/.test(awId)){awId=Date.now().toString(36)+Math.random().toString(36).slice(2,8);try{localStorage.setItem(AWK,awId)}catch{}}
// r: Ordner, j/tag: zuletzt gelesener Inhalt und seine Versionskennung, l: andere Personen, st: '' = noch unbekannt | 'ok' | 'err', mute: eigene Meldung geht nicht
const awNeu=r=>({r,j:null,tag:null,l:[],st:'',mute:false,known:null,skew:0,wt:0,w:'',b:'',tk:'',on:false});
let AW=awNeu(null),awLast=Date.now();
// Wo arbeitet diese Person gerade? Erscheint bei den anderen in der Liste
function awWo(){const x=(S.view==='pieces'||S.view==='stimmen')&&S.sel&&byId(S.sel),t=x&&`«${m(x).title}»`;
 if(x)return S.st==='edit'?'teilt Stimmen zu bei '+t:S.edit?'bearbeitet '+t:'schaut '+t+' an';
 if(S.view==='concerts'&&cur())return`${kt(cur(),'im Konzert','in der Mappe')} «${S.cid}»`;
 return{pieces:'in der Stückliste',orph:'beim Einsortieren',concerts:'bei den Konzerten',druck:'beim Drucken',statistik:'in der Statistik',settings:'in den Einstellungen'}[S.view]||'in der Übersicht'}
const awMine=(a,off)=>({n:acct&&(acct.name||acct.username)||'',u:acct&&acct.username||'',w:a.w,...(a.b?{b:a.b}:{}),i:Math.floor((Date.now()-awLast)/6e4),t:Date.now()+a.skew,...(off?{off:1}:{})});
// eigenen Eintrag in den Inhalt j setzen, alte Einträge weglassen
const awSet=(a,j,off)=>{const l={};for(const[k,e]of Object.entries(j&&j.l||{}))if(Date.now()+a.skew-e.t<864e5)l[k]=e;l[awId]=awMine(a,off);return{v:1,l}};
async function awBeat(a){const w=awWo(),b=typeof lvKey==='function'?lvKey():'';if(Date.now()-a.wt<AWB&&w===a.w&&b===a.b)return;a.w=w;a.b=b;
 // Geht die Uhr dieses Computers falsch, zeigt das die Antwort von OneDrive: dann gleich nochmals mit der richtigen Zeit
 try{for(let t=0;t<2;t++){const o=await appEdit(a.r,AWF,j=>awSet(a,j)),k=a.skew;a.j=o.j;a.tag=o.tag;if(o.mod)a.skew=o.mod-Date.now();if(Math.abs(a.skew-k)<2e4)break}a.wt=Date.now();a.mute=false}
 catch(e){if(e.status===404)throw e;if(e.status!==409&&e.status!==412&&e.status!==423)a.mute=true}} // 409/412/423: andere schreiben gerade
async function awRead(a){const it=await jTag(appPath(a.r,AWF));
 if(!it)a.j=a.tag=null;else if(it.eTag!==a.tag){const o=await appRead(a.r,AWF);a.j=o.j;a.tag=o.tag}
 const now=Date.now()+a.skew,l=[];
 for(const[id,e]of Object.entries(a.j&&a.j.l||{})){const age=now-e.t;if(id===awId||e.off||age>AWX)continue;
  l.push({id,n:e.n||e.u||'Unbekannt',u:e.u||id,w:e.w||'',b:e.b||'',i:(+e.i||0)+Math.max(0,Math.floor(age/6e4))})}
 return l.sort((x,y)=>x.i-y.i)}
// Eine Runde: selbst melden, andere lesen, Anzeige nachführen
async function awTick(){awAt=Date.now();const r=S.root;if(!r||!acct||!$('#aw'))return;if(AW.r!==r){awBye();AW=awNeu(r)}const a=AW;if(a.on)return;
 if(Date.now()-awLast>AWI){if(a.wt){awBye();a.wt=0}a.st='';a.known=null;return awPaint()}
 a.on=true;
 try{// Token nur still holen: tok() würde bei abgelaufener Anmeldung die Seite wechseln, mitten in der Arbeit
  a.tk=(await msalApp.acquireTokenSilent({scopes:SC,account:acct})).accessToken;
  if(AW!==a)return;if(typeof lvTick==='function')lvTick();await awBeat(a);const l=await awRead(a);if(AW!==a)return;a.l=l;a.st='ok';awHello(a)}
 catch(e){a.st='err'}
 finally{a.on=false}
 if(AW===a){awPaint();if(typeof lvWarn==='function')lvWarn()}}
// andere Personen (jede einmal, auch wenn sie mehrere Geräte offen hat)
const awMe=x=>x.u===(acct&&acct.username),awAnd=()=>[...new Map(AW.l.filter(x=>!awMe(x)).reverse().map(x=>[x.u,x])).values()].reverse();
// kurze Meldung, wenn jemand dazukommt (nicht über eine Fehlermeldung schreiben)
function awHello(a){const o=awAnd(),neu=a.known?o.filter(x=>!a.known.has(x.u)):[],t=$('#toast');a.known=new Set(o.map(x=>x.u));
 if(neu.length&&!(t&&t.classList.contains('show')))toast(neu.length>1?`${neu.map(x=>x.n).join(' und ')} arbeiten jetzt auch im Archiv`:`${neu[0].n} arbeitet jetzt auch im Archiv`)}
function awPaint(){const b=$('#aw');if(!b)return;const o=awAnd(),n=o.length,ok=AW.st==='ok';
 const t=!ok?AW.st?'Unbekannt':'…':!n?'Nur du':n===1?o[0].n:n+' andere',l=!ok?AW.st?'Es lässt sich gerade nicht feststellen, wer das Archiv offen hat':'Wer hat das Archiv offen? Wird geprüft …':!n?'Du arbeitest gerade allein im Archiv':`${o.map(x=>x.n).join(', ')} ${n===1?'hat':'haben'} das Archiv auch offen`;
 const h=`${AWS}<span>${esc(t)}</span>${ok&&n?`<b>${n+1}</b>`:AW.st==='err'?'<b class="q">?</b>':''}`;if(b.innerHTML!==h)b.innerHTML=h;b.className='b aw'+(ok&&n?' da':'');b.title=l;b.setAttribute('aria-label',l);
 const d=$('#dlg');if(d&&d.open&&d.className==='awd')$('#awl').innerHTML=awList()}
const AWS='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.7"/><path d="M4.8 20c.6-4 3.4-6 7.2-6s6.6 2 7.2 6"/></g></svg>';
const awRow=(n,w,i)=>`<div class="it awr"><i style="--h:${hue(n)}" aria-hidden="true">${esc(n.trim().split(/\s+/).map(s=>s[0]).slice(0,2).join('').toUpperCase())}</i><span><b>${esc(n)}</b><small>${esc(w)}${i>=5?` · seit ${i} Min. nichts gemacht`:''}</small></span></div>`;
function awList(){const o=awAnd(),me=AW.l.filter(awMe),ok=AW.st==='ok';
 return`${ok?`<p class="mu mb10">${o.length?`Ausser dir ${o.length===1?'hat noch 1 Person':`haben noch ${o.length} Personen`} das Archiv offen.`:'Du arbeitest gerade allein im Archiv.'}</p>`:AW.st?'<div class="warn">Es lässt sich gerade nicht feststellen, wer das Archiv offen hat. Die App versucht es weiter.</div>':'<p class="mu mb10">Wird geprüft …</p>'}
 ${ok&&AW.mute?'<div class="warn">Die anderen sehen dich gerade nicht, weil die App deine Anwesenheit nicht speichern konnte.</div>':''}
 ${ok?o.map(x=>awRow(x.n,x.w,x.i)).join(''):''}${awRow((acct.name||acct.username)+' (du)',awWo(),0)}${ok?me.map(x=>awRow(x.n+' (du)','anderes Gerät, '+x.w,x.i)).join(''):''}`}
// Abmelden beim Schliessen: keepalive, damit die Meldung auch nach dem Schliessen des Tabs noch hinausgeht. Klappt das nicht oder hat gerade
// jemand anderes geschrieben (If-Match, damit nichts von anderen verloren geht), läuft der Eintrag nach 4 Min. ab
const awCh=typeof BroadcastChannel==='function'?new BroadcastChannel(AWK):null;
function awBye(){const a=AW;if(!a.tag||!a.tk||!a.wt)return;try{fetch(G+appPath(a.r,AWF)+':/content',{method:'PUT',keepalive:true,headers:{'Content-Type':'application/octet-stream','If-Match':a.tag,Authorization:'Bearer '+a.tk},body:JSON.stringify(awSet(a,a.j,1))}).catch(()=>{})}catch{}a.wt=0;if(awCh)awCh.postMessage(AW.r.id)}
// Schliesst man einen von mehreren Tabs, meldet sich der andere gleich wieder an
if(awCh)awCh.onmessage=e=>{if(AW.r&&AW.r.id===e.data)setTimeout(()=>{AW.wt=0;awTick()},1500)};
window.addEventListener('pagehide',awBye);
window.addEventListener('pageshow',e=>{if(e.persisted)awTick()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){awLast=Date.now();awTick()}});
for(const n of['pointerdown','keydown','wheel','touchstart'])document.addEventListener(n,()=>{const p=Date.now()-awLast>AWI;awLast=Date.now();if(p)awTick()},{passive:true,capture:true});
// Schneller Takt nur, wenn noch jemand (oder ein anderes eigenes Gerät) da ist und der Tab sichtbar ist: schont OneDrive und den Akku
let awAt=0;const awTakt=()=>AW.st==='ok'&&AW.l.length&&!document.hidden?AWTS:AWT;
setInterval(()=>{if(Date.now()-awAt>=awTakt()-500)awTick()},2500);
// wird von shell() (ui.js) aufgerufen, sobald das Archiv offen ist
function awStart(){awPaint();awTick()}
A.awShow=()=>{const d=$('#dlg');d.className='awd';d.innerHTML=`<h2>Wer ist gerade im Archiv?</h2><div id="awl">${awList()}</div><p class="mu mt">Wer die App schliesst, verschwindet nach kurzer Zeit. Nicht sichtbar ist, wer direkt in OneDrive oder mit einer älteren App-Version arbeitet.</p><div class="row dlgb"><button class="b" data-a="dclose">Schliessen</button></div>`;d.showModal();awTick()};
SAFE.add('awShow');
