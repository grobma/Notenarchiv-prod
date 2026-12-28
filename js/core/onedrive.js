// Anmeldung (MSAL) und OneDrive-Zugriff über Microsoft Graph, Ordner verbinden
const G='https://graph.microsoft.com/v1.0',SC=['Files.ReadWrite.All','User.Read'];let msalApp,acct;
// Fehler ohne Antwort von OneDrive (kein Internet): net=1. msg(Status) übersetzt die Antworten von OneDrive in verständliche Meldungen
const netE=()=>Object.assign(new Error('Keine Verbindung zu OneDrive. Bitte die Internetverbindung prüfen und nochmals versuchen.'),{net:1});
const msgOf=s=>({401:'Die Anmeldung ist abgelaufen. Bitte die Seite neu laden',403:'Keine Berechtigung für diese Änderung',404:'Nicht gefunden',409:'Es gibt dort schon eine Datei oder einen Ordner mit diesem Namen',423:'Die Datei oder der Ordner ist gerade gesperrt, zum Beispiel weil jemand ein PDF daraus offen hat. Bitte schliessen und nochmals versuchen',429:'OneDrive ist gerade überlastet. Bitte in einer Minute nochmals versuchen',507:'Der Speicherplatz in OneDrive ist voll'}[s]||(s>=500?`OneDrive hat gerade eine Störung (Fehler ${s}). Bitte in ein paar Minuten nochmals versuchen`:`OneDrive konnte das nicht ausführen (Fehler ${s})`));
async function tok(){const r={scopes:SC,account:acct};try{return(await msalApp.acquireTokenSilent(r)).accessToken}catch(e){if(!navigator.onLine||/network|post_request_failed|endpoints_resolution/i.test(e&&e.errorCode||''))throw netE();return reAuth(r)}}
// Anmeldung abgelaufen: ohne offene Eingaben über die Anmeldeseite, sonst in einem eigenen Fenster, damit nichts verloren geht
async function reAuth(r){if(typeof unsaved!=='function'||!unsaved()){await msalApp.acquireTokenRedirect(r);throw new Error('Anmeldung wird erneuert …')}
 if(!reAuth.p)reAuth.p=(async()=>{const no=()=>Object.assign(new Error('Die Anmeldung ist abgelaufen, das ist noch nicht gespeichert.'),{auth:1});
  try{if(!await ask('Anmeldung abgelaufen','Bitte melde dich neu an. Was du eingegeben hast, bleibt erhalten.',[[false,'Abbrechen'],[true,'Neu anmelden','p']]))throw no();try{return(await msalApp.acquireTokenPopup(r)).accessToken}catch{throw no()}}finally{reAuth.p=null}})();
 return reAuth.p}
async function gf(path,o={},raw){const h=async()=>({Authorization:'Bearer '+await tok(),...(o.headers||{})});let r;for(let t=0;;t++){const hd=await h();try{r=await fetch(path.startsWith('http')?path:G+path,{...o,headers:hd})}catch(e){if(e.name==='AbortError')throw e;throw netE()}if((r.status===429||r.status===503)&&t<4){await new Promise(k=>setTimeout(k,(+r.headers.get('Retry-After')||2)*1000));continue}break}
 if(!r.ok){const e=new Error(msgOf(r.status));console.warn('OneDrive',r.status,(await r.text().catch(()=>'')).slice(0,300));e.status=r.status;throw e}return raw?r:r.status===204?null:r.json()}
const JH={'Content-Type':'application/json'},wrap=(c,d,p)=>{const r=c.remoteItem&&!c.folder?c.remoteItem:null,f=c.folder||(r&&r.folder);const o=f?new GD((r&&r.parentReference&&r.parentReference.driveId)||d,r?r.id:c.id,c.name,p):new GF(d,c.id,c.name,p,c.lastModifiedDateTime&&Date.parse(c.lastModifiedDateTime));o.web=c.webUrl||'';o.tag=c.cTag||c.eTag||'';return o};
async function up(d,pid,name,b,cb){const base=`/drives/${d}/items/${pid}:/${encodeURIComponent(name)}:`;if(b.size<4e6){const j=await gf(base+'/content',{method:'PUT',body:b,headers:{'Content-Type':'application/octet-stream'}});if(cb)cb(1);return j}
 const u=await gf(base+'/createUploadSession',{method:'POST',headers:JH,body:JSON.stringify({item:{'@microsoft.graph.conflictBehavior':'replace'}})}),C=3276800;let last=null;for(let o=0;o<b.size;o+=C){const e=Math.min(o+C,b.size),r=await fetch(u.uploadUrl,{method:'PUT',headers:{'Content-Range':`bytes ${o}-${e-1}/${b.size}`},body:b.slice(o,e)}).catch(()=>{throw netE()});if(!r.ok&&r.status!==202)throw Object.assign(new Error(`«${name}» konnte nicht hochgeladen werden. `+msgOf(r.status)),{status:r.status});if(r.status!==202)last=await r.json().catch(()=>null);if(cb)cb(e/b.size)}return last}
