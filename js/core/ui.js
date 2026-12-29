// Oberfläche: Anmeldeseite, Grundgerüst, Seitenleiste, render(), Aktionen und Ereignisse
// Erweiterungspunkte für Module:
//   VIEWS[name] = () => html      eigene Ansicht im Hauptbereich (S.view = name)
//   NAV.push({view, label, count, icon}) eigener Eintrag in der Seitenleiste (icon: SVG-Pfade, optional)
//   Object.assign(A, {...})        eigene Aktionen für data-a="..."
//   DETAIL.push({id, label, html:x=>…, count:x=>…}) eigener Reiter auf der Stückseite (count optional)
//   SAFE.add('aktion')             Aktion auch während der Hintergrund-Aktualisierung erlauben
//   HELP.push({id, t, k, tip, txt, …}) Hilfethema für ?-Zeichen und Hilfe-Assistent (Aufbau siehe hilfe-texte.js)
const VIEWS={},NAV=[],DETAIL=[],HELP=[];
// Anmeldeseite; ist schon ein Archiv offen (S.root), wird es angezeigt und man kann zurück, ohne die Verbindung zu trennen
function gate(msg){const li=!!acct,cu=li&&S.root,loc=invGet()||localStorage.getItem(LOCK)||'';msg=msg||invMsg();if(!cu)devBar();$('#app').innerHTML=`<div class="gate"><img src="${ICON}" width="72" height="72" alt="" class="gico"><h1>Notenarchiv</h1>${cu?`<div class="gcur pan"><small class="mu">Aktuell verbunden</small><br><div id="curpath"><b>${esc(S.root.name)}</b><br><small class="mu">Ort wird ermittelt …</small></div>${loc?`<small class="gloc mu">${esc(loc)}</small>`:''}</div>`:''}<p>${msg||(li&&!cu&&DEV?`Angemeldet als ${esc(acct.username)}. <b>Welchen Ordner möchtest du zum Testen verwenden?</b> Gib den Freigabelink oder den OneDrive-Pfad eines Testordners ein (zum Beispiel Noten/Archiv-Test). Die Produktion behält ihren eigenen Ordner.`:li?(cu?'Um einen anderen Ordner zu verbinden, gib dessen Freigabelink oder den Pfad in deinem eigenen OneDrive ein.':'Angemeldet als '+esc(acct.username)+'. Gib den Freigabelink des Archivordners ein oder den Pfad in deinem eigenen OneDrive (zum Beispiel Noten/Archiv).'):'Melde dich mit deinem Microsoft-Konto an, um das Archiv in OneDrive zu verwalten.')}</p>${li?`<input id="loc" placeholder="Freigabelink oder OneDrive-Pfad" value="${cu?'':esc(loc)}"><button class="b p" data-a="connect">Verbinden</button>${cu?`<button class="b" data-a="back">Zurück zu «${esc(S.root.name)}»</button>`:''}<button class="b" data-a="logout">Abmelden</button>`:'<button class="b p" data-a="login">Mit Microsoft anmelden</button>'}<small class="o6 mu">Version ${VER}</small></div>`}
const shell=()=>{$('#app').innerHTML=`<div id="scrim" data-a="menu"></div><nav id="nav"></nav><main><header><button class="b menu" data-a="menu" aria-label="Menü">☰</button><div class="sb"><input id="q" placeholder="Suchen: Titel, Komponist, Besetzung, PDF …" autocomplete="off"><button class="x" data-a="qclr" hidden aria-label="Suche löschen">✕</button></div><button class="b" data-a="newp" aria-label="Neues Stück">Neu<span class="hdl">es Stück</span></button><button class="b aw" id="aw" data-a="awShow"></button><button class="b" data-a="reload" title="Archiv neu einlesen">↻</button></header><div id="wrap"><section id="body"></section></div></main><dialog id="dlg"></dialog><div id="busy"><div class="pb"><i id="bi"></i></div><span id="bt"></span></div><div id="toast"></div><div id="chip"></div>`;
 // Stand der Felder beim Öffnen eines Dialogs merken, damit Schliessen nachfragt, wenn etwas eingegeben wurde
 const dg=$('#dlg'),sm=dg.showModal;dg.showModal=function(){sm.call(dg);dg.v0=dlgVals()};
 $('#q').oninput=async e=>{const t=e.target;if((S.st==='edit'||S.be)&&dirty()&&!await discard()){t.value='';return}if(S.st==='edit'&&typeof stLeave==='function'){stLeave();S.st=null}S.be=S.beT=null;
  S.q=t.value;$('.sb .x').hidden=!S.q;if(S.view!=='pieces'){S.view='pieces';S.genre=''}if(S.sel&&!S.edit)S.sel=null;clearTimeout(qRun.t);qRun.t=setTimeout(render,90)};
 if(typeof awStart==='function')awStart();else $('#aw').remove()};
