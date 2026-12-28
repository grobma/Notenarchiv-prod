// Mitgliederseite: links die Konzerte (anstehend und vergangen), rechts das gewählte Konzert mit Programm, Demoaufnahmen und
// Noten (Stimme wählen, ganze Mappe oder einzelne Stücke als PDF in OneDrive öffnen und dort drucken). Ohne Anmeldung.
// Auf dem Handy zuerst die Liste, dann das Konzert. Liest die Linkliste mitglieder.json, die die Verwalter-App beim Erstellen
// der Mappen ins GitHub-Repository schreibt (Standard MG_REPO aus config.js, sonst ?r=besitzer/name).
// In der Testumgebung (DEV) stattdessen mitglieder-dev.json.
// Aufbau: {v, t, ml, k:[{n, d, m: 1 = Mappe ohne Datum (z. B. Marschbuch), p:[{nr, t, k, a, du}], au:[{n, u, du, nr}], st:[{k, n, g, u, s:[{nr, t, u}]}], og:[{nr, t, f:[{n, u}]}]}]}
// h bei Stimme, Stück und Original: Fassung der Datei (ändert sich mit dem Inhalt, der Link bleibt gleich), für die auf dem Gerät gespeicherten Noten.
// Speichern auf dem Gerät und Ansicht ohne Internet: OFF (js/mitglieder-offline.js).
// Demoaufnahmen direkt abspielen: TON (js/mitglieder-ton.js).
// og: Stücke ohne Einzelstimmen (ganze Original-PDFs). Die Auswahl steht in der Adresse (#k=Konzert&s=Stimme) für Lesezeichen.
(()=>{const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const rq=new URLSearchParams(location.search).get('r')||'',own=MG_REPO.split('/')[0].toLowerCase(),
  // nur Listen aus dem Konto des Vereins, sonst könnte ein fremder Link unter dieser Adresse beliebige Inhalte zeigen
  repo=/^[\w.-]+\/[\w.-]+$/.test(rq)&&rq.split('/')[0].toLowerCase()===own?rq:MG_REPO,root=document.getElementById('mg');let D=null,err='';
 const day=d=>d?new Date(d+'T12:00').toLocaleDateString('de-CH',{weekday:'short',day:'numeric',month:'long',year:'numeric'}):'';
 const today=new Date().toLocaleDateString('sv-SE'),past=c=>!!(c.d&&c.d<today),wide=()=>matchMedia('(min-width:820px)').matches;
 const dur=s=>s?`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`:'';
 // gewählte Stimme: aus der Adresse, sonst die zuletzt auf diesem Gerät gewählte («-» = keine)
 const MA='na_mg_farbe',MS='na_mg_stimme',ls=k=>{try{return localStorage.getItem(k)||''}catch{return''}},lset=v=>{try{v?localStorage.setItem(MS,v):localStorage.removeItem(MS)}catch{}};
 const st=()=>{const h=new URLSearchParams(location.hash.slice(1)),s=h.get('s');if(s!=null)lset(s==='-'?'':s);return{k:h.get('k')||'',s:s==null?ls(MS):s==='-'?'':s}};
 const hr=(k,s)=>'#'+new URLSearchParams(s?{k,s}:{k});
 const SV=(d,w=18)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
 const IC={doc:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',play:'<path d="M8 5v14l11-7z" fill="currentColor"/>',
  list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',note:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  head:'<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><path d="M21 15a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2zM3 15a2 2 0 0 0 2 2h1v-5H5a2 2 0 0 0-2 2z"/>',print:'<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/>',
  ext:'<path d="M7 17 17 7M8 7h9v9"/>',map:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',cal:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'};
 const pdf=(u,t,sub,cls='')=>`<a class="mgl ${cls}${OFF.net||OFF.has(u)?'':' mgna'}" data-fu="${E(u)}" href="${E(u)}" target="_blank" rel="noopener"><span class="mgli">${SV(IC.doc)}</span><span>${t}${sub?`<small>${sub}</small>`:''}</span><b>Öffnen ${SV(IC.ext,14)}</b></a>`;
 const ogl=o=>o.f.map(f=>pdf(f.u,`<i>${o.nr}</i> ${E(o.t)}`,`Ganze PDF «${E(f.n.replace(/\.pdf$/i,''))}», alle Stimmen`)).join('');
 const tip=`<p class="mgtip">${SV(IC.print,16)}<span>Die PDF öffnet sich in OneDrive, ohne Anmeldung. Dort auf «Drucken» oder «Herunterladen» tippen.</span></p>`;
 const dd=d=>d?new Date(d+'T12:00'):null,days=d=>d?Math.round((dd(d)-dd(today))/864e5):null;
 const until=d=>{const n=days(d);return n==null?'':n<0?'vorbei':n===0?'heute':n===1?'morgen':`in ${n} Tagen`};
 const tile=(d,m)=>{const x=dd(d);return`<span class="mgdt">${x?`<b>${x.getDate()}</b><small>${x.toLocaleDateString('de-CH',{month:'short'}).replace('.','')}</small>`:SV(m?IC.map:IC.cal)}</span>`};
 const min=s=>{const m=Math.round(s/60);return m>=60?`${Math.floor(m/60)} Std. ${m%60} Min.`:`${m} Min.`};
 // linke Spalte
 function side(ks,c){const mb=ks.filter(x=>x.m),up=ks.filter(x=>!x.m&&!past(x)).sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999')),pa=ks.filter(past).sort((a,b)=>b.d.localeCompare(a.d)),
  li=x=>`<a class="mgc${past(x)?' mgold':''}${c===x?' on':''}" href="${hr(x.n)}">${tile(x.d,x.m)}<span><b>${E(x.n)}</b><small>${x.d?E(new Date(x.d+'T12:00').toLocaleDateString('de-CH',{weekday:'long'}))+' · '+until(x.d):x.m?`${(x.p||[]).length} ${(x.p||[]).length===1?'Stück':'Stücke'}`:'Ohne Datum'}${OFF.saved(x.n)?' · gespeichert':''}</small></span></a>`;
  return`<aside class="mgside"><header class="mgh"><img src="${E(ICON)}" width="40" height="40" alt=""><div><h1>Noten</h1><small>für Mitglieder</small></div></header>
  ${up.length?`<h2>Anstehend</h2><div class="mgg">${up.map(li).join('')}</div>`:''}${pa.length?`<h2>Vergangen</h2><div class="mgg">${pa.map(li).join('')}</div>`:''}${mb.length?`<h2>Mappen</h2><div class="mgg">${mb.map(li).join('')}</div>`:''}
  ${ks.length?'':'<p class="mu">Zurzeit sind keine Noten freigegeben.</p>'}${OFF.orphans(D)}
  <footer class="mgf mu"><label class="mgacc">${SV('<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7H16a6 6 0 0 0 6-6c0-4.4-4.5-8.4-10-8.4z"/>',14)}<select id="mgaccsel" aria-label="Farbe der Seite auf diesem Gerät"><option value="">Vereinsfarbe${D.ac?' ('+E((ACC.find(x=>x[0]===D.ac)||ACC[0])[1])+')':''}</option>${ACC.map(([k,n])=>`<option value="${k}" ${ls(MA)===k?'selected':''}>${n}</option>`).join('')}</select></label>${D.ml?`<a href="${E(D.ml)}" target="_blank" rel="noopener">Alle Ordner in OneDrive ↗</a><br>`:''}Stand ${E(new Date(D.t).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'}))}</footer></aside>`}
 // rechte Spalte: ein Konzert
 function main(c,s){const p=c.p||[],au=c.au||[],og=c.og||[],v=(c.st||[]).find(x=>x.k===s),tot=p.reduce((a,x)=>a+(x.du||0),0),n=days(c.d);
  const hero=`<header class="mghero${past(c)?' mgpast':''}"><small>${c.m?'Mappe':past(c)?'Vergangenes Konzert':n!=null&&n>=0?'Anstehendes Konzert':'Konzert'}</small><h1>${E(c.n)}</h1>
   ${c.m?'':`<p>${SV(IC.cal,16)} ${E(day(c.d))||'Ohne Datum'}</p>`}<div class="mgstats">${n!=null&&n>=0?`<span class="mgcd">${until(c.d)}</span>`:''}${p.length?`<span>${p.length} ${p.length===1?'Stück':'Stücke'}</span>`:''}${tot?`<span>${p.some(x=>!x.du)?'mind. ':'≈ '}${min(tot)}</span>`:''}${au.length?`<span>${au.length} ${au.length===1?'Aufnahme':'Aufnahmen'}</span>`:''}</div></header>`;
  // Programm mit der Demoaufnahme jedes Stücks in derselben Zeile (Zuordnung aus der App: nr, sonst über den Namen)
  const nm=t=>String(t||'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'');
  const auOf=new Map(),used=new Set();
  for(const a of au)if(a.nr&&p.some(x=>x.nr===a.nr)&&!auOf.has(a.nr)){auOf.set(a.nr,a);used.add(a)}
  for(const x of p){if(auOf.has(x.nr))continue;const t=nm(x.t);if(t.length<3)continue;const f=au.filter(a=>!used.has(a)&&!a.nr&&nm(a.n.replace(/^\d+\s*[-_.]?\s*/,'')).includes(t));if(f.length===1){auOf.set(x.nr,f[0]);used.add(f[0])}}
  const rest=au.filter(a=>!used.has(a));
  const play=(a,x)=>`<a class="mgpb" data-au="${E(a.u)}" data-n="${E(x?x.t:a.n.replace(/\.[a-z0-9]{2,4}$/i,''))}" data-du="${a.du||''}" href="${E(a.u)}" target="_blank" rel="noopener" title="Demoaufnahme «${E(a.n)}» anhören${a.du?' ('+dur(a.du)+')':''}" aria-label="Demoaufnahme anhören">${SV(IC.play,15)}</a>`;
  const prog=p.length||au.length?`<section class="pan mgsec"><h3>${SV(IC.list)} ${c.m?'Stücke':'Programm'}${au.length?' und Demoaufnahmen':''}</h3>${p.length?`<ol class="mgprog">${p.map(x=>{const a=auOf.get(x.nr);return`<li><i>${x.nr}</i><span><b>${E(x.t)}</b><small>${E([x.k,x.a&&'arr. '+x.a].filter(Boolean).join(' · '))}</small></span><em>${x.du?dur(x.du):''}</em>${au.length?a?play(a,x):'<span class="mgpb mgpx" title="Keine Demoaufnahme"></span>':''}</li>`}).join('')}</ol>${tot?`<p class="mu mgtot">Gesamt ${dur(tot)}${p.some(x=>!x.du)?' (ohne Stücke ohne Dauer)':''}</p>`:''}`:''}
   ${rest.length?`<h4 class="mgsub">${p.length?'Weitere Aufnahmen':'Aufnahmen'}</h4><ol class="mgprog">${rest.map(a=>`<li><i>${SV(IC.head,14)}</i><span><b>${E(a.n)}</b></span><em>${a.du?dur(a.du):''}</em>${play(a)}</li>`).join('')}</ol>`:''}
   ${au.length?`<p class="mu mgsm">${SV(IC.play,12)} spielt die Demoaufnahme ab.</p>`:''}</section>`:'';
  // Noten der gewählten Stimme: ganze PDF mit ehrlicher Stückzahl, darunter, was nicht dabei ist und warum
  const nrs=new Set(v?v.s.map(x=>x.nr):[]),mis=v?(p.length?p:og).filter(x=>!nrs.has(x.nr)):[],ntot=nrs.size+mis.length,one=v&&v.s.length===1,big=OFF.saved(c.n)?'':'mgp';
  const whole=()=>one?pdf(v.s[0].u,E(v.s[0].t),mis.length?`Deine Stimme als PDF, 1 von ${ntot} Stücken`:'Deine Stimme als PDF',big)
   :pdf(v.u,c.m?'Ganze Mappe':'Ganzes Konzert',mis.length?`${nrs.size} von ${ntot} Stücken, eine PDF`:`Alle ${ntot} Stücke in ${c.m?'der Reihenfolge der Mappe':'Programmreihenfolge'}, eine PDF`,big);
  const misl=()=>mis.length?`<p class="mu mgsm mgmis"><b>Nicht dabei:</b> ${mis.map(x=>`${x.nr}. ${E(x.t)} (${og.some(o=>o.nr===x.nr)?'nur als ganze PDF mit allen Stimmen':'keine Noten für '+E(v.n)})`).join(', ')}</p>`:'';
  let notes;
  if(!(c.st||[]).length)notes=`<p class="mu">Für ${c.m?'diese Mappe':'dieses Konzert'} gibt es noch keine Einzelstimmen. Hier sind die ganzen PDFs mit allen Stimmen.</p>${og.map(ogl).join('')}${tip}`;
  else{const gs=[];for(const x of c.st){let g=gs.find(q=>q.g===x.g);if(!g)gs.push(g={g:x.g,v:[]});g.v.push(x)}
   notes=`<p class="mgstep"><i>1</i>Deine Stimme wählen</p><div class="mgregs">${gs.map(g=>`<div class="mgreg">${g.g?`<h4>${E(g.g)}</h4>`:''}<div class="mgv">${g.v.map(x=>`<a class="mgch${x===v?' on':''}" href="${x===v?hr(c.n,'-'):hr(c.n,x.k)}">${E(x.n)}</a>`).join('')}</div></div>`).join('')}</div>
   ${v?`<div id="mgsel" class="mgselv"><p class="mgstep"><i>2</i>Noten für ${E(v.n)} öffnen und drucken</p>${OFF.card(c,v)}${whole()}${misl()}
    ${one&&!og.length?'':`<h4 class="mgsub">${one?'Weitere Stücke':'Einzelne Stücke'}</h4>${[...(one?[]:v.s).map(x=>[x.nr,pdf(x.u,`<i>${x.nr}</i> ${E(x.t)}`,'')]),...og.map(o=>[o.nr,ogl(o)])].sort((a,b)=>a[0]-b[0]).map(a=>a[1]).join('')}`}
    ${tip}</div>`:'<p class="mu mgsm">Tippe auf deine Stimme. Die App merkt sich deine Wahl auf diesem Gerät.</p>'}`}
  return`<section class="mgmain"><a class="mgbk" href="#">← Zur Liste</a>${hero}${prog}<section class="pan mgsec mgnot" id="mgnoten"><h3>${SV(IC.note)} Noten</h3>${notes}</section></section>`}
 function view(){if(err)return`<div class="mgone"><header class="mgh"><img src="${E(ICON)}" width="36" height="36" alt=""><h1>Noten</h1></header><div class="pan"><p>${E(err)}</p><button class="b" onclick="location.reload()">Nochmals versuchen</button></div></div>`;
  if(!D)return'<p class="mu mgone">Wird geladen …</p>';
  const ks=D.k,s=st();let c=ks.find(x=>x.n===s.k)||null;
  // auf dem breiten Bildschirm (oder mit nur einem Konzert) gleich das nächste Konzert zeigen
  if(!c&&(wide()||ks.length===1))c=ks.filter(x=>!x.m&&!past(x)).sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999'))[0]||ks.find(x=>x.m)||ks.filter(past).sort((a,b)=>b.d.localeCompare(a.d))[0]||null;
  return`${OFF.net?'':`<p class="mgnet" role="status">Ohne Internet. Du siehst den Stand vom ${E(new Date(D.t).toLocaleDateString('de-CH'))} und die Noten, die auf diesem Gerät gespeichert sind.</p>`}<div class="mgw${c&&(s.k||ks.length===1)?' mgsel':''}">${side(ks,c)}${c?main(c,s.s):'<section class="mgmain mgempty"></section>'}</div>`}
 // nur Links auf OneDrive oder SharePoint, alles andere führt nirgends hin
 const okU=u=>{try{const x=new URL(u);return x.protocol==='https:'&&/(^|\.)(1drv\.ms|onedrive\.live\.com|sharepoint\.com|microsoftpersonalcontent\.com)$/i.test(x.hostname)}catch{return false}};
 const safe=j=>JSON.parse(JSON.stringify(j),(k,v)=>k==='u'?okU(v)?v:'#':k==='ml'?okU(v)?v:'':v);
 let lastK=null;
 // Eingebettet (iframe auf der Vereins-Homepage, ?embed=1): Höhe und Sprungziele an die Homepage melden, damit dort
 // kein zweiter Scrollbalken entsteht (Skript im Einbettungscode aus den Einstellungen)
 const EMB=(()=>{try{return /[?&]embed=1/.test(location.search)||window.top!==window.self}catch{return true}})();
 const tell=m=>{if(EMB&&window.parent!==window)try{window.parent.postMessage(m,'*')}catch{}};
 if(EMB){document.body.classList.add('mgemb');const h=()=>tell({notenHoehe:Math.ceil(root.getBoundingClientRect().bottom+window.scrollY)+8});
  if(window.ResizeObserver)new ResizeObserver(h).observe(root);addEventListener('load',h)}
 const draw=still=>{const s=st();root.innerHTML=view();TON.zeig();const el=still!==1&&s.s&&/[#&]s=[^-&]/.test(location.hash)&&document.getElementById('mgsel');
  if(el&&s.k===lastK){el.scrollIntoView({block:'start',behavior:'smooth'});tell({notenScroll:Math.max(0,el.getBoundingClientRect().top+window.scrollY-12)})}
  else if(s.k!==lastK&&lastK!==null){window.scrollTo(0,0);tell({notenScroll:0})}lastK=s.k};
 addEventListener('hashchange',draw);OFF.redraw=()=>draw(1);
 // Farbe nur für dieses Gerät wählen (leer = Farbe des Vereins aus der Verwalter-App)
 root.addEventListener('change',e=>{if(e.target.id!=='mgaccsel')return;const k=e.target.value;try{k?localStorage.setItem(MA,k):localStorage.removeItem(MA)}catch{}applyTheme(k||(D&&D.ac)||ACC[0][0]);draw()});
 // zuerst über die GitHub-Schnittstelle (sofort aktuell nach dem Veröffentlichen), sonst über raw.githubusercontent.com (bis 5 Minuten verzögert)
 const mf=DEV?MGFD:MGFP;
 // schwaches WLAN: nach 15 Sekunden aufgeben, statt ewig zu warten
 const get=(u,h)=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),15000);return fetch(u,{cache:'no-store',signal:a.signal,...(h?{headers:h}:{})}).finally(()=>clearTimeout(t))};
 const put=j=>{D=safe(j);applyTheme(ls(MA)||D.ac||ACC[0][0])};
 async function start(){await OFF.init(repo);
  // sind Noten auf dem Gerät gespeichert, gleich mit der letzten bekannten Liste anzeigen, die neue folgt
  const alt=await OFF.list();if(alt){if(!navigator.onLine)OFF.net=false;put(alt);draw()}
  await fresh(alt)}
 async function fresh(alt){let j;try{const r=await get(`https://api.github.com/repos/${repo}/contents/${mf}?t=${Date.now()}`,{Accept:'application/vnd.github.raw'}).then(r=>r.ok?r:Promise.reject(r))
   .catch(()=>get(`https://raw.githubusercontent.com/${repo}/HEAD/${mf}?t=${Date.now()}`));if(!r.ok)throw new Error(r.status===404?'Es sind noch keine Noten freigegeben.':'Die Liste konnte nicht geladen werden (Fehler '+r.status+').');j=await r.json();put(j)}
  catch(e){if(D||alt){OFF.net=false;return draw(1)}err=e.message&&/freigegeben|Fehler/.test(e.message)?e.message:'Die Liste konnte nicht geladen werden. Bitte Internetverbindung prüfen.';return draw()}
  OFF.net=true;err='';OFF.keep(j);draw(alt?1:0);OFF.sync(D)}
 // Verbindung weg oder wieder da
 addEventListener('offline',()=>{if(D&&OFF.any()){OFF.net=false;draw(1)}});addEventListener('online',()=>{if(D&&!OFF.net)fresh(1)});
 draw();start()})();
