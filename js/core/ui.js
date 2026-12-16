// Oberfläche: Anmeldeseite, Grundgerüst, Seitenleiste, render(), Aktionen und Ereignisse
// Erweiterungspunkte für Module:
//   VIEWS[name] = () => html      eigene Ansicht im Hauptbereich (S.view = name)
//   NAV.push({view, label, count}) eigener Eintrag in der Seitenleiste
//   Object.assign(A, {...})        eigene Aktionen für data-a="..."
//   SAFE.add('aktion')             Aktion auch während der Hintergrund-Aktualisierung erlauben
const VIEWS={},NAV=[];
// Anmeldeseite; ist schon ein Archiv offen (S.root), wird es angezeigt und man kann zurück, ohne die Verbindung zu trennen
function gate(msg){const li=!!acct,cu=li&&S.root,loc=localStorage.getItem('na_loc')||'';$('#app').innerHTML=`<div class="gate"><img src="${ICON}" width="72" height="72" alt="" style="margin:0 auto;border-radius:18px"><h1>Notenarchiv</h1>${cu?`<div class="pan" style="text-align:left;margin:0"><small class="mu">Aktuell verbunden</small><br><div id="curpath"><b>${esc(S.root.name)}</b><br><small class="mu">Ort wird ermittelt …</small></div>${loc?`<small class="mu" style="word-break:break-all;opacity:.7;display:block;margin-top:6px">${esc(loc)}</small>`:''}</div>`:''}<p>${msg||(li?(cu?'Um einen anderen Ordner zu verbinden, gib dessen Freigabelink oder den Pfad in deinem eigenen OneDrive ein.':'Angemeldet als '+esc(acct.username)+'. Gib den Freigabelink des Archivordners ein oder den Pfad in deinem eigenen OneDrive (zum Beispiel Noten/Archiv).'):'Melde dich mit deinem Microsoft-Konto an, um das Archiv in OneDrive zu verwalten.')}</p>${li?`<input id="loc" placeholder="Freigabelink oder OneDrive-Pfad" value="${cu?'':esc(loc)}"><button class="b p" data-a="connect">Verbinden</button>${cu?`<button class="b" data-a="back">Zurück zu «${esc(S.root.name)}»</button>`:''}<button class="b" data-a="logout">Abmelden</button>`:'<button class="b p" data-a="login">Mit Microsoft anmelden</button>'}<small class="mu" style="opacity:.6">Version ${VER}</small></div>`}
const shell=()=>{$('#app').innerHTML=`<div id="scrim" data-a="menu"></div><nav id="nav"></nav><main><header><button class="b menu" data-a="menu" aria-label="Menü">☰</button><div class="sb"><input id="q" placeholder="Titel, Komponist oder Arrangeur suchen" autocomplete="off"><button class="x" data-a="qclr" hidden aria-label="Suche löschen">✕</button></div><button class="b p" data-a="newp">Neues Stück</button><button class="b" data-a="reload" title="Archiv neu einlesen">↻</button></header><div id="wrap"><section id="body"></section><aside id="detail"></aside></div></main><dialog id="dlg"></dialog><div id="busy"><div class="pb"><i id="bi"></i></div><span id="bt"></span></div><div id="toast"></div><div id="chip"></div>`;
 $('#q').oninput=e=>{S.q=e.target.value;$('.sb .x').hidden=!S.q;if(S.view!=='pieces'){S.view='pieces';S.genre=''}render()}};
async function openRoot(h){S.root=h;S.stale=false;const sn=await readSnap();
 if(sn){applySnap(sn);shell();render();refresh(true).catch(e=>toast('Aktualisierung fehlgeschlagen: '+e.message+' – mit ↻ erneut versuchen',1));return}
 await refresh(false);shell();render()}