const qRun={};
// Symbole der Seitenleiste, Schlüssel = Ansicht (S.view); ein eigenes Modul gibt sein Symbol mit NAV.push({…, icon:'<path …/>'}) mit
const NIC={orph:'<path d="M4 13l3-8h10l3 8v6H4z"/><path d="M4 13h5l1 2.5h4l1-2.5h5"/>',home:'<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',pieces:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',concerts:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',druck:'<path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2"/><path d="M7 14h10v6H7z"/>',statistik:'<path d="M5 20v-7M12 20V5M19 20v-10"/>',settings:'<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>'};
const navIc=d=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
async function openRoot(h){S.root=h;S.baseM=null;S.noM='';devBar('Ordner: '+h.name,S.echt);S.stale=false;const sn=await readSnap();
 if(sn){applySnap(sn);shell();render();refresh(true).catch(e=>toast('Aktualisierung fehlgeschlagen: '+e.message+' – mit ↻ erneut versuchen',1));return}
 await refresh(false);shell();render()}
function render(){if(!$('#nav'))return;document.body.classList.remove('nav');const fv=S.edit&&$('#detail #e_t')?formVals():null;
 const gs=genres(),ni=(on,a,v,l,n,c='',ic='')=>`<button class="ni ${c} ${on?'on':''}" data-a="${a}" data-v="${esc(v)}"${a==='genre'?` style="--h:${hue(v)}"`:''}>${a==='genre'?'<i class="gd"></i>':NIC[v]||ic?navIc(NIC[v]||ic):''}<span>${esc(l)}</span>${n!=null?`<small>${n}</small>`:''}</button>`;
 $('#nav').innerHTML=`<div class="logo"><img src="${ICON}" width="32" height="32" alt="">Notenarchiv</div>`+ni(S.view==='home','nav','home','Übersicht')+ni(S.view==='pieces'&&(!S.genre||!!S.q.trim()),'nav','pieces','Alle Stücke',S.data.length)+(S.orph.length?ni(S.view==='orph','nav','orph','Einsortieren',S.orph.length,'sub'):'')+ni(S.view==='concerts','nav','concerts','Konzerte',S.C.filter(c=>!isMb(c)).length)+NAV.map(n=>ni(S.view===n.view,'nav',n.view,n.label,n.count?n.count():null,'',n.icon)).join('')+`<h6>Genres</h6>`+gs.map(g=>ni(S.view==='pieces'&&S.genre===g&&!S.q.trim(),'genre',g,nice(g),S.data.filter(x=>x.g===g).length+(()=>{const o=S.orph.filter(x=>x.g===g).length;return o?` <b class="brc">+${o}</b>`:''})())).join('')+`<div class="foot">${ni(S.view==='settings','nav','settings','Einstellungen',null)}<div class="fi">Ordner: ${esc(S.root.name)}<br><span title="Stand ${VERD}">Version ${VER}</span></div></div>`;
 // Suchfeld im Konzert: beim Neuzeichnen (auch durch Arbeiten im Hintergrund) weiter tippen können
 const cf=document.activeElement&&document.activeElement.id==='cs'?[document.activeElement.selectionStart,document.activeElement.selectionEnd]:null;
 $('#body').innerHTML=(S.noM&&typeof sichBar==='function'?sichBar():'')+(VIEWS[S.view]||VIEWS.pieces)();
 if(cf&&$('#cs')){$('#cs').focus({preventScroll:true});$('#cs').setSelectionRange(...cf)}
 const x=S.view==='pieces'&&S.sel&&byId(S.sel);if(x&&S.edit){if(fv)setVals(fv);if(SG)sgPaint(SG);nfShow();if(!S.ef)S.ef=JSON.stringify(formVals())}else S.ef=null;if(x)loadCover(x);lazy();if(!S.stale){clearTimeout(snapSave.t);snapSave.t=setTimeout(()=>snapSave(),1500)}tabs();hist();{const q=$('#q'),t=matchMedia('(max-width:900px)').matches?'Suchen …':'Suchen: Titel, Komponist, Besetzung, PDF …';if(q&&q.placeholder!==t)q.placeholder=t}if(typeof hDeco==='function')hDeco();if(typeof lvSee==='function')lvSee();const sk=S.view+'|'+(S.sel||'')+'|'+(S.st||'');if(sk!==render.k){const b=$('#body');if(b)b.scrollTop=S.view==='pieces'&&!S.sel?(S.lsTop||0):0;render.k=sk}}
