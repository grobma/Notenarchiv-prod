// Mitgliederseite: Demoaufnahmen direkt auf der Seite abspielen. Die Datei kommt über denselben Besucher-Zugang wie die Noten zum
// Speichern (offItem in js/mitglieder-offline.js). Klappt das nicht, öffnet sich die Aufnahme von selbst in OneDrive wie vor 3.6.0;
// blockiert der Browser das neue Fenster, zeigt die Leiste dafür einen Knopf.
// Das <audio> hängt nicht in der Seite, damit es beim Neuzeichnen weiterspielt. Die Leiste steht in der Zeile der Aufnahme. Ist diese
// Zeile gerade nicht da (anderes Konzert, Liste), steht sie unten am Bildschirm; in der eingebetteten Seite (iframe) oben auf der Seite.
const TON=(()=>{
 const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const SV=(d,w)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
 const PL='<path d="M8 5v14l11-7z"/>',PA='<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>';
 const zt=s=>{s=Math.max(0,Math.floor(s||0));return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
 // kurze Stille: Safari erlaubt das Abspielen nur, wenn es direkt beim Antippen beginnt; die Adresse der Aufnahme kommt erst danach
 const STILL='data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQgAAAAAAAAAAAAAAA==';
 const au=new Audio();au.preload='auto';
 let T=null,bar=null,blob='',aus=0,zieht=false;const urls=new Map(),nie=new Set();   // T: aktuelle Aufnahme {u, n, du, st: laedt|da|fehler, msg}
 const frist=(p,ms)=>new Promise((y,n)=>{const t=setTimeout(()=>n(Object.assign(new Error('Zeit abgelaufen'),{zeit:1})),ms);p.then(v=>{clearTimeout(t);y(v)},e=>{clearTimeout(t);n(e)})});
 // Download-Adressen gelten nur kurz: nach 20 Minuten neu holen
 async function adr(u,neu){const o=urls.get(u);if(o&&!neu&&Date.now()-o.at<12e5)return o;const j=await frist(offItem(u),12e3);const r={...j,at:Date.now()};urls.set(u,r);return r}
 const weg=()=>{if(blob){URL.revokeObjectURL(blob);blob=''}};
 const spiel=async(src,pos)=>{au.src=src;if(pos)au.currentTime=pos;await frist(au.play(),2e4)};
 async function start(t,pos,neu){t.st='laedt';t.msg='';zeig();
  try{let o;try{o=await adr(t.u,neu)}catch(e){e.zugang=1;throw e}if(T!==t)return;
   try{await spiel(o.url,pos)}catch(e){if(T!==t)return;if(e.name!=='NotSupportedError'||o.size>6e7)throw e;
    // manche Browser spielen die Adresse nicht direkt: Datei ganz laden und von hier abspielen
    const b=await offGet(o.url);if(T!==t)return;weg();blob=URL.createObjectURL(new Blob([b],o.mime?{type:o.mime}:{}));await spiel(blob,pos)}
   if(T!==t)return;t.st='da';titel(t);zeig()}
  catch(e){if(T!==t)return;
   if(e.name==='NotAllowedError'){t.st='da';return zeig()}   // Browser will noch einen Tipp: Leiste steht bereit
   console.warn('Aufnahme',t.n,e);fehler(t,e)}}
 function fehler(t,e){au.pause();
  if(!navigator.onLine){t.st='fehler';t.msg='Keine Internetverbindung.';return zeig()}
  // nächstes Mal gleich in OneDrive: diese Aufnahme, bei gestörtem Zugang für fünf Minuten alle
  if(e&&e.zugang&&![403,404,410].includes(e.status))aus=Date.now()+3e5;else nie.add(t.u);
  let w=null;try{w=window.open(t.u,'_blank')}catch{}
  if(w){try{w.opener=null}catch{}return zu()}
  t.st='fehler';t.msg='Lässt sich hier nicht abspielen.';zeig()}
 function titel(t){try{if('mediaSession'in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:t.n,artist:'Demoaufnahme'})}catch{}}
 function zu(){T=null;au.pause();au.removeAttribute('src');weg();zeig()}
 const umsch=()=>{if(!T||T.st!=='da')return;if(au.paused)au.play().catch(e=>{if(e.name!=='AbortError'&&T&&T.st==='da')neu()});else au.pause()};
 // mitten im Stück unterbrochen (Adresse abgelaufen, Netz weg): einmal mit neuer Adresse an derselben Stelle weiter
 const neu=()=>{const t=T;if(!t||t.st!=='da')return;if(t.neu&&Date.now()-t.neu<6e4)return fehler(t,{});t.neu=Date.now();start(t,au.currentTime,true)};
 au.addEventListener('error',()=>{if(T&&T.st==='da')neu()});
 for(const e of['play','pause','ended','waiting','playing'])au.addEventListener(e,()=>{if(T&&T.st==='da')zeig()});
 for(const e of['timeupdate','durationchange'])au.addEventListener(e,zeit);
 const lang=()=>isFinite(au.duration)&&au.duration>0?au.duration:T&&T.du||0;
 function zeit(){if(!T||T.st!=='da'||!bar||zieht)return;const r=bar.querySelector('input'),d=lang();r.max=Math.max(1,Math.round(d));r.value=au.currentTime;stand(r.value)}
 function stand(p){const d=lang(),r=bar.querySelector('input');bar.querySelector('.mgtz').textContent=`${zt(p)} / ${d?zt(d):'–'}`;r.setAttribute('aria-valuetext',`${zt(p)} von ${zt(d)}`)}
 function bau(){bar=document.createElement('div');bar.className='mgton';bar.setAttribute('role','region');bar.setAttribute('aria-label','Demoaufnahme');
  bar.innerHTML=`<button type="button" class="mgtp"></button><div class="mgtm"><div class="mgtn"></div><div class="mgtr"><input type="range" min="0" max="1" step="1" value="0" aria-label="Stelle in der Aufnahme"><div class="mgtz"></div></div><div class="mgte" role="status"></div></div><a class="b sm" target="_blank" rel="noopener" title="Aufnahme in OneDrive öffnen, dort auch herunterladen">OneDrive ↗</a><button type="button" class="mini mgtx" title="Aufnahme schliessen" aria-label="Aufnahme schliessen">✕</button>`;
  bar.querySelector('.mgtp').onclick=umsch;bar.querySelector('.mgtx').onclick=zu;bar.querySelector('a').onclick=()=>au.pause();
  const r=bar.querySelector('input');r.oninput=()=>{zieht=true;stand(r.value)};r.onchange=()=>{zieht=false;if(T&&T.st==='da')au.currentTime=+r.value}}
 // Leiste und Abspielknöpfe an den Stand anpassen; auch nach jedem Neuzeichnen der Seite (mitglieder.js)
 function zeig(){const emb=document.body.classList.contains('mgemb'),an=T&&(T.st==='laedt'||(T.st==='da'&&!au.paused));let zeile=null;
  for(const b of document.querySelectorAll('.mgpb[data-au]')){const ich=!!T&&b.dataset.au===T.u,s=ich?an?'an':'halt':'';if(ich&&!zeile)zeile=b.closest('li');
   if((b.dataset.st||'')===s)continue;b.dataset.st=s;b.innerHTML=SV(s==='an'?PA:PL,15);b.setAttribute('aria-label',s==='an'?'Demoaufnahme anhalten':'Demoaufnahme anhören')}
  document.body.classList.toggle('mgtoff',!!T&&!emb&&!zeile);
  if(!T){if(bar)bar.remove();return}
  if(!bar)bau();const ziel=zeile||(emb?document.getElementById('mg'):document.body);
  if(bar.parentNode!==ziel){if(emb&&!zeile)ziel.prepend(bar);else ziel.append(bar)}
  bar.dataset.st=T.st;bar.querySelector('.mgtn').textContent=T.n;const p=bar.querySelector('.mgtp');p.innerHTML=SV(an?PA:PL,18);p.disabled=T.st!=='da';p.setAttribute('aria-label',an?'Anhalten':'Abspielen');p.title=an?'Anhalten':'Abspielen';
  const a=bar.querySelector('a');a.href=T.u;a.classList.toggle('p',T.st==='fehler');a.textContent=T.st==='fehler'?'In OneDrive abspielen ↗':'OneDrive ↗';
  bar.querySelector('.mgte').textContent=T.st==='laedt'?'Wird geladen …':T.msg||'';if(T.st==='da')zeit()}
 document.addEventListener('click',e=>{const b=e.target.closest('.mgpb[data-au]');if(!b||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const u=b.dataset.au;
  if(T&&T.u===u&&T.st!=='fehler'){e.preventDefault();return T.st==='laedt'?zu():umsch()}
  if(nie.has(u)||Date.now()<aus||!/^https:\/\/(1drv\.ms|onedrive\.live\.com)\//i.test(u)){if(T)zu();return}   // Link öffnet OneDrive wie bisher
  e.preventDefault();T={u,n:b.dataset.n||'Demoaufnahme',du:+b.dataset.du||0,st:'laedt',msg:''};zieht=false;
  au.src=STILL;au.play().catch(()=>{});start(T)});
 return{zeig}})();