class GD{constructor(d,i,n,p){this.drive=d;this.id=i;this.name=n;this.parent=p;this.kind='directory'}
 base(){return`/drives/${this.drive}/items/${this.id}`}
 async*entries(){let u=this.base()+'/children?$top=999&$select=id,name,folder,remoteItem,webUrl,lastModifiedDateTime';while(u){const j=await gf(u);for(const c of j.value)yield[c.name,wrap(c,this.drive,this)];u=j['@odata.nextLink']}}
 async child(n){try{return wrap(await gf(`${this.base()}:/${encodeURIComponent(n)}`),this.drive,this)}catch(e){if(e.status===404)throw new DOMException('Nicht gefunden','NotFoundError');throw e}}
 async getDirectoryHandle(n,o){try{const c=await this.child(n);if(c.kind==='directory')return c;throw new DOMException('Typ','TypeMismatchError')}catch(e){if(e.name==='NotFoundError'&&o&&o.create)return wrap(await gf(this.base()+'/children',{method:'POST',headers:JH,body:JSON.stringify({name:n,folder:{},'@microsoft.graph.conflictBehavior':'fail'})}),this.drive,this);throw e}}
 async getFileHandle(n,o){try{const c=await this.child(n);if(c.kind==='file')return c;throw new DOMException('Typ','TypeMismatchError')}catch(e){if(e.name==='NotFoundError'&&o&&o.create)return new GF(this.drive,null,n,this);throw e}}
 async removeEntry(n){const c=await this.child(n);await gf(`/drives/${this.drive}/items/${c.id}`,{method:'DELETE'})}
 async move(p,n){await gf(this.base(),{method:'PATCH',headers:JH,body:JSON.stringify({name:n,parentReference:{id:p.id}})});this.name=n;this.parent=p;this.web='';return this}
 async rename(n){if(this.name===n)return this;try{await gf(this.base(),{method:'PATCH',headers:JH,body:JSON.stringify({name:n})})}catch(e){e.message=`«${this.name}» → «${n}»: `+e.message;throw e}this.name=n;this.web='';return this}
 // schon weg (404) gilt als gelöscht
 async del(){try{await gf(this.base(),{method:'DELETE'})}catch(e){if(e.status!==404)throw e}}
 // Ordner auf dem OneDrive-Server kopieren (läuft im Hintergrund bei OneDrive, Fortschritt über die Monitor-Adresse)
 async copyTo(p,n,cb){const r=await gf(this.base()+'/copy',{method:'POST',headers:JH,body:JSON.stringify({parentReference:{driveId:p.drive,id:p.id},name:n})},1),t0=Date.now();let loc=r.headers.get('Location'),src=loc?null:await gf(this.base()+'?$select=folder');
  for(;;){await new Promise(o=>setTimeout(o,1000));if(Date.now()-t0>6e5)throw new Error('Das Kopieren auf OneDrive dauert ungewöhnlich lange');
   if(loc){let j;try{j=await(await fetch(loc)).json()}catch{loc=null;src=await gf(this.base()+'?$select=folder');continue}if(cb&&j.percentageComplete!=null)cb(j.percentageComplete/100);if(j.status==='completed'&&j.resourceId)return new GD(p.drive,j.resourceId,n,p);if(j.status==='failed')throw new Error('OneDrive konnte den Ordner nicht kopieren')}
   else{try{const c=await p.child(n);if(c.kind==='directory'){const b=await gf(c.base()+'?$select=folder');if(b.folder&&src.folder&&b.folder.childCount>=src.folder.childCount)return c}}catch(e){if(e.name!=='NotFoundError')throw e}}}}}