const SAFE=new Set(['qclr','fclr','nav','genre','sel','close','favf','mode','miss','theme','menu','csel','otog','orPdf','cancel','dclose','reopen','choose','back','flt','ftog','logout','login','connect','reload','ptab','pmenu']);
// Suchfeld leeren: beim Wechsel über das Menü gilt die alte Suche nicht mehr
const qReset=()=>{S.q='';const q=$('#q'),x=$('.sb .x');if(q)q.value='';if(x)x.hidden=true};
// Von wo aus ein Stück geöffnet wurde (S.bk = {v: Ansicht, c: Konzert}): «←» führt dorthin zurück; bkName: Beschriftung
const bkName=b=>b.v==='concerts'?b.c||'Konzerte':b.v==='home'?'Übersicht':b.v==='orph'?'Einsortieren':b.v==='settings'?'Einstellungen':(NAV.find(n=>n.view===b.v)||{label:'Zurück'}).label;
const A={
 nav(v){qReset();S.ms=null;if(typeof prNew==='function')prNew();S.view=v;S.genre='';S.sel=null;S.st=null;S.pm=false;render()},genre(v){qReset();S.view='pieces';S.genre=v;S.sel=null;S.st=null;S.oo=!S.data.some(x=>x.g===v);render()},
 sel(v){srSet();S.ms=null;if(S.view!=='pieces')S.bk={v:S.view,c:S.cid};else if(!S.sel)S.bk=null;if(v!==S.sel)S.tab='';S.st=null;S.lsTop=S.view==='pieces'&&!S.sel?($('#body')||{}).scrollTop||0:0;S.view='pieces';S.sel=v;S.edit=false;S.pm=false;render()},close(){const b=S.bk;S.bk=null;S.sel=null;S.pm=false;if(b){S.view=b.v;S.cid=b.c}render()},favf(){S.fav=!S.fav;render()},mode(v){S.mode=v;render()},
 reload,
 miss(){S.miss=!S.miss;render()},
 fclr(){S.fc=S.fa=S.fd=S.ns=S.nst='';S.miss=false;S.nop=false;S.fav=false;render()},
 qclr(){S.q='';const q=$('#q');q.value='';$('.sb .x').hidden=true;q.focus();render()},
 theme(){const o=['auto','light','dark'],n=o[(o.indexOf(localStorage.getItem('na_theme')||'auto')+1)%3];localStorage.setItem('na_theme',n);applyTheme();render()},
 menu(){document.body.classList.toggle('nav')},
 choose(){gate();const r=S.root,show=i=>{const e=$('#curpath');if(e&&S.root===r)e.innerHTML=`<b>${esc(i.path)}</b><br><small class="mu">${esc(i.where)}</small>`};if(S.rootInfo&&S.rootInfo.r===r)return show(S.rootInfo);rootPath(r).then(i=>{S.rootInfo={...i,r};show(i)}).catch(()=>{const e=$('#curpath small');if(e)e.textContent='Ort konnte nicht ermittelt werden'})},
 back(){shell();render()},
 login(){msalApp.loginRedirect({scopes:SC,...(invGet()?{prompt:'select_account'}:{})})},
 async logout(){if(Q.s&&!await sure('Trotzdem abmelden?','Es ist noch nicht alles gespeichert. Beim Abmelden geht das verloren.','Abmelden'))return;Q.s=0;localStorage.removeItem(LOCK);return idbClear().finally(()=>msalApp.logoutRedirect({account:acct}))},
 connect(){const v=$('#loc').value.trim();if(Q.s)return toast('Bitte warten, bis alles gespeichert ist',1);if(!v)return toast('Bitte einen Freigabelink oder Pfad eingeben',1);return linkTo(v,1)},
 reopen(){gate()}};
