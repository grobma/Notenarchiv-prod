// Modul Einstellungen: Darstellung (automatisch, hell, dunkel), Akzentfarbe (Browser) und Standardfarbe (Archiv, cfg.acc),
// Besetzung (für das ganze Archiv in _notenarchiv.json unter cfg.bes, siehe bes() in noten.js)
// Aufbau in Reitern: Allgemein (Aussehen, Hilfe), Besetzung, Mitglieder, Archiv und Konto, Protokoll. Bei jedem Bereich steht, für wen er gilt.
const STABS=[['allg','Allgemein'],['bes','Besetzung'],['mg','Mitglieder und Suche'],['konto','Archiv und Konto'],['prot','Protokoll']];
const scope=all=>`<span class="scope ${all?'all':''}">${all?'gilt für alle':'nur dieser Browser'}</span>`;
VIEWS.settings=()=>{const t=localStorage.getItem('na_theme')||'auto',a=localStorage.getItem('na_acc')||'',da=(S.M.cfg&&S.M.cfg.acc)||'indigo',dn=(ACC.find(x=>x[0]===da)||ACC[0]),tab=STABS.find(x=>x[0]===S.stab)?S.stab:'allg';
 const sw=(k,n,L,D,on,act,lab)=>`<button class="sw ${on?'on':''}" data-a="${act}" data-v="${k}" style="--sw:${L};--swd:${D}" aria-pressed="${on}" aria-label="${lab||n}"><i>${on?'✓':''}</i><span>${n}</span></button>`;
 let body='';
 if(tab==='allg')body=`<div class="pan"><h3>Aussehen</h3>
  <div class="setrow"><div><b>Darstellung</b>${scope()}<small class="mu">«Automatisch» folgt der Einstellung des Geräts.</small></div><div class="thm">${[['auto','Automatisch'],['light','Hell'],['dark','Dunkel']].map(([v,l])=>`<button class="thc ${t===v?'on':''}" data-a="setTheme" data-v="${v}" aria-pressed="${t===v}"><span class="tpv ${v}"><i></i><i></i></span>${l}</button>`).join('')}</div></div>
  <div class="setrow"><div><b>Farbe</b>${scope()}<small class="mu">Für Knöpfe, Auswahl, Hervorhebungen und Logo. «Standard» übernimmt die Standardfarbe des Archivs.</small></div>
   <div class="sws">${sw('','Standard',dn[2],dn[3],!a,'setAcc','Standardfarbe des Archivs ('+dn[1]+')')}${ACC.map(([k,n,L,D])=>sw(k,n,L,D,a===k,'setAcc')).join('')}</div>
   <label class="setsel">Standardfarbe des Archivs ${scope(1)}<select id="set_dacc" class="wa">${ACC.map(([k,n])=>`<option value="${k}" ${da===k?'selected':''}>${n}</option>`).join('')}</select><small class="mu">Gilt für alle ohne eigene Farbe und für die Mitgliederseite.</small></label></div></div>
  ${typeof hSetPan==='function'?hSetPan():''}`;
 else if(tab==='bes')body=besPan();
 else if(tab==='prot')body=typeof prPan==='function'?prPan():'';
 else if(tab==='mg')body=(typeof mlPan==='function'?mlPan():'')+(typeof ghPan==='function'?ghPan():'')+(typeof vlPan==='function'?vlPan()+ytPan():'')||'<p class="mu">Nicht verfügbar.</p>';
 else body=`<div class="pan"><h3>Archiv und Konto</h3><div class="it"><span>Ordner${folderInfo()}</span><button class="b sm" data-a="choose">Anderen Ordner verbinden</button></div><div class="it"><span>Angemeldet als<small>${esc(acct&&acct.username||'–')}</small></span><button class="b sm" data-a="logout">Abmelden</button></div><div class="it"><span>Version<small>${VER} · Stand ${VERD}</small></span></div></div>${typeof invPan==='function'?invPan():''}${typeof sichPan==='function'?sichPan():''}`;
 return`<div class="bar"><h1>Einstellungen</h1></div><div class="setg"><div class="ptabs" role="tablist">${STABS.map(([k,l])=>`<button role="tab" aria-selected="${k===tab}" class="${k===tab?'on':''}" data-a="stab" data-v="${k}">${l}</button>`).join('')}</div>${body}</div>`};
