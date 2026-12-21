// Modul Hilfe: ?-Zeichen bei Überschriften (antippen = kurze Erklärung), Maus-Hinweise an Knöpfen und der
// Hilfe-Assistent (runder Knopf unten rechts). Texte in hilfe-texte.js (HELP). Läuft ganz im Browser, ohne Server und ohne KI:
// Der Assistent sucht in den Hilfetexten nach Stichwörtern, tolerant gegenüber Tippfehlern und Wortendungen.
// Browser-Einstellung na_hilfe: '0' = ?-Zeichen ausblenden (der Assistent bleibt).
const HL={open:false,msgs:[],key:null,ix:null,pop:null,popA:null,raf:0};
const hOn=()=>localStorage.getItem('na_hilfe')!=='0';
const hById=id=>HELP.find(e=>e.id===id);
// Ansicht aus Sicht der Hilfe: Stückseite und Stimmen-Zuteilung sind eigene Ansichten
const hView=()=>S.view==='stimmen'&&S.st==='edit'?'stimmen':S.view==='pieces'&&S.sel?'stueck':S.view;
const hIn=(e,v)=>e.v==='*'||(e.v||[]).includes(v);
const hNarrow=()=>matchMedia('(max-width:600px)').matches;
const hKey=()=>[hView(),S.sel||'',S.cid||''].join('|');

/* ---------- Suche in den Hilfetexten ---------- */
const HSTOP=new Set('wie was wo wer wann warum wieso weshalb welche welcher welches ich du er sie es wir ihr man mein meine meinen meinem mir mich dir dich kann kannst konnen muss musst mussen soll sollte will mochte mache machen macht mach tun tue geht gehen gibt hat habe haben bin ist sind war wird werden wurde der die das den dem des ein eine einen einem einer und oder aber im in ins an am auf aus fur zu zum zur bei von vom nach uber unter vor hier da dann denn noch schon auch nur so mal bitte eigentlich genau ja nein hallo nicht kein keinen dass wenn ob'.split(' '));
const hNorm=s=>String(s||'').toLowerCase().replace(/<[^>]+>/g,' ').replace(/&[a-z]+;/g,' ').replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ');
// einfache Stammform: «Stimmen», «Stimme» → «stimm»
const hStem=w=>{for(const s of['ungen','ung','en','er','es','e','n','s'])if(w.length-s.length>=4&&w.endsWith(s))return w.slice(0,-s.length);return w};
const hTok=s=>hNorm(s).split(' ').filter(w=>w.length>1&&!HSTOP.has(w)).map(hStem);
// Index: pro Eintrag Wort → Gewicht (Stichwörter zählen am meisten), die Häufigkeit jedes Worts über alle Einträge
// und ph (Titel und Stichwörter als Wortfolge): steht die ganze Frage so darin, zählt der Eintrag mehr
function hIndex(){if(HL.ix&&HL.ix.n===HELP.length)return HL.ix;
 const docs=HELP.map(e=>{const w=new Map(),add=(s,g)=>{for(const t of hTok(s))w.set(t,Math.max(w.get(t)||0,g))};add(e.txt,1);add(e.tip,1.5);add(e.t,3.5);add(e.k,3);return{e,w,ph:` ${hTok(e.t).join(' ')} | ${hTok(e.k).join(' ')} `}}),df=new Map();
 for(const d of docs)for(const t of d.w.keys())df.set(t,(df.get(t)||0)+1);return HL.ix={n:HELP.length,docs,df}}
// Tippfehler: Abstand höchstens 1 (ab 5 Buchstaben) bzw. 2 (ab 8 Buchstaben)
function hLev(a,b,mx){if(Math.abs(a.length-b.length)>mx)return mx+1;let p=[...Array(b.length+1).keys()];
 for(let i=1;i<=a.length;i++){const c=[i];let lo=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));lo=Math.min(lo,c[j])}if(lo>mx)return mx+1;p=c}return p[b.length]}