class GF{constructor(d,i,n,p,m){this.drive=d;this.id=i;this.name=n;this.parent=p;this.mod=m;this.kind='file'}
 async getFile(){const b=await(await gf(`/drives/${this.drive}/items/${this.id}/content`,{},1)).blob();return new File([b],this.name,{lastModified:this.mod||Date.now(),type:/\.pdf$/i.test(this.name)?'application/pdf':b.type})}
 async move(p,n){await gf(`/drives/${this.drive}/items/${this.id}`,{method:'PATCH',headers:JH,body:JSON.stringify({name:n||this.name,parentReference:{id:p.id}})});this.parent=p}
 async del(){try{await gf(`/drives/${this.drive}/items/${this.id}`,{method:'DELETE'})}catch(e){if(e.status!==404)throw e}}
 async createWritable(){const f=this;let buf;return{async write(d){buf=d instanceof Blob?d:new Blob([d])},async close(){const j=await up(f.drive,f.parent.id,f.name,buf||new Blob([]),f.cb);if(j&&j.id){f.id=j.id;f.mod=Date.now()}}}}}
// Freigabelink als Kennung für /shares
const shareId=v=>'u!'+btoa(unescape(encodeURIComponent(v))).replace(/=+$/,'').replace(/\//g,'_').replace(/\+/g,'-');
const sameDir=(a,b)=>a.id===b.id&&String(a.drive).toLowerCase()===String(b.drive).toLowerCase();
// neu=1 (Verbinden): Freigabelink einlösen, wie wenn man ihn im Browser öffnet. Ohne das gibt ein allgemeiner Link («Jeder mit dem Link»)
// dem angemeldeten Konto keinen dauerhaften Zugriff auf den Ordner. Beim blossen Prüfen eines Links nicht einlösen.
async function rootFrom(v,neu){v=(v||'').trim();if(/^https?:/i.test(v)){const it=await gf(`/shares/${shareId(v)}/driveItem?$select=id,name,parentReference`,neu?{headers:{Prefer:'redeemSharingLink'}}:{});return new GD(it.parentReference.driveId,it.id,it.name,null)}
 const dr=(await gf('/me/drive?$select=id')).id,pth=v.replace(/^\/|\/$/g,''),it=await gf('/me/drive/root'+(pth?':/'+pth.split('/').map(encodeURIComponent).join('/'):'')+'?$select=id,name');return new GD(dr,it.id,it.name||'OneDrive',null)}
// Lesbarer Ort eines Ordners: «OneDrive von …» bzw. «SharePoint …» und Pfad «Noten › Archiv»
async function rootPath(r){const it=await gf(`/drives/${r.drive}/items/${r.id}?$select=name,parentReference,webUrl`);let parts=[];const pp=(it.parentReference&&it.parentReference.path)||'';
 if(pp.includes('root:'))parts=decodeURIComponent(pp.split('root:')[1]).split('/').filter(Boolean);else if(it.webUrl){try{const u=decodeURIComponent(new URL(it.webUrl).pathname),k=u.search(/\/(Documents|Freigegebene Dokumente|Shared Documents|Dokumente)\//);if(k>=0)parts=u.slice(k+1).split('/').slice(1,-1).filter(Boolean)}catch{}}
 let where='OneDrive';try{const d=await gf(`/drives/${r.drive}?$select=owner,driveType`),o=d.owner&&(d.owner.user||d.owner.group||d.owner.application||{}).displayName;where=d.driveType==='documentLibrary'?'SharePoint'+(o?' '+o:''):'OneDrive'+(o?' von '+o:'')}catch{}
 return{where,path:[...parts,it.name].join(' › ')}}
// Testumgebung: ist r derselbe Ordner wie in der Produktion (in diesem Browser verbunden)? Unbekannt zählt als nein.
async function isProd(r){const p=DEV&&localStorage.getItem(LOCP);if(!p)return false;try{const q=await rootFrom(p);return sameDir(q,r)}catch{return false}}
async function linkTo(v,neu){try{$('#app').innerHTML='<div class="gate"><img src="'+ICON+'" width="72" height="72" alt="" class="gico"><h1>Notenarchiv</h1><p id="pbt">Verbinde mit OneDrive …</p><div class="pb"><i id="pbi"></i></div></div>';prog('Verbinde mit OneDrive …',.01);const r=await rootFrom(v,1),echt=await isProd(r);
 if(echt&&neu&&!await sure('Wirklich den Produktions-Ordner verbinden?',`«${esc(r.name)}» ist der Ordner, den die Produktion verwendet. Änderungen in der Testumgebung würden das echte Archiv verändern.`,'Trotzdem verbinden'))return gate();
 S.echt=echt;localStorage.setItem(LOCK,v);invDone();await openRoot(r)}catch(e){gate(invErr(e)||'Verbindung fehlgeschlagen: '+esc(e.message))}}
