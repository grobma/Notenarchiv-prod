// Hilfsfunktionen: DOM, Texte, Toast, Fortschritt, IndexedDB, Dateiauswahl, Datum
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nice=s=>s.replace(/^\d+_/,'').replace(/_/g,' ');
const hue=s=>Math.abs([...s].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%360;
// Meldungen: Erfolg verschwindet nach 3 s, Fehler bleiben stehen bis zum Antippen. Bei offenem Dialog erscheint die Meldung über dem Dialog.
// Fehlermeldungen bleiben 15 Sekunden, der Balken darunter zeigt, wie lange noch; antippen schliesst sofort
const TERR=15000;
const toast=(t,err)=>{let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast'}const host=document.querySelector('dialog[open]')||document.body;if(e.parentElement!==host)host.appendChild(e);e.innerHTML=esc(t)+(err?`<span class="tx" aria-hidden="true">✕</span><i class="tb" style="animation-duration:${TERR}ms"></i>`:'');e.className='show'+(err?' err':'');e.onclick=()=>e.className='';clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='',err?TERR:3200)};
// Symbole: Löschen (Papierkorb), Entfernen, Griff zum Ziehen
const IC={sel:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 7l2 2 3-4M4 16l2 2 3-4M13 7h7M13 16h7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 filter:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
 grid:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></g></svg>',
 list:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
del:'<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 rm:'<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 12h8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
 edit:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
 grip:'<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><g fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g></svg>'};
// Einheitliche Rückfrage im Stil der App. ask(Titel, Text als HTML, [[Wert, Beschriftung, Klasse], …]) liefert den Wert oder null (Abbruch/Esc)
function ask(title,text,btns){return new Promise(ok=>{let d=$('#ask');if(!d){d=document.createElement('dialog');d.id='ask';document.body.appendChild(d)}let val=null;d.innerHTML=`<h2>${esc(title)}</h2><p class="mu">${text}</p><div class="row dlgb">${btns.map(([,l,k],i)=>`<button class="b ${k||''}" data-ask="${i}">${esc(l)}</button>`).join('')}</div>`;d.onclick=e=>{const b=e.target.closest('[data-ask]');if(b){val=btns[+b.dataset.ask][0];d.close()}};d.onclose=()=>ok(val);d.showModal()})}
const sure=(title,text,label)=>ask(title,text,[[false,'Abbrechen'],[true,label||'Löschen','dgf']]).then(v=>v===true);
let DBP;const db=()=>DBP||(DBP=new Promise((o,e)=>{const r=indexedDB.open(IDBN,1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>o(r.result);r.onerror=()=>{DBP=null;e(r.error)}}));
// Zwischenspeicher im Browser leeren (beim Abmelden)
const idbClear=async()=>{try{const d=await db();await new Promise(o=>{const t=d.transaction('h','readwrite');t.objectStore('h').clear();t.oncomplete=t.onerror=o})}catch{}};
const idb=async(k,v)=>{const d=await db();return new Promise(o=>{const s=d.transaction('h',v?'readwrite':'readonly').objectStore('h'),r=v?s.put(v,k):s.get(k);r.onsuccess=()=>o(r.result)})};
const pickFiles=(acc,mul)=>new Promise(o=>{const i=document.createElement('input');i.type='file';i.accept=acc;i.multiple=mul;i.onchange=()=>o([...i.files]);i.click()});
const prog=(t,f)=>{if(S.quiet)return;for(const[a,b]of[['pbt','pbi'],['bt','bi']]){const e=$('#'+a),i=$('#'+b);if(e)e.textContent=t;if(i&&f!=null)i.style.width=Math.round(f*100)+'%'}};
const busy=t=>{const e=$('#busy');if(e)e.className=t?'on':'';if(t){S.mut++;prog(t,.03)}};
// ro: liest nur, beim Schliessen der Seite geht nichts verloren
async function work(t,f,ro){busy(t);if(!ro)work.n=(work.n||0)+1;try{return await f()}finally{if(!ro)work.n--;busy()}}
const fmt=i=>i?i.split('-').reverse().join('.'):'',toISO=t=>{t=(t||'').trim();if(!t)return'';const r=t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);if(!r)return null;const d=new Date(+r[3],r[2]-1,+r[1]);return d.getDate()==r[1]&&d.getMonth()==r[2]-1?`${r[3]}-${r[2].padStart(2,'0')}-${r[1].padStart(2,'0')}`:null};
// Dauer: «4:30», «4.30», «4» (Minuten), «1:02:30» → Sekunden; leer → 0; ungültig → NaN
const parseDur=v=>{v=String(v||'').trim().replace(/\s*(min\.?|minuten|')\s*$/i,'');if(!v)return 0;const p=v.split(/[:.]/).map(Number);if(p.length>3||p.some(n=>!Number.isInteger(n)||n<0))return NaN;if(p.length===1)return p[0]*60;if(p.length===2)return p[1]<60?p[0]*60+p[1]:NaN;return p[1]<60&&p[2]<60?p[0]*3600+p[1]*60+p[2]:NaN};
const fmtDur=s=>s?`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`:'';
const fmtTotal=s=>{const mi=Math.round(s/60);return mi>=60?`${Math.floor(mi/60)} Std. ${mi%60} Min.`:`${mi} Min.`};
// Gemeinsame Namenserkennung für Datei- und Ordnernamen nach dem Muster «Titel_Komponist arr. Arrangeur_Stimme.pdf»
// Liefert {t: Titel, c: Komponist, a: Arrangeur, part: Stimme/Partitur oder ''}
const INSTR=/^(partitur|stimmen?|score|direktion|conductor|trompete|trumpet|cornet|kornett|fl(ü|u)gelhorn|horn|posaune|trombone|tuba|bass|euphonium|bariton|baritone|klarinette|clarinet|fl(ö|o)te|flute|oboe|fagott|sax\w*|schlagzeug|percussion|drums|pauken)\b/i;
const ARR=/^(.*?)\s*\b(?:arranged by|arrangiert von|arrangement|bearbeitet von|bearbeitung|arr\.|arr\b|bearb\.|bearb\b)\s*[:\-]?\s*(.+)$/i;
function parseName(n){const a=String(n).replace(/\.pdf$/i,'').split('_').map(s=>s.trim()).filter(Boolean);let part='';if(a.length>=3||(a.length===2&&INSTR.test(a[1])))part=a.pop();const r={t:a[0]||'',c:'',a:'',part},rest=a.slice(1).join(' ').trim();if(rest){const q=rest.match(ARR);if(q){r.c=q[1].trim();r.a=q[2].trim()}else r.c=rest}return r}

// Suche: Gross/klein, Akzente und Wortreihenfolge spielen keine Rolle («dvorak», «Kenney Arnhem»). hits(Suchtext) liefert eine Prüffunktion für Texte
const fold=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/ø/g,'o').replace(/ł/g,'l').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/[’‘´`]/g,"'");
// «maersche» findet auch «Märsche»: Umlaute zählen auch in der Schreibweise ae, oe, ue
const UML={ä:'ae',ö:'oe',ü:'ue'};
const hits=q=>{const w=fold(q).split(/\s+/).filter(Boolean);return t=>{let f=fold(t);if(/[äöü]/i.test(t))f+=' '+fold(String(t).toLowerCase().replace(/[äöü]/g,c=>UML[c]));return w.every(k=>f.includes(k))}};
// Anzahl mit Einzahl oder Mehrzahl: pl(1,'Stück','Stücke') → «1 Stück», pl(3,…) → «3 Stücke»
const pl=(n,a,b)=>n+' '+(n===1?a:b);