// Formular im Detailbereich: Inhalt bleibt bei render() erhalten, ungespeicherte Änderungen werden erkannt
const formVals=()=>{const o={};document.querySelectorAll('#detail [id^=e_]').forEach(e=>{if(e.matches('input,select,textarea'))o[e.id]=e.value});return o};
const setVals=o=>{for(const k in o){const e=$('#detail #'+k);if(e)e.value=o[k]}const g=$('#detail #e_g'),w=$('#detail #e_ngw');if(g&&w)w.hidden=g.value!==''};
// Besetzung oder Vorlage in Bearbeitung (einstellungen.js): S.be0 = Stand beim Öffnen
const beDirty=()=>!!S.be&&S.be0!==JSON.stringify([S.be,S.beT]);
const dirty=()=>beDirty()||!!(S.edit&&S.ef&&$('#detail #e_t')&&(JSON.stringify(formVals())!==S.ef||NF.length))||(typeof stDirty==='function'&&stDirty());
const VERW=()=>sure('Änderungen verwerfen?','Deine Änderungen sind noch nicht gespeichert.','Verwerfen');
const discard=async()=>!dirty()||await VERW();
// Eingaben im Dialog #dlg: Felder mit id (ohne Suchfelder und Häkchen), gewählte PDFs, Programm einer Aufführung
const dlgVals=()=>JSON.stringify([[...document.querySelectorAll('#dlg input[id],#dlg select[id],#dlg textarea[id]')].filter(e=>e.type!=='checkbox'&&!/^(h_q|pk_q)$/.test(e.id)).map(e=>[e.id,e.value]),$('#dlg #n_dz')?NF.map(f=>f.name):0,$('#dlg #h_n')&&HE?HE.items.map(i=>i.id):0]);
const dlgDirty=()=>{const d=$('#dlg');return!!(d&&d.open&&d.v0!=null&&dlgVals()!==d.v0)};
// Seite schliessen oder neu laden: warnen, solange etwas eingegeben, in Arbeit oder noch nicht gespeichert ist
const unsaved=()=>Q.s>0||work.n>0||dirty()||dlgDirty();
window.addEventListener('beforeunload',e=>{if(unsaved()){e.preventDefault();e.returnValue=''}});
// Esc schliesst den Dialog über dclose, damit auch dort nachgefragt wird
document.addEventListener('keydown',e=>{const l=[...document.querySelectorAll('dialog[open]')];if(e.key==='Escape'&&l.length===1&&l[0].id==='dlg'){e.preventDefault();e.stopPropagation();run('dclose')}},true);
// Aktionen ausführen: gesperrt während der Hintergrund-Aktualisierung; Aktionen, die das Stück verlassen, fragen bei ungespeicherten Änderungen nach
const LEAVE=new Set(['sel','close','nav','genre','csel','choose','newp','delp','flt','hshow','hnew','stab','gnRen','gnDel','mge','drPiece','drConc','hgo','sichHol']);
async function run(n,v){if(!A[n])return;if(S.noM&&!SAFE.has(n)&&!['sichHol','sichLeer'].includes(n))return toast('Die Angaben des Archivs fehlen. Bitte zuerst zurückholen, vorher kann nichts geändert werden.',1);if(S.stale&&!SAFE.has(n))return toast('Das Archiv wird noch im Hintergrund aktualisiert, einen Moment bitte.',1);const lv=LEAVE.has(n)&&!(n==='sel'&&v===S.sel);if(lv){if(!await discard())return;S.edit=false;if(S.st==='edit'&&typeof stLeave==='function'){stLeave();S.st=null}S.be=S.beT=null}try{await A[n](v)}catch(er){if(er.name!=='AbortError')toast(er.message,1)}}
document.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(a)run(a.dataset.a,a.dataset.v)});
// Tastatur: Enter speichert bzw. löst den Hauptknopf im Dialog aus, Enter/Leertaste bedienen Kacheln und Listen, Esc schließt
const tabs=()=>document.querySelectorAll('[data-a]:not(button):not(a[href]):not(input):not(select):not(#scrim):not([tabindex])').forEach(e=>{e.tabIndex=0;e.setAttribute('role','button')});
document.addEventListener('keydown',async e=>{const t=e.target;
 if(e.key==='Enter'&&!e.isComposing&&t.matches('input:not([type=checkbox]):not(#q):not(#cs):not(#loc)')){const d=t.closest('dialog');if(d){const p=d.querySelector('.b.p');if(p){e.preventDefault();p.click()}}else if(S.edit&&t.closest('#detail')){e.preventDefault();run('saveEdit')}return}
 if(e.key==='Enter'&&t.id==='loc'){e.preventDefault();run('connect');return}
 if((e.key==='Enter'||e.key===' ')&&t.matches('[data-a]:not(button):not(a[href]):not(input):not(select):not(textarea)')){e.preventDefault();t.click();return}
 if(e.key==='Escape'&&!document.querySelector('dialog[open]')){if(document.body.classList.contains('nav'))return A.menu();if(t.matches('input,textarea,select')&&!t.closest('#detail'))return;if(S.edit){if(await discard())A.cancel()}else if(S.sel&&S.view==='pieces')A.close()}});