// Ähnlichkeit zweier Wörter: gleich, Anfang, Teil eines zusammengesetzten Worts, Tippfehler
function hSim(q,t){if(q===t)return 1;const[s,l]=q.length<t.length?[q,t]:[t,q];if(s.length>=3&&l.startsWith(s))return .8;if(s.length>=5&&l.includes(s))return .6;
 const mx=q.length>=8?2:q.length>=5?1:0;return mx&&hLev(q,t,mx)<=mx?.7:0}
function hSearch(q){const ix=hIndex(),qs=[...new Set(hTok(q))],N=ix.docs.length,v=hView();if(!qs.length)return[];
 return ix.docs.map(d=>{let s=0,hit=0;for(const w of qs){let b=0;for(const[t,g]of d.w){const k=hSim(w,t);if(k)b=Math.max(b,k*g*Math.log(1+N/ix.df.get(t)))}if(b)hit++;s+=b}
  if(hit)s*=.5+.5*hit/qs.length;if(qs.length>1&&d.ph.includes(` ${qs.join(' ')} `))s*=1.6;if(hIn(d.e,v))s*=1.1;return{e:d.e,s}}).filter(r=>r.s>=2).sort((a,b)=>b.s-a.s)}

/* ---------- Bausteine ---------- */
// sichtbares Bedienelement auf der aktuellen Seite (nicht in der Hilfe selbst)
const hEl=sel=>{try{return[...document.querySelectorAll(sel)].find(el=>!el.closest('#hlp,#hpop')&&el.getClientRects().length)}catch{return null}};
// Aktionen nur anbieten, wo sie gerade Sinn ergeben
const hCan=(a,v)=>!!A[a]&&!(a==='nav'&&S.view===v&&!S.sel)&&(a!=='stEdit'||hView()==='stueck'&&typeof stOf==='function'&&!!stOf(byId(S.sel)));
const hChip=e=>e?`<button class="chip" data-a="hAsk" data-v="${esc(e.id)}">${esc(e.t)}</button>`:'';
function hAnswer(e,also){const go=(e.go||[]).filter(([,a,v])=>hCan(a,v)),sh=e.sel&&hEl(e.sel);
 return`<b class="ht">${esc(e.t)}</b>${e.txt}${go.length||sh?`<div class="row hact">${go.map(([l,a,v],i)=>`<button class="b sm${i?'':' p'}" data-a="hGo" data-v="${esc(a+'|'+(v||''))}">${esc(l)}</button>`).join('')}${sh?`<button class="b sm" data-a="hShow" data-v="${esc(e.id)}">Zeig es mir</button>`:''}</div>`:''}${also&&also.length?`<div class="hmore"><small class="mu">Oder meintest du:</small><div class="hchips">${also.map(hChip).join('')}</div></div>`:''}`}
// Was auf der aktuellen Seite naheliegt: Hinweise aus dem Zustand des Archivs und häufige Fragen
const HCTX={home:['home','home.pflegen','stueck.neu','app.suche','app.aufbau'],pieces:['stueck.liste','stueck.filter','app.suche','stueck.neu'],stueck:['stueck.seite','stimmen.was','stueck.angaben','stueck.pdfs','stueck.konzert','druck','stueck.loeschen'],stimmen:['stimmen.zuteilen','stimmen.ohne','stimmen.fortsetzung','stimmen.drehen','stimmen.vorlage'],orph:['orph','orph.stimmen'],concerts:['konzert.neu','konzert.stueck','konzert.reihenfolge','konzert.mitglieder','konzert.mappen','konzert.audio','druck'],druck:['druck','druck.stimmen','druck.darstellung'],statistik:['statistik','statistik.nachtragen'],settings:['set.besetzung','konzert.mitglieder','set.github','set.vorlagen','stimmen.lernen','set.darstellung','set.ordner','app.hilfe']};
const HVL={home:'Übersicht',pieces:'Stückliste',stueck:'Stückseite',stimmen:'Stimmen zuteilen',orph:'Einsortieren',concerts:'Konzerte',druck:'Druck',statistik:'Statistik',settings:'Einstellungen'};
function hCtx(){const v=hView(),hints=[],add=(t,id)=>hints.push([t,id]),seiten=n=>n===1?'1 Seite hat':n+' Seiten haben';
 try{if((v==='home'||v==='pieces')&&S.orph.length)add(`${pl(S.orph.length,'PDF wartet','PDFs warten')} aufs Einsortieren. Wie geht das?`,'orph');
  if(v==='stueck'){const x=byId(S.sel),st=x&&typeof stOf==='function'?stOf(x):null;
   if(st&&st.x)add(`${seiten(st.x)} keine Stimme. Wie ordne ich sie zu?`,'stimmen.ohne');else if(x&&!st&&x.pdfs.length&&typeof stOf==='function')add('Die Stimmen sind noch nicht erkannt. Was bringt das?','stimmen.was');
   if(x&&typeof miss==='function'&&miss(m(x)))add('Es fehlen noch Angaben. Wie ergänze ich sie?','stueck.angaben')}
  if(v==='stimmen'&&NT&&typeof pNone==='function'){const n=NT.pages.filter(pNone).length;if(n)add(`${seiten(n)} keine Stimme. Was tun?`,'stimmen.ohne')}
  if(v==='concerts'){const c=cur();if(c&&c.diff&&Object.keys(c.diff).length)add('Stücke wurden im Archiv geändert. Was heisst das?','konzert.aktualisieren')}}catch{}
 return{l:HVL[v]||'dieser Seite',hints,ids:(HCTX[v]||['app.aufbau','app.suche']).filter(id=>hById(id)&&!hints.some(h=>h[1]===id))}}