document.addEventListener('change',e=>{if(e.target.id==='set_dacc')A.setDAcc(e.target.value)});
// Ort des Archivs im Klartext (rootPath aus onedrive.js), wird einmal pro Verbindung abgefragt
function folderInfo(){const r=S.root;if(!r)return'<small>–</small>';const i=S.rootInfo&&S.rootInfo.r===r?S.rootInfo:null;
 if(!i&&!folderInfo.busy&&r.drive){folderInfo.busy=1;rootPath(r).then(v=>{S.rootInfo={...v,r}}).catch(()=>{S.rootInfo={path:r.name,where:'Ort konnte nicht ermittelt werden',r}}).finally(()=>{folderInfo.busy=0;if(S.view==='settings')render()})}
 return i?`<b class="fpath">${esc(i.path)}</b><small>${esc(i.where)}</small>`:`<b class="fpath">${esc(r.name)}</b><small>Ort wird ermittelt …</small>`}
Object.assign(A,{
 setTheme(v){localStorage.setItem('na_theme',v);applyTheme();render()},
 setAcc(v){v?localStorage.setItem('na_acc',v):localStorage.removeItem('na_acc');applyTheme();render()},
 stab(v){if(typeof prNew==='function')prNew();S.stab=v;S.be=S.beT=null;render()},
 setDAcc(v){lgE(setCfg({acc:v}),'Standardfarbe','Geändert auf '+(ACC.find(x=>x[0]===v)||['',v])[1]);applyTheme();render();toast('Standardfarbe des Archivs gespeichert');if(typeof mgPubBg==='function'&&S.C.some(c=>c.mp||(S.M.concerts[c.name]||{}).mp))mgPubBg()},
});
SAFE.add('setTheme');SAFE.add('setAcc');SAFE.add('stab');

// Besetzung und Vorlagen: Register mit Stimmen. S.be ist die Kopie, die gerade bearbeitet wird,
// S.beT das Ziel: {t:'bes'} = Besetzung, {t:'tpl', i: Index oder -1 für neu, n: Name}. Alles in cfg, gilt für alle.
const beUse=k=>S.data.filter(x=>{const st=m(x).st;return st&&st.v.some(v=>vBase(v)===k)}).length;
const clone=o=>JSON.parse(JSON.stringify(o));
const nV=b=>b.reduce((a,g)=>a+g.v.length,0);
const setCfg=o=>{S.M.cfg={...(S.M.cfg||{}),...o};return saveM()};
const be0=()=>{S.be0=JSON.stringify([S.be,S.beT])};
function besPan(){const e=S.be;
 if(!e){const L=learned(),lk=Object.keys(L);
  return`<div class="pan"><h3>Besetzung ${scope(1)}</h3><p class="mu mb10">Stimmen für die Stimmen-Erkennung, den Druck und die Anzeige fehlender Stimmen.</p>${bes().map(g=>`<div class="it"><span><b>${esc(g.g)}</b><small>${esc(g.v.map(v=>v.n).join(', ')||'Keine Stimmen')}</small></span></div>`).join('')||'<p class="mu">Keine Stimmen festgelegt.</p>'}
  <div class="row mt"><button class="b" data-a="beEdit">Besetzung bearbeiten</button><button class="b" data-a="tplFromBes">Als Vorlage speichern</button></div></div>
  <div class="pan"><h3>Vorlagen ${scope(1)}</h3><p class="mu mb10">Vorlagen für die Besetzung, z. B. Brass Band oder Harmonie.</p>${tpls().map((t,i)=>`<div class="it"><span><b>${esc(t.n)}</b><small>${pl(nV(t.bes),'Stimme','Stimmen')} in ${pl(t.bes.length,'Register','Registern')}</small></span><button class="b sm" data-a="tplUse" data-v="${i}">Übernehmen</button><button class="b sm" data-a="tplEdit" data-v="${i}">Bearbeiten</button><button class="mini del" data-a="tplDel" data-v="${i}" title="Vorlage löschen" aria-label="Vorlage ${esc(t.n)} löschen">${IC.del}</button></div>`).join('')||'<p class="mu">Keine Vorlagen.</p>'}
  <div class="mt"><button class="b" data-a="tplNew">Neue Vorlage</button></div></div>
  <div class="pan"><h3>Aus Korrekturen gelernt ${scope(1)}</h3><p class="mu mb10">Wird bei der Stimmen-Erkennung eine Stimme von Hand korrigiert, merkt sich die App die gelesene Beschriftung und erkennt sie beim nächsten Mal richtig.</p>${lk.length?`<details><summary class="mu">${pl(lk.length,'Beschriftung','Beschriftungen')} anzeigen</summary>${lk.map(k=>`<div class="it"><span>«${esc(k)}»<small>→ ${L[k]?esc(vName(L[k])):'keine Stimme'}</small></span><button class="mini" data-a="lrnDel" data-v="${esc(k)}" title="Vergessen" aria-label="Vergessen">${IC.rm}</button></div>`).join('')}<div class="mt"><button class="b" data-a="lrnClr">Alle vergessen</button></div></details>`:'<p class="mu">Noch nichts gelernt.</p>'}</div>`}
 const T=S.beT||{t:'bes'},mv=(t,v)=>`<button class="mini" data-a="beMove" data-v="${t},${v},-1" title="Nach oben" aria-label="Nach oben">↑</button><button class="mini" data-a="beMove" data-v="${t},${v},1" title="Nach unten" aria-label="Nach unten">↓</button>`;
 return`<div class="pan"><div class="row sp mb10"><h3>${T.t==='tpl'?(T.i<0?'Neue Vorlage':'Vorlage bearbeiten'):'Besetzung bearbeiten'}</h3><select id="beTpl" class="wa" aria-label="Vorlage laden"><option value="">Vorlage laden …</option>${tpls().map((t,i)=>`<option value="${i}">${esc(t.n)}</option>`).join('')}<option value="empty">Leer</option></select></div>
 ${T.t==='tpl'?`<label class="mb10">Name der Vorlage<input id="beTn" value="${esc(T.n||'')}" placeholder="z. B. Harmonie"></label>`:''}
 <p class="mu mb10">Für die Brass-Band-Stimmen gibt es eine eingebaute Erkennung (deutsch und englisch). Für eigene Stimmen Suchwörter angeben, wie sie auf den Noten stehen, durch Komma getrennt. Die Zahl ist die Standardanzahl beim Drucken.</p>
 ${e.map((g,gi)=>`<div class="beg"><div class="row nw"><input data-bg="${gi}" value="${esc(g.g)}" class="f2" aria-label="Name des Registers" placeholder="Name des Registers">${mv('g',gi)}<button class="mini del" data-a="beDel" data-v="g,${gi}" title="Register löschen" aria-label="Register löschen">${IC.del}</button></div>
  ${g.v.map((v,vi)=>`<div class="bev"><input data-bn="${gi},${vi}" value="${esc(v.n)}" aria-label="Name der Stimme" placeholder="Name der Stimme"><input data-bw="${gi},${vi}" value="${esc((v.w||[]).join(', '))}" placeholder="${BN[v.k]?'Weitere Suchwörter (optional)':'Suchwörter, z. B. ALPHORN'}" aria-label="Suchwörter für ${esc(v.n)}"><input type="number" min="0" max="30" data-bc="${gi},${vi}" value="${v.c!=null?v.c:1}" title="Standardanzahl beim Drucken" aria-label="Standardanzahl beim Drucken für ${esc(v.n)}"><span class="row nw">${mv('v',gi+','+vi)}<button class="mini del" data-a="beDel" data-v="v,${gi},${vi}" title="Stimme entfernen" aria-label="Stimme entfernen">${IC.rm}</button></span></div>`).join('')}
  <button class="b sm mt8" data-a="beAddV" data-v="${gi}">Stimme hinzufügen</button></div>`).join('')}
 <div class="row sp mt"><button class="b" data-a="beAddG">Register hinzufügen</button><div class="row"><button class="b" data-a="beCancel">Abbrechen</button><button class="b p" data-a="beSave">Speichern</button></div></div></div>`}
