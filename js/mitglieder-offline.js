// Mitgliederseite: Noten auf dem Gerät speichern und ohne Internet öffnen (für Tablets auf dem Notenständer).
// Gespeichert wird pro Konzert und Stimme in IndexedDB dieses Browsers; die Seite selbst hält mitglieder-sw.js bereit.
// Speichern: zuerst lädt die Seite die PDFs selbst (offLoad). Lässt OneDrive das nicht zu, lädt man die PDF in OneDrive herunter
// und wählt sie hier aus (offCard, Zustand «man»). Ansicht: eigener Vollbild-Betrachter mit pdf.js (Blättern, zwei Seiten im Querformat).
// Ein Eintrag (sets): {id: Konzert|Stimme, k, kd: Datum, s: Stimmenschlüssel, sn: Stimmenname, t: gespeichert (ISO), man: von Hand,
//  files: [{nr, t, u: Link, h: Fassung aus der Linkliste, id: Schlüssel im Speicher «f», size}]}; daneben die letzte Linkliste (Speicher «m»).
const OFF=(()=>{
 const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const SV=(d,w=18)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
 const I={tab:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M11 18h2"/>',ok:'<path d="M20 6 9 17l-5-5"/>',l:'<path d="m15 18-6-6 6-6"/>',r:'<path d="m9 18 6-6-6-6"/>',full:'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',klein:'<path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/>'};
 const emb=(()=>{try{return /[?&]embed=1/.test(location.search)||window.top!==window.self}catch{return true}})();
 const ok=!!(window.indexedDB&&navigator.serviceWorker&&window.isSecureContext);
 const ios=/iP(ad|hone|od)/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
 const app=!!navigator.standalone||matchMedia('(display-mode: standalone)').matches;
 const mb=n=>n>=1e6?(n/1e6).toFixed(n>=1e7?0:1).replace('.',',')+' MB':Math.max(1,Math.round(n/1e3))+' KB';
 let sets=[],dbn='',redraw=()=>{},net=true;const run={},man={},msg={};

 /* ---------- Speicher ---------- */
 let dbp=null;const db=()=>dbp||(dbp=new Promise((y,n)=>{const r=indexedDB.open(dbn,1);r.onupgradeneeded=()=>{for(const s of['s','f','m'])r.result.createObjectStore(s)};r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)}));
 const tx=async(st,mode,fn)=>{const d=await db();return new Promise((y,n)=>{const t=d.transaction(st,mode),q=fn(...st.map(s=>t.objectStore(s)));t.oncomplete=()=>y(q&&q.result);t.onabort=t.onerror=()=>n(t.error||new Error('Speicher'))})};
 // andere Tabs können inzwischen gespeichert haben: Liste immer aus dem Speicher
 const load=async()=>{sets=await tx(['s'],'readonly',s=>s.getAll())};
 async function init(repo){if(!ok||emb)return;dbn='na_mg_noten'+(DEV?'_dev':'')+(repo===MG_REPO?'':'_'+repo);try{await load();if(sets.length)shell().catch(()=>{})}catch{sets=[]}}
 const list=()=>sets.length?tx(['m'],'readonly',m=>m.get('liste')).catch(()=>null):Promise.resolve(null);
 let last=null;const keep=j=>{last=j;if(sets.length)tx(['m'],'readwrite',m=>{m.put(j,'liste')}).catch(()=>{})};
 // Dateien der Seite für den Start ohne Internet ablegen
 async function shell(){await navigator.serviceWorker.register('mitglieder-sw.js',{scope:'./mitglieder.html'});const r=await navigator.serviceWorker.ready;
  await new Promise((y,n)=>{const c=new MessageChannel(),t=setTimeout(()=>n(new Error('Zeit abgelaufen')),6e4);c.port1.onmessage=e=>{clearTimeout(t);e.data.ok?y():n(new Error(e.data.err))};r.active.postMessage('fill',[c.port2])})}

 /* ---------- Was gehört dazu, was fehlt ---------- */
 const sid=(c,v)=>c.n+'|'+v.k,setOf=(c,v)=>sets.find(x=>x.id===sid(c,v));
 const same=(f,w)=>f.u===w.u&&(f.h||'')===(w.h||'');
 // alle PDFs für diese Stimme: von selbst die Stücke einzeln, von Hand die ganze Mappe (eine Datei); dazu Stücke ohne Einzelstimmen
 function want(c,v,m){const og=(c.og||[]).flatMap(o=>o.f.map(f=>({nr:o.nr,t:o.t,n:f.n,u:f.u,h:f.h,all:1}))),s=m&&v.s.length>1?[{nr:0,t:c.m?'Ganze Mappe':'Ganzes Konzert',u:v.u,h:v.h}]:v.s;return[...s,...og].filter(w=>w.u&&w.u!=='#').sort((a,b)=>a.nr-b.nr)}
 const lack=(c,v,x)=>want(c,v,x.man).filter(w=>!x.files.some(f=>same(f,w)));
 const playlist=(c,v,x)=>want(c,v,x.man).map(w=>{const f=x.files.find(q=>q.u===w.u);return f&&{...f,nr:w.nr,t:w.t}}).filter(Boolean);
 const fileOf=u=>{for(const x of sets){const f=x.files.find(q=>q.u===u);if(f)return[x,f]}return null};

 /* ---------- Speichern ---------- */
 const isPdf=b=>{const a=new Uint8Array(b,0,Math.min(1024,b.byteLength));return String.fromCharCode(...a).includes('%PDF-')};
 async function store(c,v,m,got){const id=sid(c,v),now=want(c,v,m),nid=()=>crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random();const add=got.map(([w,b])=>({nr:w.nr,t:w.t,u:w.u,h:w.h||'',id:nid(),size:b.byteLength,b}));
  await tx(['s','f','m'],'readwrite',(s,f,ml)=>{const q=s.get(id);q.onsuccess=()=>{const old=q.result,files=[];
   for(const o of old?old.files:[]){const w=now.find(x=>x.u===o.u);if(w&&!add.some(a=>a.u===o.u))files.push(o);else f.delete(o.id)}
   for(const{b,...a}of add){f.put(b,a.id);files.push(a)}
   s.put({id,k:c.n,kd:c.d||'',s:v.k,sn:v.n,t:new Date().toISOString(),man:!!m,files},id);if(last)ml.put(last,'liste')}});
  await load()}
 const errT=e=>e&&e.name==='QuotaExceededError'?'Auf diesem Gerät ist zu wenig Speicherplatz frei.':'Das Speichern auf diesem Gerät hat nicht geklappt.';
 async function ready(){try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch{}await shell()}
 // Eine PDF laden, bei Störungen (OneDrive überlastet, kurz keine Verbindung) bis zu dreimal versuchen
 const pause=ms=>new Promise(y=>setTimeout(y,ms));
 async function grab(u){for(let t=0;;t++)try{const b=await offLoad(u);if(!isPdf(b))throw new Error('keine PDF');return b}catch(e){if(t>=2||e.fest||[400,403,404,410].includes(e.status))throw e;await pause(Math.min((e.wait||0)*1000||[800,2500][t],2e4))}}
 async function save(c,v,quiet){const id=sid(c,v);if(run[id])return;const x=setOf(c,v),todo=x&&!x.man?lack(c,v,x):want(c,v),n=todo.length;let done=0,why='',last=null,bad=[];run[id]={i:0,n};delete msg[id];if(!quiet)redraw();
  const one=async w=>{try{const b=await grab(w.u);await store(c,v,false,[[w,b]]);done++}catch(e){console.warn('Speichern',w.t,e);last=e;bad.push(w);if(e&&e.name==='QuotaExceededError')why=errT(e)}
   if(run[id]){run[id].i=done;const p=document.getElementById('mgoffp');if(p&&p.dataset.id===id){p.value=done;p.nextElementSibling.textContent=`${done} von ${n}`}}};
  // die erste PDF allein: holt den Schlüssel und zeigt, ob das direkte Laden überhaupt geht; dann drei gleichzeitig
  const q=[...todo];while(q.length&&!done&&bad.length<2&&!why)await one(q.shift());
  if(done)await Promise.all([0,1,2].map(async()=>{while(q.length&&!why)await one(q.shift())}));
  // was trotzdem fehlt, zum Schluss nochmals einzeln
  if(done&&bad.length&&!why){const b=bad;bad=[];await pause(1500);for(const w of b)if(!why)await one(w)}
  const code=last&&last.status?` (Fehler ${last.status})`:'';
  if(n&&!done&&!quiet){if(navigator.onLine&&!why)man[id]=1;else msg[id]=why||'Keine Internetverbindung. Bitte später nochmals versuchen.'}
  else if((bad.length||why)&&!quiet)msg[id]=why||`${bad.length===1?`«${bad[0].t}» liess`:bad.length+' Stücke liessen'} sich nicht laden${code}. Tippe nochmals auf «Aktualisieren», der Rest ist gespeichert.`;
  if(done||!n)await fin(id);
  delete run[id];redraw()}
 async function fin(id){try{await ready().catch(async()=>{await pause(2000);await shell()})}catch(e){console.warn('Seite ohne Internet',e);msg[id]='Die Noten sind gespeichert, aber die Seite ist noch nicht für den Start ohne Internet bereit. Bitte die Seite mit Internet neu laden.'}}
 async function pick(c,v,w,file){const id=sid(c,v);delete msg[id];try{const b=await file.arrayBuffer();if(!isPdf(b))msg[id]=`«${file.name}» ist keine PDF.`;else{await store(c,v,true,[[w,b]]);await fin(id)}}catch(e){msg[id]=errT(e)}redraw()}
 async function drop(id){await tx(['s','f'],'readwrite',(s,f)=>{const q=s.get(id);q.onsuccess=()=>{for(const o of q.result?q.result.files:[])f.delete(o.id);s.delete(id)}});delete man[id];delete msg[id];await load();
  // nichts mehr gespeichert: auch die Seite nicht länger bereithalten
  if(!sets.length)try{await tx(['m'],'readwrite',m=>{m.clear()});const r=await navigator.serviceWorker.getRegistration('mitglieder.html');if(r&&/mitglieder-sw\.js$/.test((r.active||r.installing||r.waiting||{}).scriptURL||''))await r.unregister();
   await caches.delete('na-mg'+location.pathname.replace(/[^/]*$/,''))}catch{}
  redraw()}
 // nach dem Laden der Liste: geänderte Stücke von selbst nachladen, wo das Laden schon einmal geklappt hat
 function sync(D){for(const x of sets){if(x.man)continue;const c=D.k.find(k=>k.n===x.k),v=c&&(c.st||[]).find(s=>s.k===x.s);if(v&&lack(c,v,x).length)save(c,v,true)}}

 /* ---------- Bereich unter der gewählten Stimme ---------- */
 let cc=null,cv=null;
 function card(c,v){cc=c;cv=v;if(emb)return ok?`<p class="mgtip">${SV(I.tab,16)}<span>Noten auf dem Tablet speichern und ohne Internet öffnen: <a href="${E(location.href.replace(/([?&])embed=1&?/,'$1').replace(/[?&](?=#|$)/,''))}" target="_blank" rel="noopener">diese Seite in einem eigenen Fenster öffnen</a>.</span></p>`:'';
  if(!ok||!dbn||!want(c,v).length)return'';const id=sid(c,v),x=setOf(c,v),r=run[id],m=msg[id]?`<p class="mgoffe" role="alert">${E(msg[id])}</p>`:'';
  if(r)return`<div class="mgoff"><b>Wird auf diesem Gerät gespeichert …</b><div class="mgoffr"><progress id="mgoffp" data-id="${E(id)}" max="${r.n}" value="${r.i}"></progress><small>${r.i} von ${r.n}</small></div></div>`;
  const miss=x?lack(c,v,x):[],pl=x?playlist(c,v,x):[],byHand=(!x||miss.length)&&(man[id]||(x&&x.man));
  const open=pl.length?`<button class="mgl mgp mgloc" data-off="open"><span class="mgli">${SV(I.tab)}</span><span>Noten öffnen<small>${pl.length===1&&!pl[0].nr?c.m?'Ganze Mappe':'Ganzes Konzert':pl.length===1?'1 Stück':pl.length+' '+(x.man?'PDFs':'Stücke')} auf diesem Gerät, geht auch ohne Internet</small></span><b>${SV(I.r)}</b></button>`:'';
  const old=x&&miss.some(w=>x.files.some(f=>f.u===w.u));
  // von Hand: jede nötige PDF in OneDrive herunterladen und hier auswählen
  if(byHand&&net){const w=want(c,v,true);return`<div class="mgoff">${open}<b>${old?'Es gibt eine neue Fassung':'Noten auf diesem Gerät speichern'}</b><p class="mu mgsm">OneDrive gibt die PDF nicht direkt an diese Seite weiter. So geht es in zwei Schritten:</p>
   <ol class="mgoffs"><li>PDF in OneDrive öffnen und dort auf <b>Herunterladen</b> tippen.</li><li>Zurück auf dieser Seite <b>Datei wählen</b> antippen und die heruntergeladene PDF nehmen (iPad: «Dateien» › «Downloads»).</li></ol>
   ${w.map((q,i)=>{const have=x&&x.files.some(f=>same(f,q));return`<div class="mgofff"><span>${have?SV(I.ok,16):''}${q.nr?`<i>${q.nr}</i> `:''}${E(q.t)}${q.all?`<small>${E(q.n)}, alle Stimmen</small>`:''}</span><a class="b sm" href="${E(q.u)}" target="_blank" rel="noopener">PDF öffnen ↗</a><label class="b sm${have?'':' p'}">${have?'Ersetzen':'Datei wählen'}<input type="file" accept="application/pdf,.pdf" data-offf="${i}"></label></div>`}).join('')}${m}
   <div class="row">${x?'<button class="b sm" data-off="del">Vom Gerät löschen</button>':'<button class="b sm" data-off="noman">Abbrechen</button>'}</div></div>`}
  if(!x){if(!net)return`<p class="mu mgsm">Diese Noten sind nicht auf dem Gerät gespeichert. Dafür braucht es einmal Internet.</p>`;
   return`<div class="mgoff"><div class="mgoffh"><span class="mgli">${SV(I.tab)}</span><span><b>Ohne Internet spielen</b><small>Speichert deine Noten auf diesem Gerät, zum Beispiel fürs Probelokal.</small></span><button class="b p" data-off="save">Auf diesem Gerät speichern</button></div>
    ${ios&&!app?'<p class="mu mgsm">iPad und iPhone: Füge diese Seite zuerst zum Home-Bildschirm hinzu (Teilen-Symbol › «Zum Home-Bildschirm»), öffne sie von dort und speichere erst dann. Safari löscht Gespeichertes sonst, wenn du die Seite etwa eine Woche nicht öffnest.</p>':''}${m}</div>`}
  return`<div class="mgoff">${open}${miss.length?`<div class="mgoffh"><span>${old?'Es gibt eine neue Fassung deiner Noten.':`${miss.length===1?'Eine PDF fehlt':miss.length+' PDFs fehlen'} noch auf diesem Gerät.`}</span>${net?'<button class="b p" data-off="save">Aktualisieren</button>':'<small class="mu">Aktualisieren geht mit Internet.</small>'}</div>`:''}${m}
   <div class="mgoffi mu"><span>${SV(I.ok,14)} Gespeichert am ${E(new Date(x.t).toLocaleDateString('de-CH'))}, ${mb(x.files.reduce((a,f)=>a+f.size,0))}</span><button class="b sm" data-off="del">Vom Gerät löschen</button></div></div>`}
 // Konzerte, die nicht mehr auf der Liste stehen, aber noch auf dem Gerät liegen
 const orphans=D=>{const o=sets.filter(x=>{const c=D.k.find(k=>k.n===x.k);return!c||!(c.st||[]).some(s=>s.k===x.s)});return o.length?`<h2>Nur noch auf diesem Gerät</h2>${o.map(x=>`<div class="mgoffo"><span><b>${E(x.k)}</b><small>${E(x.sn)}, nicht mehr auf der Mitgliederseite</small></span><button class="b sm" data-off="oopen" data-id="${E(x.id)}">Öffnen</button><button class="b sm" data-off="odel" data-id="${E(x.id)}">Löschen</button></div>`).join('')}`:''};
 document.addEventListener('click',e=>{const a=e.target.closest('a[data-fu]');
  // ohne Internet führen die Links nach OneDrive nirgends hin: gespeicherte Stücke öffnen sich vom Gerät
  if(a&&!net){e.preventDefault();const x=cc&&cv&&setOf(cc,cv),p=x?playlist(cc,cv,x):[],i=p.findIndex(f=>f.u===a.dataset.fu);if(i>=0)return view(p,i);const f=fileOf(a.dataset.fu);if(f)view([f[1]],0);else if(p.length&&!p[0].nr)view(p,0);return}
  const b=e.target.closest('[data-off]');if(!b)return;const k=b.dataset.off,id=b.dataset.id;
  if(k==='oopen'){const x=sets.find(q=>q.id===id);if(x)view([...x.files].sort((p,q)=>p.nr-q.nr),0);return}
  if(k==='odel'||(k==='del'&&cc&&cv)){if(b.dataset.sure){drop(id||sid(cc,cv)).catch(()=>{});return}b.dataset.sure=1;b.textContent='Wirklich löschen?';b.classList.add('dg');return}
  if(!cc||!cv)return;
  if(k==='save')save(cc,cv);else if(k==='noman'){delete man[sid(cc,cv)];redraw()}else if(k==='open'){const x=setOf(cc,cv);if(x)view(playlist(cc,cv,x),0)}});
 document.addEventListener('change',e=>{const i=e.target.dataset&&e.target.dataset.offf;if(i==null||!cc||!cv||!e.target.files[0])return;pick(cc,cv,want(cc,cv,true)[+i],e.target.files[0])});

 /* ---------- Betrachter ---------- */
 const lib=()=>window.pdfjsLib?Promise.resolve():new Promise((y,n)=>{const s=document.createElement('script');s.src='lib/pdf.min.js';s.onload=()=>{pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';y()};s.onerror=()=>{s.remove();n(new Error('pdf.js'))};document.head.appendChild(s)});
 let V=null;
 async function view(files,at){if(V||!files.length)return;const back=document.activeElement;const el=document.createElement('div');el.id='mgv';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Noten');
  el.innerHTML=`<div class="mgvb"><button class="b" data-v="x">✕ Schliessen</button><select aria-label="Stück wählen"${files.length<2?' hidden':''}>${files.map((f,i)=>`<option value="${i}">${f.nr?f.nr+'. ':''}${E(f.t)}</option>`).join('')}</select><span class="f1"></span><span class="mgvn" aria-live="polite"></span><div class="mgvg" role="group" aria-label="Seiten auf dem Bildschirm"><button data-v="1" title="Eine ganze Seite">1 Seite</button><button data-v="2" title="Zwei Seiten nebeneinander">2 Seiten</button></div><div class="mgvg mgvzo" role="group" aria-label="Grösse der Noten"><button data-v="-" title="Kleiner" aria-label="Kleiner" disabled>−</button><button data-v="+" title="Grösser" aria-label="Grösser">+</button></div><button class="b" data-v="f" title="Leiste ausblenden, mehr Platz für die Noten">${SV(I.full,16)}<i>Vollbild</i></button></div>
   <div class="mgvs"><div class="mgvp"><p>Wird geöffnet …</p></div><button class="mgvz mgvl" data-v="p" aria-label="Zurückblättern" title="Zurückblättern" disabled><i>${SV(I.l,26)}</i></button><button class="mgvz mgvr" data-v="n" aria-label="Weiterblättern" title="Weiterblättern" disabled><i>${SV(I.r,26)}</i></button></div>
   <div class="mgvm"><button class="mgvx" data-v="x" aria-label="Noten schliessen" title="Noten schliessen">✕</button><button data-v="f" title="Leiste wieder einblenden">${SV(I.klein,16)} Vollbild beenden</button></div>`;
  el.tabIndex=-1;document.body.appendChild(el);document.documentElement.classList.add('mgvo');
  V={el,files,f:at,p:1,z:1,docs:new Map(),pages:new Map(),go:0,back,shown:[]};const st=el.querySelector('.mgvs'),selc=el.querySelector('select');
  history.pushState({mgv:1},'',location.href);el.focus({preventScroll:true});
  selc.onchange=()=>{V.f=+selc.value;V.p=1;show();selc.blur()};
  el.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b){const k=b.dataset.v;if(k==='x')return history.back();if(k==='1'||k==='2'){setTwo(k);V.p=V.shown[0]||1;V.pages.clear();el.focus({preventScroll:true});return show()}if(k==='+'||k==='-'){zoom(V.z*(k==='+'?1.35:1/1.35));return}if(k==='f'){V.p=V.shown[0]||V.p;el.classList.toggle('mgvf');V.pages.clear();el.focus({preventScroll:true});return show()}
    if(V.sw||zoomed())return;if(e.detail)el.focus({preventScroll:true});return turn(k==='n'?1:-1)}
   // auch neben dem Pfeil: das äussere Drittel blättert; doppelt in die Mitte tippen vergrössert, vergrössert doppelt tippen zeigt wieder alles
   if(V.sw||!e.target.closest('.mgvs')||nativ())return;const h=zoomed()?0:side(e.clientX);if(h)return turn(h);
   const l=V.tap,now=Date.now();V.tap=[now,e.clientX,e.clientY];if(l&&now-l[0]<380&&Math.hypot(e.clientX-l[1],e.clientY-l[2])<40){V.tap=null;zoom(zoomed()?1:2,e.clientX,e.clientY)}});
  st.addEventListener('mousemove',e=>{const h=zoomed()?0:side(e.clientX);st.classList.toggle('mgvhl',h<0);st.classList.toggle('mgvhr',h>0)});st.addEventListener('mouseleave',()=>st.classList.remove('mgvhl','mgvhr'));

  // Zoomen mit zwei Fingern, am Computer mit Ctrl und Mausrad oder Trackpad
  let pz=null;const mid=t=>[(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2,Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)];
  st.addEventListener('touchstart',e=>{if(e.touches.length===2&&V.shown.length){const m=mid(e.touches);pz={d:m[2]||1,z:V.z,x:m[0],y:m[1]}}},{passive:true});
  st.addEventListener('touchmove',e=>{if(!pz||e.touches.length!==2)return;e.preventDefault();const m=mid(e.touches),s=st.querySelector('.mgvp');s.scrollLeft-=m[0]-pz.x;s.scrollTop-=m[1]-pz.y;pz.x=m[0];pz.y=m[1];zoom(pz.z*m[2]/pz.d,m[0],m[1])},{passive:false});
  for(const t of['touchend','touchcancel'])st.addEventListener(t,e=>{if(pz&&e.touches.length<2){pz=null;V.sw=1;setTimeout(()=>{if(V)V.sw=0},400);if(V.z<1.05)zoom(1)}},{passive:true});
  st.addEventListener('gesturestart',e=>e.preventDefault());
  st.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();zoom(V.z*Math.exp(-Math.max(-60,Math.min(60,e.deltaY))/150),e.clientX,e.clientY)},{passive:false});
  let t0=null;st.addEventListener('touchstart',e=>{t0=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;V.sw=0},{passive:true});
  st.addEventListener('touchmove',e=>{if(e.touches.length>1)t0=null},{passive:true});
  st.addEventListener('touchend',e=>{if(!t0||zoomed())return;const t=e.changedTouches[0],dx=t.clientX-t0[0],dy=t.clientY-t0[1];t0=null;if(Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(dy)){V.sw=1;setTimeout(()=>{if(V)V.sw=0},400);turn(dx<0?1:-1)}},{passive:true});
  awake();show()}
 const side=x=>x>innerWidth*.67?1:x<innerWidth*.33?-1:0;
 // Eine oder zwei Seiten nebeneinander: gemerkt pro Lage des Geräts (quer: ohne Wahl zwei, hoch: eine)
 const wideV=()=>{const[w,h]=box();return w>h*1.15},twoK=()=>'na_mg_seiten_'+(wideV()?'quer':'hoch');
 const two=()=>{let v='';try{v=localStorage.getItem(twoK())||''}catch{}v=v||V[twoK()]||'';return v?v==='2':wideV()},setTwo=k=>{V[twoK()]=k;try{localStorage.setItem(twoK(),k)}catch{}};
 const nativ=()=>!!(window.visualViewport&&visualViewport.scale>1.05),zoomed=()=>!!(V&&V.z>1.01)||nativ();
 // Vergrössern (1 = ganze Seite, höchstens 4); der Punkt x/y bleibt an seiner Stelle. Danach die Seite scharf nachzeichnen
 function zoom(z,x,y){const v=V;if(!v||!v.shown.length)return;const s=v.el.querySelector('.mgvp'),w=s.firstElementChild,b=s.getBoundingClientRect();if(x==null){x=b.left+b.width/2;y=b.top+b.height/2}
  z=Math.max(1,Math.min(4,z));if(z<1.02)z=1;const a=w.getBoundingClientRect(),fx=(x-a.left)/a.width,fy=(y-a.top)/a.height;v.z=z;
  for(const c of w.children)fit(c,z);const n=w.getBoundingClientRect();s.scrollLeft+=n.left+fx*n.width-x;s.scrollTop+=n.top+fy*n.height-y;ends();clearTimeout(v.zt);v.zt=setTimeout(sharp,250)}
 const fit=(c,z)=>{c.style.width=Math.floor(c.mgw*z)+'px';c.style.height=Math.floor(c.mgh*z)+'px'};
 async function sharp(){const v=V;if(!v||v.z<=1.01)return;const go=v.go,z=v.z,ps=v.shown;try{const d=await doc(v.f),cs=[];for(const p of ps)cs.push(await paint(d,p,ps.length,z));if(V===v&&v.go===go&&v.z===z)v.el.querySelector('.mgvw').replaceChildren(...cs)}catch{}}
 // Bildschirm bleibt an, solange die Noten offen sind
 async function awake(){try{if(V&&navigator.wakeLock&&document.visibilityState==='visible'){const w=await navigator.wakeLock.request('screen');if(V)V.wake=w;else w.release()}}catch{}}
 document.addEventListener('visibilitychange',awake);
 function close(){if(!V)return;const v=V;V=null;v.el.remove();document.documentElement.classList.remove('mgvo');if(v.wake)v.wake.release().catch(()=>{});for(const d of v.docs.values())d.then(x=>x.destroy()).catch(()=>{});if(v.back&&v.back.isConnected)v.back.focus({preventScroll:true})}
 addEventListener('popstate',close);
 // Tasten; Blätterpedale melden sich als Pfeil- oder Bild-Tasten
 addEventListener('keydown',e=>{if(!V||e.target.tagName==='SELECT'||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;
  if(['ArrowRight','ArrowDown','PageDown'].includes(k)||(k===' '&&e.target.tagName!=='BUTTON')){e.preventDefault();turn(1)}else if(['ArrowLeft','ArrowUp','PageUp'].includes(k)){e.preventDefault();turn(-1)}else if(k==='Escape'){e.preventDefault();V.el.classList.contains('mgvf')?V.el.querySelector('.mgvm [data-v=f]').click():history.back()}});
 let rz=0;addEventListener('resize',()=>{if(!V||nativ())return;clearTimeout(rz);rz=setTimeout(()=>{if(V){V.p=V.shown[0]||V.p;V.pages.clear();show()}},200)});
 // höchstens drei PDFs gleichzeitig offen halten
 function doc(i){const v=V;let p=v.docs.get(i);if(p)v.docs.delete(i);else p=(async()=>{await lib();const b=await tx(['f'],'readonly',s=>s.get(v.files[i].id));if(!b)throw new Error('fehlt');return pdfjsLib.getDocument({data:new Uint8Array(b),isEvalSupported:false}).promise})();
  v.docs.set(i,p);p.catch(()=>v.docs.delete(i));
  if(v.docs.size>3){const k=v.docs.keys().next().value;const o=v.docs.get(k);v.docs.delete(k);for(const q of[...v.pages.keys()])if(q.startsWith(k+':'))v.pages.delete(q);o.then(x=>x.destroy()).catch(()=>{})}
  return p}
 const box=()=>{const s=V.el.querySelector('.mgvs');return[s.clientWidth,s.clientHeight]};
 // Aufteilung eines PDFs auf Bildschirme, immer ab Seite 1 gezählt, damit vor- und zurückblättern dieselben Paare zeigt:
 // [[1,2],[3,4],[5]]; Querformat-Seiten stehen allein
 async function layout(d){if(!d.mgw)d.mgw=await Promise.all(Array.from({length:d.numPages},async(_,i)=>{const a=(await d.getPage(i+1)).getViewport({scale:1});return a.width>a.height}));
  const o=[],t=two();for(let p=1;p<=d.numPages;p++)if(t&&p<d.numPages&&!d.mgw[p-1]&&!d.mgw[p])o.push([p,++p]);else o.push([p]);return o}
 // n: Seiten nebeneinander, z: Vergrösserung. Die Seiten passen bei z=1 immer ganz auf den Bildschirm
 async function paint(d,p,n,z){const pg=await d.getPage(p),a=pg.getViewport({scale:1}),[w,h]=box(),f=Math.min(w/n/a.width,h/a.height),q=Math.min((devicePixelRatio||1)*(z>1?1:1.5),Math.sqrt((z>1?14e6/n:8e6)/(a.width*a.height*f*f*z*z))),vp=pg.getViewport({scale:f*z*q}),c=document.createElement('canvas');
  c.width=Math.round(vp.width);c.height=Math.round(vp.height);c.mgw=a.width*f;c.mgh=a.height*f;fit(c,z);await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;return c}
 function draw(i,d,p,n){const key=`${i}:${p}:${n}`,v=V;let c=v.pages.get(key);if(c)return c;c=paint(d,p,n,1);
  v.pages.set(key,c);c.catch(()=>v.pages.delete(key));while(v.pages.size>6)v.pages.delete(v.pages.keys().next().value);return c}
 // Pfeile nur, wo es weitergeht; «−» nur, wenn vergrössert
 function ends(){const v=V;if(!v||!v.shown.length)return;v.el.querySelector('.mgvl').disabled=!v.f&&v.shown[0]===1;v.el.querySelector('.mgvr').disabled=v.f===v.files.length-1&&v.shown[v.shown.length-1]===v.n;
  v.el.querySelector('[data-v="-"]').disabled=v.z<=1.01;v.el.querySelector('[data-v="+"]').disabled=v.z>=3.99;v.el.classList.toggle('mgvzd',v.z>1.01)}
 async function show(){const v=V,go=++v.go,i=v.f,st=v.el.querySelector('.mgvp');
  try{const d=await doc(i);if(V!==v||go!==v.go)return;if(v.p<0||v.p>d.numPages)v.p=d.numPages;const ls=await layout(d),ps=ls.find(x=>x.includes(v.p))||ls[0],cs=await Promise.all(ps.map(p=>draw(i,d,p,ps.length)));if(V!==v||go!==v.go)return;
   v.shown=ps;v.p=ps[0];v.n=d.numPages;v.z=1;clearTimeout(v.zt);for(const c of cs)fit(c,1);const wr=document.createElement('div');wr.className='mgvw';wr.append(...cs);st.replaceChildren(wr);st.scrollTo(0,0);const t2=two();for(const b of v.el.querySelectorAll('.mgvg:not(.mgvzo) button'))b.setAttribute('aria-pressed',String((b.dataset.v==='2')===t2));v.el.querySelector('select').value=i;v.el.querySelector('.mgvn').textContent=`${ps.join('–')} / ${d.numPages}`;
   ends();
   // nächste Seite schon zeichnen, damit das Umblättern sofort geht
   const nx=ps[ps.length-1]+1;if(nx<=d.numPages){const a=ls.find(x=>x.includes(nx));if(V===v&&go===v.go)a.forEach(p=>draw(i,d,p,a.length))}else if(i+1<v.files.length){const e=await doc(i+1);if(V!==v||go!==v.go)return;const a=(await layout(e))[0];if(V===v&&go===v.go)a.forEach(p=>draw(i+1,e,p,a.length))}}
  catch(e){console.warn(e);if(V===v&&go===v.go&&!v.shown.length)st.innerHTML='<p>Diese PDF lässt sich nicht öffnen. Bitte die Noten vom Gerät löschen und neu speichern.</p>';else if(V===v&&go===v.go&&v.f!==v.sf){v.shown=[1];v.n=1;st.innerHTML='<p>Diese PDF lässt sich nicht öffnen.</p>'}}
  if(V===v&&go===v.go)v.sf=v.f}
 function turn(d){const v=V;if(!v||!v.shown.length)return;const a=v.shown[0],b=v.shown[v.shown.length-1];
  if(d>0){if(b<v.n)v.p=b+1;else if(v.f<v.files.length-1){v.f++;v.p=1}else return}
  else{if(a>1)v.p=a-1;else if(v.f){v.f--;v.p=-1}else return}
  show()}
 return{init,list,keep,sync,card,orphans,ok:ok&&!emb,saved:n=>sets.some(x=>x.k===n),any:()=>sets.length>0,has:u=>!!fileOf(u)||!!(cc&&cv&&(x=>x&&x.man&&x.files.some(f=>!f.nr)&&cv.s.some(s=>s.u===u))(setOf(cc,cv))),
  set net(v){net=v},get net(){return net},set redraw(f){redraw=f}}})();