// Zurück-Taste von Browser und Handy: wechselt zur vorherigen Ansicht, schließt zuerst Dialog oder Menü
const navKey=()=>({v:S.view,g:S.genre,s:S.sel,c:S.cid,t:S.st||null,b:S.sel&&S.bk||null});let HS=false;
function hist(){const k=navKey(),j=JSON.stringify(k);if(j===hist.last)return;if(hist.last&&!HS)history.pushState(k,'');else history.replaceState(k,'');hist.last=j}
window.addEventListener('popstate',async e=>{const k=e.state;if(!k||!$('#nav')||!hist.last)return;const keep=()=>history.pushState(JSON.parse(hist.last),'');
 const dl=[...document.querySelectorAll('dialog[open]')].pop();if(dl){if(dl.id==='dlg')run('dclose');else dl.close();return keep()}
 if(document.body.classList.contains('nav')){document.body.classList.remove('nav');return keep()}
 if(typeof hClose==='function'&&hClose())return keep();
 if(!await discard())return keep();
 if(S.st==='edit'&&typeof stLeave==='function')stLeave();S.be=S.beT=null;HS=true;S.view=k.v;S.genre=k.g;S.sel=k.s;S.cid=k.c;S.st=k.t||null;S.bk=k.b||null;S.edit=false;render();HS=false});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.f){S[t.dataset.f]=t.value;render()}});