const hCtxMsg=()=>{const c=hCtx();return`<p class="mu">Du bist bei <b>${esc(c.l)}</b>.${c.hints.length?'':' Häufige Fragen hier:'}</p>${c.hints.map(([t,id])=>`<button class="hhint" data-a="hAsk" data-v="${esc(id)}">${esc(t)}</button>`).join('')}<div class="hchips">${c.ids.map(id=>hChip(hById(id))).join('')}</div>`};

/* ---------- Assistent ---------- */
function hBot(h){HL.msgs.push({h});if(HL.msgs.length>40)HL.msgs.splice(0,HL.msgs.length-40)}
function hMe(t){HL.msgs.push({me:1,h:esc(t)})}
function hPanel(){let p=$('#hlp');if(p)return p;p=document.createElement('div');p.id='hlp';p.hidden=true;p.setAttribute('role','dialog');p.setAttribute('aria-label','Hilfe');
 p.innerHTML=`<div class="hhd"><b>Hilfe</b><span class="f1"></span><button class="b sm" data-a="hTopics">Alle Themen</button><button class="mini hx" data-a="hClose" aria-label="Hilfe schliessen" title="Schliessen">✕</button></div><div class="hlog" id="hlog" aria-live="polite"></div><form class="hin" id="hform"><input id="hq" placeholder="Frage stellen, z. B. «Wie drucke ich?»" enterkeyhint="send" autocomplete="off" aria-label="Frage an die Hilfe"><button class="b p" aria-label="Frage senden">➤</button></form>`;
 document.body.appendChild(p);p.querySelector('#hform').onsubmit=e=>{e.preventDefault();const i=$('#hq'),t=i.value.trim();if(!t)return;i.value='';hSend(t)};return p}
function hRender(){const l=$('#hlog');if(!l)return;l.innerHTML=HL.msgs.map(x=>`<div class="hm ${x.me?'me':'bot'}">${x.h}</div>`).join('');
 // zum Anfang der letzten Frage scrollen, damit lange Antworten von oben lesbar sind
 const ms=l.querySelectorAll('.hm.me'),a=ms[ms.length-1];const last=l.lastElementChild;l.scrollTop=a&&a.nextElementSibling===last?a.offsetTop-8:last?last.offsetTop-8:0}
function hSend(t){hMe(t);const r=hSearch(t);
 if(r.length){const top=r[0];hBot(hAnswer(top.e,r.slice(1,3).filter(x=>x.s>=top.s*.5).map(x=>x.e)))}
 else hBot(`<p>Dazu habe ich leider nichts gefunden. Versuch es mit anderen Worten, zum Beispiel «Stück löschen» oder «Konzert drucken», oder wähle ein Thema:</p><div class="hchips">${hCtx().ids.slice(0,4).map(id=>hChip(hById(id))).join('')}<button class="chip" data-a="hTopics">Alle Themen …</button></div>`);
 hRender()}
