// Konfiguration: Version, Microsoft-App-Registrierung, Icon, Design
// Testumgebung: die Testversion (…/Notenarchiv-dev/) liegt auf derselben Webadresse wie die Produktion (…/Notenarchiv-prod/), beide teilen sich
// darum den Browser-Speicher. LOCK (verbundener Ordner) und IDBN (Zwischenspeicher) sind deshalb getrennt, ebenso die Linkliste der Mitgliederseite (MGFD).
const DEV=/\/notenarchiv-dev(\/|$)/i.test(location.pathname)||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const LOCP='na_loc',LOCK=DEV?'na_dev_loc':LOCP,IDBN=DEV?'notenarchiv-dev':'notenarchiv';
const MGFP='mitglieder.json',MGFD='mitglieder-dev.json';
// Balken oben in der Testumgebung mit Version, Ordner und Knopf für die neuste Version; echt = es ist trotzdem der Ordner der Produktion verbunden (rot)
const devBar=(t,echt)=>{if(!DEV)return;let e=document.getElementById('devbar');if(!e){document.documentElement.classList.add('dev');document.title='TEST · '+document.title;e=document.createElement('div');e.id='devbar';e.setAttribute('role','status');document.body.prepend(e)}
 e.className=echt?'echt':'';e.innerHTML='<b></b><em></em><span></span><button type="button" title="Neuste Version der Testumgebung laden" aria-label="Neuste Version laden">↻<i> Neuste Version laden</i></button>';
 const[b,v,s,k]=e.children;b.textContent=echt?'Achtung: Produktions-Ordner':'Testumgebung';v.textContent='Version '+VER;s.textContent=t||'';k.onclick=()=>devNeu(k)};
// Alle Dateien der App am Browser-Speicher vorbei neu holen (cache:'reload' ersetzt dabei die gespeicherten) und die Seite neu laden.
// Vorher ungespeicherte Änderungen nachfragen und laufendes Speichern abwarten.
const devNeu=async k=>{const busy=document.querySelector('#busy.on');if(busy)return toast('Bitte warten, bis der laufende Vorgang fertig ist.',1);
 if(typeof discard==='function'&&!await discard())return;
 if(typeof stLeave==='function'&&S.st==='edit'){stLeave();S.st=null}   // sonst fragt der Browser beim Neuladen ein zweites Mal
 k.disabled=true;k.lastChild.textContent=' Wird geladen …';
 try{if(typeof Q!=='undefined')await Q.p;
  const get=async u=>{const r=await fetch(u,{cache:'reload'});if(!r.ok)throw new Error(r.status);return r},own=location.origin+location.pathname.replace(/[^/]*$/,''),page=location.origin+location.pathname;
  const d=new DOMParser().parseFromString(await(await get(page)).text(),'text/html'),us=new Set();
  for(const x of d.querySelectorAll('script[src],link[rel=stylesheet]'))us.add(new URL(x.getAttribute('src')||x.getAttribute('href'),page).href);
  for(const x of performance.getEntriesByType('resource'))us.add(x.name);
  await Promise.all([...us].filter(u=>u.startsWith(own)).map(get));
  location.reload()}
 catch{k.disabled=false;k.lastChild.textContent=' Fehlgeschlagen, nochmals versuchen'}};
// Akzentfarben: [Schlüssel, Name, Farbe hell, Farbe dunkel]
const ACC=[['indigo','Indigo','#3322e8','#a59cff'],['blau','Blau','#2563eb','#7aa7ff'],['petrol','Petrol','#0f766e','#4fd1c5'],['smaragd','Smaragd','#059669','#4ade80'],['bernstein','Bernstein','#b45309','#fbbf24'],['orange','Orange','#ea580c','#fb923c'],['rot','Rot','#dc2626','#f87171'],['himbeere','Himbeere','#db2777','#f472b6'],['violett','Violett','#7c3aed','#c4b5fd'],['graphit','Graphit','#334155','#cbd5e1']];
// Logo: schlichtes «N» auf einer Fläche in der Akzentfarbe (Favicon, Navigation, Anmeldung, Mitgliederseite)
const iconSvg=c=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="${c}"/><path d="M19 46V18h7.5L38.5 35.5V18h6.5v28h-7.5L25.5 28.5V46Z" fill="#fff"/>${DEV?'<rect y="44" width="64" height="20" fill="#f59e0b"/><text x="32" y="60" font-family="sans-serif" font-size="17" font-weight="700" text-anchor="middle" fill="#1a1530">TEST</text>':''}</svg>`);
let ICON=iconSvg(ACC[0][2]);
// Design (na_theme: auto/light/dark) und Akzentfarbe anwenden: k = Schlüssel aus ACC, sonst na_acc dieses Browsers, sonst die Standardfarbe des Archivs.
// --hero ist immer die helle Variante (Flächen mit weisser Schrift, z. B. der Kopf der Mitgliederseite).
// Standardfarbe des Archivs (cfg.acc in _notenarchiv.json), gilt, wenn dieser Browser keine eigene Farbe gewählt hat
const archAcc=()=>typeof S!=='undefined'&&S.M&&S.M.cfg&&S.M.cfg.acc||'';
const applyTheme=k=>{const t=localStorage.getItem('na_theme')||'auto',r=document.documentElement;if(t==='auto')delete r.dataset.theme;else r.dataset.theme=t;
 const a=ACC.find(x=>x[0]===(k||localStorage.getItem('na_acc')||archAcc()))||ACC[0],[,,L,D]=a,dk=`--ac:${D};--soft:color-mix(in srgb,${D} 16%,#131c2e)`;let st=document.getElementById('accst');if(!st){st=document.createElement('style');st.id='accst';document.head.appendChild(st)}
 st.textContent=`:root{--hero:${L}}`+(a===ACC[0]?'':`:root{--ac:${L};--soft:color-mix(in srgb,${L} 11%,#fff)}@media(prefers-color-scheme:dark){:root:not([data-theme=light]){${dk}}}:root[data-theme=dark]{${dk}}`);
 ICON=iconSvg(L);const fl=document.querySelector('link[rel=icon]');if(fl)fl.href=ICON;const tc=document.querySelector('meta[name=theme-color]');if(tc)tc.content=DEV?'#f59e0b':L;
 // Symbol für den Home-Bildschirm (PNG)
 const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=180;const x=c.getContext('2d');x.fillStyle=L;x.fillRect(0,0,180,180);x.drawImage(i,0,0,180,180);let l=document.querySelector('link[rel=apple-touch-icon]');if(!l){l=document.createElement('link');l.rel='apple-touch-icon';document.head.appendChild(l)}l.href=c.toDataURL('image/png')};i.src=ICON;
 return a[0]};applyTheme();
const VER='2.38.0',VERD='22.12.2026';
// Repository mit der Linkliste für die Mitgliederseite (mitglieder.json); änderbar in den Einstellungen (cfg.mg.repo)
const MG_REPO='grobma/Notenarchiv-mitglieder';
const CFG={clientId:'6ea3f370-5ea4-400b-94ca-7a42aa3bcbbb',authority:'https://login.microsoftonline.com/common'};
devBar();