document.addEventListener('input',e=>{const t=e.target,b=S.be;if(!b)return;
 if(t.id==='beTn'&&S.beT)S.beT.n=t.value;
 else if(t.dataset.bg!=null)b[+t.dataset.bg].g=t.value;
 else if(t.dataset.bn!=null){const[g,v]=t.dataset.bn.split(',').map(Number);b[g].v[v].n=t.value}
 else if(t.dataset.bc!=null){const[g,v]=t.dataset.bc.split(',').map(Number);b[g].v[v].c=Math.max(0,Math.min(30,+t.value||0))}
 else if(t.dataset.bw!=null){const[g,v]=t.dataset.bw.split(',').map(Number);b[g].v[v].w=t.value.split(',').map(w=>w.trim()).filter(Boolean)}});
document.addEventListener('change',async e=>{if(e.target.id!=='beTpl'||!S.be)return;const v=e.target.value;e.target.value='';if(!v)return;const t=v==='empty'?null:tpls()[+v];
 if(!await sure('Vorlage laden?',`Die Stimmen in der Bearbeitung werden durch ${t?`die Vorlage «${esc(t.n)}»`:'eine leere Besetzung'} ersetzt. Gespeichert wird erst mit «Speichern».`,'Vorlage laden'))return;
 S.be=t?clone(t.bes):[];render()});