function render(){if(!$('#nav'))return;document.body.classList.remove('nav');
 const gs=genres(),ni=(on,a,v,l,n)=>`<div class="ni ${on?'on':''}" data-a="${a}" data-v="${esc(v)}"${a==='genre'?` style="--h:${hue(v)}"`:''}><span>${esc(l)}</span>${n!=null?`<small>${n}</small>`:''}</div>`;
 $('#nav').innerHTML=`<div class="logo"><img src="${ICON}" width="32" height="32" alt="">Notenarchiv</div>`+ni(S.view==='home','nav','home','Übersicht')+ni(S.view==='pieces'&&!S.genre,'nav','pieces','Alle Stücke',S.data.length)+ni(S.view==='concerts','nav','concerts','Konzerte',S.C.length)+(S.orph.length?ni(S.view==='orph','nav','orph','Einzuordnen',S.orph.length):'')+NAV.map(n=>ni(S.view===n.view,'nav',n.view,n.label,n.count?n.count():null)).join('')+`<h6>Genres</h6>`+gs.map(g=>ni(S.view==='pieces'&&S.genre===g,'genre',g,nice(g),S.data.filter(x=>x.g===g).length+(()=>{const o=S.orph.filter(x=>x.g===g).length;return o?` <b style="color:var(--br)">+${o}</b>`:''})())).join('')+`<div class="foot">Ordner: ${esc(S.root.name)}<br><a class="mini" style="padding:0;cursor:pointer" data-a="choose">Anderen Ordner verbinden</a><br><a class="mini" style="padding:0;cursor:pointer" data-a="theme">Design: ${({auto:'automatisch',light:'hell',dark:'dunkel'})[localStorage.getItem('na_theme')||'auto']}</a><br><span style="opacity:.55" title="Stand ${VERD}">Version ${VER}</span></div>`;
 $('#body').innerHTML=(VIEWS[S.view]||VIEWS.pieces)();
 const d=$('#detail'),x=S.view==='pieces'&&S.sel&&byId(S.sel);d.className=x?'on':'';d.innerHTML=x?detail(x):'';if(x)loadCover(x);lazy();if(!S.stale){clearTimeout(snapSave.t);snapSave.t=setTimeout(()=>snapSave(),1500)}}
const SAFE=new Set(['qclr','fclr','nav','genre','sel','close','favf','mode','miss','theme','menu','csel','otog','cancel','dclose','reopen','choose','back','logout','login','connect','reload','sugName']);
const A={
 nav(v){S.view=v;S.genre='';S.sel=null;render()},genre(v){S.view='pieces';S.genre=v;S.oo=!S.data.some(x=>x.g===v);render()},
 sel(v){S.view='pieces';S.sel=v;S.edit=false;render()},close(){S.sel=null;render()},favf(){S.fav=!S.fav;render()},mode(v){S.mode=v;render()},
 reload,
 miss(){S.miss=!S.miss;render()},
 fclr(){S.fc=S.fa=S.fd='';S.miss=false;S.fav=false;render()},
 qclr(){S.q='';const q=$('#q');q.value='';$('.sb .x').hidden=true;q.focus();render()},
 theme(){const o=['auto','light','dark'],n=o[(o.indexOf(localStorage.getItem('na_theme')||'auto')+1)%3];localStorage.setItem('na_theme',n);applyTheme();render()},
 menu(){document.body.classList.toggle('nav')},
 choose(){gate();const r=S.root,show=i=>{const e=$('#curpath');if(e&&S.root===r)e.innerHTML=`<b>${esc(i.path)}</b><br><small class="mu">${esc(i.where)}</small>`};if(S.rootInfo&&S.rootInfo.r===r)return show(S.rootInfo);rootPath(r).then(i=>{S.rootInfo={...i,r};show(i)}).catch(()=>{const e=$('#curpath small');if(e)e.textContent='Ort konnte nicht ermittelt werden'})},
 back(){shell();render()},
 login(){msalApp.loginRedirect({scopes:SC})},
 logout(){localStorage.removeItem('na_loc');msalApp.logoutRedirect({account:acct})},
 connect(){const v=$('#loc').value.trim();if(!v)return toast('Bitte einen Freigabelink oder Pfad eingeben',1);return linkTo(v)},
 reopen(){gate()}};
document.addEventListener('click',async e=>{const a=e.target.closest('[data-a]');if(!a)return;if(S.stale&&!SAFE.has(a.dataset.a))return toast('Das Archiv wird noch im Hintergrund aktualisiert, einen Moment bitte.',1);try{await A[a.dataset.a](a.dataset.v)}catch(er){if(er.name!=='AbortError')toast(er.message,1)}});
document.addEventListener('change',e=>{const t=e.target;if(t.classList.contains('cx')){t.checked?S.cx.add(t.value):S.cx.delete(t.value);$('#cr').innerHTML=crHtml()}else if(t.dataset.f){S[t.dataset.f]=t.value;render()}});
