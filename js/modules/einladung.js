// Modul Einladung: Link für weitere Verwalter. Er öffnet die App und verbindet nach der Anmeldung gleich dieses Archiv.
// Aufbau: <App-Adresse>#archiv=<Freigabelink des Archivordners>. Der Teil nach # geht nicht an den Webserver. Zugriff gibt allein
// die Freigabe in OneDrive. cfg.inv = Freigabelink für die Einladung (sonst der Link, mit dem dieser Browser verbunden ist).
const INVK=LOCK+'_inv';
// nur Freigabelinks von OneDrive und SharePoint annehmen
const invOk=v=>{try{const u=new URL(v);return u.protocol==='https:'&&/^(1drv\.ms|onedrive\.live\.com|[a-z0-9-]+\.sharepoint\.com)$/i.test(u.hostname)}catch{return false}};
const invGet=()=>{try{return sessionStorage.getItem(INVK)||''}catch{return''}};
const invDone=()=>{try{sessionStorage.removeItem(INVK)}catch{}};
// Einladung aus der Adresse merken (bleibt über die Microsoft-Anmeldung hinweg in diesem Tab) und aus der Adresszeile entfernen
(()=>{const h=location.hash.match(/^#archiv=(.+)$/);if(!h)return;let v='';try{v=decodeURIComponent(h[1])}catch{}
 history.replaceState(null,'',location.pathname+location.search);if(invOk(v))try{sessionStorage.setItem(INVK,v)}catch{}})();
// Einladung in einem Tab geöffnet, in dem die App schon läuft
window.addEventListener('hashchange',()=>{if(/^#archiv=/.test(location.hash))location.reload()});
// Beim Start nach der Anmeldung: liefert den Freigabelink zum Verbinden oder '' (keine Einladung, gleicher Ordner oder abgelehnt)
async function invStart(loc){const v=invGet();if(!v||v===loc){invDone();return''}if(!loc)return v;
 let a=null,b=null;try{a=await rootFrom(loc)}catch{}try{b=await rootFrom(v)}catch{}
 if(a&&b&&sameDir(a,b)){invDone();return''}
 if(await ask('Anderes Archiv verbinden?',`Die Einladung führt zu ${b?`«${esc(b.name)}»`:'einem anderen Ordner'}. Dieser Browser ist mit ${a?`«${esc(a.name)}»`:'einem anderen Ordner'} verbunden.`,[[false,'Beim bisherigen bleiben'],[true,'Neues verbinden','p']]))return v;
 invDone();return''}
// Texte der Anmeldeseite, solange eine Einladung offen ist
const invMsg=()=>invGet()?(acct?'':'Du bist eingeladen, das Notenarchiv mitzuverwalten. Melde dich mit dem Microsoft-Konto an, für das der Ordner freigegeben ist. Danach ist das Archiv gleich verbunden.'):'';
const invErr=e=>invGet()&&(e.status===403||e.status===404)?`Das Konto ${esc(acct&&acct.username||'')} hat keinen Zugriff auf das Archiv. Bitte die Person, die dich eingeladen hat, den Ordner für diese Adresse freizugeben, oder melde dich ab und mit einem anderen Konto an.`:'';

/* ---------- Bereich in den Einstellungen ---------- */
const invSrc=()=>{const v=(S.M.cfg&&S.M.cfg.inv)||'',l=localStorage.getItem(LOCK)||'';return v||(invOk(l)?l:'')};
const invUrl=()=>location.origin+location.pathname.replace(/index\.html$/,'')+'#archiv='+encodeURIComponent(invSrc());
// Führt der Freigabelink zu diesem Archiv, und für wen gilt er? In einem kopierten Archiv (z. B. als Testordner) zeigt cfg.inv noch
// auf das Original. S.invI = {u, s: 'anonymous'|'users'|'organization'|'', t: 'edit'|'view'|'', f: Name des falschen Ordners}; '' = unbekannt
async function invCheck(u){if(invCheck.run===u)return;invCheck.run=u;const o={u,r:S.root.id,s:'',t:'',f:''};try{const r=await rootFrom(u);if(!sameDir(r,S.root))o.f=r.name||'einem anderen Ordner'}catch{}
 try{const j=await gf(`/shares/${shareId(u)}/permission`),l=j&&j.link||{};o.s=l.scope||'';o.t=l.type||''}catch{}
 invCheck.run='';S.invI=o;if(S.view==='settings')render()}
function invPan(){const u=invSrc(),i=u&&S.invI&&S.invI.u===u&&S.invI.r===S.root.id?S.invI:null;if(u&&!i)invCheck(u);
 const w=!u?'':!i?'<p class="mu mb10">Freigabelink wird geprüft …</p>':i.f?`<div class="warn"><b>Der hinterlegte Freigabelink führt zu einem anderen Ordner («${esc(i.f)}»).</b> Das passiert, wenn das Archiv kopiert wurde. Bitte den Freigabelink dieses Ordners hinterlegen.</div>`:i.t==='view'?'<div class="warn">Mit diesem Freigabelink kann man nur ansehen. Verwalter brauchen «Kann bearbeiten».</div>'
  :i.s==='anonymous'?'<div class="warn"><b>Dieser Freigabelink ist offen:</b> Wer ihn bekommt, kann das ganze Archiv ändern. Sicherer ist in OneDrive «Nur hinzugefügte Personen».</div>'
  :i.s==='users'?'<p class="mb10"><b class="isok">✓ Geschützt.</b> Nur Personen, die du in OneDrive hinzugefügt hast, kommen hinein.</p>'
  :i.s==='organization'?'<p class="mu mb10">Der Freigabelink gilt für alle in deiner Organisation.</p>'
  :'<p class="mu mb10">Die App konnte nicht feststellen, für wen der Freigabelink gilt. Bitte in OneDrive prüfen, am besten «Nur hinzugefügte Personen».</p>';
 return`<div class="pan"><h3>Verwalter einladen ${scope(1)}</h3><p class="mu mb10">Der Einladungslink öffnet die App und verbindet nach der Anmeldung gleich dieses Archiv. Nur an Verwalter schicken, Mitglieder bekommen den Link zur Mitgliederseite.</p>${w}
 ${i&&!i.f?`<div class="it"><span>Einladungslink<small>${i.s==='anonymous'?'Funktioniert für jedes Microsoft-Konto, das diesen Link bekommt.':'Den Ordner vorher in OneDrive für die Adresse der Person freigeben.'}</small></span><button class="b sm" data-a="invCopy">Link kopieren</button></div>`:''}
 <div class="it"><span>Freigabelink des Archivordners<small>${u?esc(u.replace(/^https:\/\//,'').slice(0,42))+'…':'Noch nicht hinterlegt'}</small></span><button class="b sm" data-a="invDlg">${u?'Ändern':'Hinterlegen'}</button></div></div>`}
Object.assign(A,{
 async invCopy(){const i=S.invI;if(i&&i.u===invSrc()&&i.s==='anonymous'&&!await ask('Offenen Link weitergeben?','Wer diesen Einladungslink bekommt, auch durch Weiterleiten, kann das ganze Archiv ändern.',[[false,'Abbrechen'],[true,'Trotzdem kopieren','p']]))return;
  try{await navigator.clipboard.writeText(invUrl());toast('Einladungslink kopiert')}catch{toast('Kopieren nicht möglich. Link: '+invUrl(),1)}},
 invDlg(){const d=$('#dlg');d.className='';d.innerHTML=`<h2>Freigabelink hinterlegen</h2><ol class="mu inl"><li>In OneDrive beim Archivordner auf <b>Freigeben</b> (oder «Teilen») tippen.</li><li>In den Link-Einstellungen <b>Nur hinzugefügte Personen</b> (früher «Bestimmte Personen») und <b>Kann bearbeiten</b> wählen.</li><li>Die Microsoft-Adressen der Verwalter hinzufügen.</li><li>Den Link kopieren und hier einfügen.</li></ol>
  <label>Freigabelink<input id="inv_v" value="${esc(invSrc())}" placeholder="https://1drv.ms/…" autocomplete="off"></label><div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="invSave">Speichern</button></div>`;d.showModal();$('#inv_v').focus()},
 async invSave(){const v=$('#inv_v').value.trim();if(!invOk(v))return toast('Bitte einen Freigabelink von OneDrive oder SharePoint einfügen',1);
  const r=await work('Link wird geprüft …',()=>rootFrom(v));if(!sameDir(r,S.root))return toast(`Der Link führt zu «${r.name}», nicht zu diesem Archiv`,1);
  S.invI=null;lgE(setCfg({inv:v}),'Verwalter einladen','Freigabelink des Archivordners geändert');$('#dlg').close();render();toast('Freigabelink gespeichert')},
});
SAFE.add('invCopy');