function hOpen(){const p=hPanel();if(!HL.msgs.length)hBot('<p>Hallo! Ich erkläre dir das Notenarchiv. Stell eine Frage oder wähle ein Thema.</p>');
 const k=hKey();if(k!==HL.key){HL.key=k;hBot(hCtxMsg())}
 hPopClose();HL.open=true;p.hidden=false;hFab().hidden=true;hRender();if(!matchMedia('(pointer:coarse)').matches)$('#hq').focus()}
// schliesst Hinweis oder Assistent; true, wenn etwas offen war (für Esc und die Zurück-Taste)
function hClose(){if(HL.pop){hPopClose();return true}if(!HL.open)return false;HL.open=false;const p=$('#hlp');if(p)p.hidden=true;hFab().hidden=!$('#nav');return true}
function hFab(){let f=$('#hfab');if(!f){f=document.createElement('button');f.id='hfab';f.dataset.a='hOpen';f.title='Hilfe';f.setAttribute('aria-label','Hilfe öffnen');f.textContent='?';f.hidden=true;document.body.appendChild(f)}return f}

/* ---------- ?-Hinweis (Blase, auf dem Handy von unten) ---------- */
function hPop(id,anc){hPopClose();const e=hById(id);if(!e)return;const host=anc.closest('dialog[open]')||document.body,p=document.createElement('div');p.id='hpop';p.setAttribute('role','dialog');p.setAttribute('aria-label',e.t);
 p.innerHTML=`<div class="row sp"><b>${esc(e.t)}</b><button class="mini" data-hx aria-label="Schliessen">✕</button></div><div class="hpt"><p>${esc(e.tip||'')}</p></div><div class="row"><button class="b sm" data-hmore="${esc(e.id)}">Mehr dazu</button></div>`;
 host.appendChild(p);HL.pop=p;HL.popA=anc;if(hNarrow()){p.classList.add('sheet');return}
 const r=anc.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;let y=r.bottom+8;if(y+h>innerHeight-8)y=Math.max(8,r.top-h-8);
 p.style.left=Math.round(Math.min(Math.max(8,r.left+r.width/2-w/2),innerWidth-w-8))+'px';p.style.top=Math.round(y)+'px'}
function hPopClose(){if(HL.pop)HL.pop.remove();HL.pop=HL.popA=null}
// «Mehr dazu»: in einem Dialog die ganze Erklärung in der Blase, sonst im Assistenten
function hMore(id){const e=hById(id),p=HL.pop;if(!e)return;if(p&&p.closest('dialog')){p.querySelector('.hpt').innerHTML=`<div class="hfull">${e.txt}</div>`;p.querySelector('[data-hmore]').remove();return}A.hAsk(id)}
document.addEventListener('click',e=>{const t=e.target;
 const q=t.closest('.hq[data-h]');if(q){e.stopPropagation();e.preventDefault();if(HL.popA===q)return hPopClose();return hPop(q.dataset.h,q)}
 if(HL.pop&&HL.pop.contains(t)){const mo=t.closest('[data-hmore]');if(mo)hMore(mo.dataset.hmore);else if(t.closest('[data-hx]'))hPopClose();e.stopPropagation()}},true);
document.addEventListener('pointerdown',e=>{if(HL.pop&&!HL.pop.contains(e.target)&&!e.target.closest('.hq'))hPopClose()},true);
document.addEventListener('scroll',e=>{if(HL.pop&&!HL.pop.classList.contains('sheet')&&!HL.pop.contains(e.target))hPopClose()},true);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(HL.pop){hPopClose();e.stopPropagation();e.preventDefault();return}
 if(HL.open&&!document.querySelector('dialog[open]')){hClose();e.stopPropagation();e.preventDefault()}},true);