Object.assign(A,{
 beEdit(){S.be=clone(bes());S.beT={t:'bes'};be0();render()},
 async beCancel(){if(!await discard())return;S.be=S.beT=null;render()},
 beAddG(){S.be.push({g:'',v:[]});render();const i=document.querySelectorAll('[data-bg]');if(i.length)i[i.length-1].focus()},
 beAddV(gi){const k='u'+Date.now().toString(36);S.be[+gi].v.push({k,n:'',w:[],c:1});render();const i=document.querySelector(`[data-bn="${gi},${S.be[+gi].v.length-1}"]`);if(i)i.focus()},
 beMove(v){const[t,...n]=v.split(','),q=n.map(Number),d=q.pop(),l=t==='g'?S.be:S.be[q[0]].v,i=t==='g'?q[0]:q[1],j=i+d;if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];render()},
 async beDel(v){const p=v.split(','),inBes=!S.beT||S.beT.t==='bes';
  if(p[0]==='g'){const g=S.be[+p[1]],n=inBes?g.v.reduce((a,x)=>a+beUse(x.k),0):0;if((g.v.length||n)&&!await sure('Register löschen?',`«${esc(g.g||'Ohne Name')}» wird mit ${pl(g.v.length,'Stimme','Stimmen')} entfernt.${n?` Diese Stimmen sind bei ${pl(n,'Stück','Stücken')} zugeteilt; dort bleibt die Zuteilung erhalten, die Stimmen gelten aber nicht mehr als Teil der Besetzung.`:''}`,'Löschen'))return;S.be.splice(+p[1],1)}
  else{const x=S.be[+p[1]].v[+p[2]],n=inBes?beUse(x.k):0;if(n&&!await sure('Stimme entfernen?',`«${esc(x.n)}» ist bei ${pl(n,'Stück','Stücken')} zugeteilt. Dort bleibt die Zuteilung erhalten, die Stimme wird aber nicht mehr erkannt und nicht mehr als fehlend angezeigt.`,'Entfernen'))return;S.be[+p[1]].v.splice(+p[2],1)}
  render()},
 beSave(){const b=S.be,T=S.beT||{t:'bes'};if(b.some(g=>!g.g.trim()))return toast('Bitte jedem Register einen Namen geben',1);if(b.some(g=>g.v.some(v=>!v.n.trim())))return toast('Bitte jeder Stimme einen Namen geben',1);
  b.forEach(g=>{g.g=g.g.trim();g.v.forEach(v=>{v.n=v.n.trim();if(!v.w||!v.w.length)delete v.w})});
  if(T.t==='tpl'){const n=(T.n||'').trim();if(!n)return toast('Bitte der Vorlage einen Namen geben',1);const l=clone(tpls());if(l.some((t,i)=>i!==T.i&&t.n.toLowerCase()===n.toLowerCase()))return toast('Eine Vorlage mit diesem Namen gibt es schon',1);
   if(T.i<0)l.push({n,bes:b});else l[T.i]={n,bes:b};lgE(setCfg({tpl:l}),'Vorlagen für die Besetzung',`«${n}» `+(T.i<0?'angelegt':'geändert'));S.be=S.beT=null;render();return toast('Vorlage gespeichert')}
  lgE(setCfg({bes:b}),'Besetzung','Geändert');S.be=S.beT=null;render();toast('Besetzung gespeichert')},
 tplNew(){S.be=[];S.beT={t:'tpl',i:-1,n:''};be0();render();const i=$('#beTn');if(i)i.focus()},
 tplFromBes(){S.be=clone(bes());S.beT={t:'tpl',i:-1,n:''};be0();render();const i=$('#beTn');if(i)i.focus()},
 tplEdit(i){const t=tpls()[+i];S.be=clone(t.bes);S.beT={t:'tpl',i:+i,n:t.n};be0();render()},
 async tplDel(i){const t=tpls()[+i];if(!await sure('Vorlage löschen?',`Die Vorlage «${esc(t.n)}» wird für alle gelöscht. Die aktuelle Besetzung bleibt unverändert.`,'Löschen'))return;const l=clone(tpls());l.splice(+i,1);lgE(setCfg({tpl:l}),'Vorlagen für die Besetzung',`«${t.n}» gelöscht`);render();toast('Vorlage gelöscht')},
 async tplUse(i){const t=tpls()[+i];if(!await sure('Vorlage übernehmen?',`Die Besetzung wird durch die Vorlage «${esc(t.n)}» ersetzt (${pl(nV(t.bes),'Stimme','Stimmen')}). Bereits erkannte Stimmen bei den Stücken bleiben erhalten.`,'Übernehmen'))return;lgE(setCfg({bes:clone(t.bes)}),'Besetzung',`Vorlage «${t.n}» übernommen`);render();toast('Besetzung übernommen')},
 lrnDel(k){const L={...learned()};delete L[k];lgE(setCfg({learn:L}),'Stimmen-Erkennung',`Gelernte Beschriftung «${k}» vergessen`);render()},
 async lrnClr(){if(!await sure('Alles Gelernte vergessen?','Die Stimmen-Erkennung arbeitet danach wieder nur mit der eingebauten Erkennung und den Suchwörtern.','Vergessen'))return;lgE(setCfg({learn:{}}),'Stimmen-Erkennung','Alles Gelernte vergessen');render()},
});