// Eine PDF direkt aus OneDrive laden, mit dem Freigabelink «Jeder mit dem Link». So macht es auch die OneDrive-Webseite für Besucher
// ohne Anmeldung: Besucher-Token holen, Freigabe damit abfragen, Datei über die kurz gültige Download-Adresse laden.
// Microsoft dokumentiert diesen Weg nicht, er kann jederzeit wegfallen (Marcel hat ihn am 27.12.2026 trotzdem gewählt). Dann und bei
// SharePoint-Links meldet die Funktion einen Fehler, und die Seite zeigt den Weg über «Herunterladen» und «Datei wählen».
// offItem: Adresse, Art und Grösse der Datei (auch für Demoaufnahmen, js/mitglieder-ton.js); offGet: Datei laden; offLoad: beides.
const{offLoad,offItem,offGet}=(()=>{let tk=null,at=0;
 const req=async(u,o,ms)=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),ms),{buf,...p}=o;try{const r=await fetch(u,{cache:'no-store',referrerPolicy:'no-referrer',signal:a.signal,...p});if(!r.ok)throw Object.assign(new Error('OneDrive '+r.status),{status:r.status,wait:+r.headers.get('Retry-After')||0});return await(buf?r.arrayBuffer():r.json())}finally{clearTimeout(t)}};
 const token=()=>{if(!tk||Date.now()-at>18e5){at=Date.now();const p=tk=req('https://api-badgerp.svc.ms/v1.0/token',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"appId":"5cbed6ac-a083-4e14-b191-b4ba07653de2"}'},2e4).then(j=>j.token);p.catch(()=>{if(tk===p)tk=null})}return tk};
 const offItem=async u=>{if(!/^(1drv\.ms|onedrive\.live\.com)$/i.test(new URL(u).hostname))throw Object.assign(new Error('kein persönliches OneDrive'),{fest:1});
  const id='u!'+btoa(unescape(encodeURIComponent(u))).replace(/=+$/,'').replace(/\//g,'_').replace(/\+/g,'-');
  const item=async t=>req('https://my.microsoftpersonalcontent.com/_api/v2.0/shares/'+id+'/driveitem',{headers:{Authorization:'Badger '+t,Prefer:'autoredeem'}},3e4);
  const p=token();let j;try{j=await item(await p)}catch(e){if(e.status!==401)throw e;if(tk===p)tk=null;j=await item(await token())}
  const d=j['@content.downloadUrl']||j['@microsoft.graph.downloadUrl'];if(!d||!/^https:/.test(d))throw new Error('keine Download-Adresse');
  return{url:d,mime:(j.file&&j.file.mimeType)||'',size:j.size||0}};
 const offGet=d=>req(d,{buf:1},18e4);
 return{offItem,offGet,offLoad:async u=>offGet((await offItem(u)).url)}})();