/* ---------- ?-Zeichen und Maus-Hinweise einfügen ---------- */
// läuft nach jedem render() und bei Änderungen am Dokument (z. B. wenn ein Dialog aufgeht)
const hText=el=>[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
function hDeco(){HL.raf=0;const app=!!$('#nav'),f=hFab();f.hidden=!app||HL.open;if(!app){if(HL.open)hClose();hPopClose();return}
 if(HL.popA&&!HL.popA.isConnected)hPopClose();
 const v=hView(),on=hOn(),dl=[...document.querySelectorAll('dialog[open]')],roots=[$('#body'),...dl].filter(Boolean),tr=[$('main'),...dl].filter(Boolean);
 if(!on)document.querySelectorAll('.hq').forEach(b=>b.remove());
 for(const e of HELP){if(!hIn(e,v)&&!(e.at&&/^dialog/.test(e.at[0])))continue;
  if(e.sel&&e.tip)for(const r of tr)r.querySelectorAll(e.sel).forEach(el=>{if(!el.title&&!el.closest('#hlp'))el.title=e.tip});
  if(on&&e.at)for(const r of /^dialog/.test(e.at[0])?[document]:roots){const sel=e.at[0].replace(/^dialog /,'dialog[open] ');
   const el=[...r.querySelectorAll(sel)].find(h=>hText(h).startsWith(e.at[1]));
   if(el&&!el.querySelector(`.hq[data-h="${e.id}"]`)){const b=document.createElement('button');b.type='button';b.className='hq';b.dataset.h=e.id;b.textContent='?';b.title=e.tip||e.t;b.setAttribute('aria-label','Hilfe: '+e.t);el.appendChild(b)}}}
 if(HL.open){const k=hKey();if(k!==HL.key){HL.key=k;hBot(hCtxMsg());hRender()}}}
new MutationObserver(ms=>{if(HL.raf||ms.every(x=>x.target.closest&&x.target.closest('#hlp,#hpop')))return;HL.raf=requestAnimationFrame(hDeco)}).observe(document.body,{childList:true,subtree:true});

/* ---------- Einstellungen (Abschnitt «Dieser Browser») ---------- */
const hSetPan=()=>`<div class="pan"><h3>Hilfe</h3><p class="mu mb10">Kleine ?-Zeichen bei Überschriften erklären, was ein Bereich kann. Der Hilfe-Assistent unten rechts ist immer da.</p><label class="ck"><input type="checkbox" id="set_hilfe"${hOn()?' checked':''}> ?-Zeichen anzeigen</label></div>`;
document.addEventListener('change',e=>{if(e.target.id==='set_hilfe'){localStorage.setItem('na_hilfe',e.target.checked?'1':'0');hDeco()}});

Object.assign(A,{
 hOpen(){hOpen()},hClose(){hClose()},
 hAsk(id){const e=hById(id);if(!e)return;hOpen();hMe(e.t);hBot(hAnswer(e));hRender()},
 hTopics(){hOpen();const gs=[...new Set(HELP.map(e=>e.g||'Weitere'))];hMe('Alle Themen');
  hBot(`<b class="ht">Alle Themen</b>${gs.map(g=>{const es=HELP.filter(e=>(e.g||'Weitere')===g);return`<details><summary>${esc(g)} <small class="mu">${es.length}</small></summary><div class="hchips">${es.map(hChip).join('')}</div></details>`}).join('')}`);hRender()},
 // Aktion aus einer Antwort ausführen; auf dem Handy schliesst sich der Assistent, damit man das Ergebnis sieht
 hGo(s){const i=s.indexOf('|'),a=s.slice(0,i),v=s.slice(i+1);if(hNarrow())hClose();return run(a,v||undefined)},
 // Bedienelement zeigen: Assistent schliessen, hinscrollen, kurz hervorheben
 hShow(id){const e=hById(id),el=e&&e.sel&&hEl(e.sel);if(!el)return toast('Das ist auf dieser Seite gerade nicht zu sehen.',1);hClose();
  el.scrollIntoView({block:'center',behavior:'smooth'});el.classList.remove('hglow');void el.offsetWidth;el.classList.add('hglow');clearTimeout(HL.gt);HL.gt=setTimeout(()=>el.classList.remove('hglow'),3200)}
});
['hOpen','hClose','hAsk','hTopics','hGo','hShow'].forEach(a=>SAFE.add(a));
