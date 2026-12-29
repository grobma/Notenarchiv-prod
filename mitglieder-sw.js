// Mitgliederseite ohne Internet: hält die Dateien der Seite im Browser bereit. Wird erst eingerichtet, wenn jemand seine Noten
// auf dem Gerät speichert (js/mitglieder-offline.js), und nur für mitglieder.html, nie für die Verwalter-App.
// Mit Internet kommt immer die neuste Fassung aus dem Netz. Die Noten selbst liegen nicht hier, sondern in IndexedDB.
const DIR=new URL('./',self.location).pathname,CN='na-mg'+DIR,PAGE='mitglieder.html',
 FILES=[PAGE,'mitglieder.webmanifest','css/app.css','js/core/config.js','js/core/hilfe-suche.js','js/core/hilfe-video.js','js/mitglieder.js','js/mitglieder-offline.js','js/mitglieder-ton.js','js/mitglieder-hilfe.js','lib/pdf.min.js','lib/pdf.worker.min.js'];
const keyOf=u=>{const p=u.origin===self.location.origin&&u.pathname.startsWith(DIR)?u.pathname.slice(DIR.length):'';return FILES.includes(p)?p:''};
const hit=async k=>(await caches.open(CN)).match(DIR+k);
const off=new Set();   // Fenster, deren Seite aus dem Speicher kam: der Rest dann auch, damit nie zwei Fassungen gemischt werden
addEventListener('install',()=>self.skipWaiting());
addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
// alle Dateien frisch holen und erst ablegen, wenn alle da sind
async function fill(){const rs=await Promise.all(FILES.map(async f=>{const r=await fetch(DIR+f,{cache:'no-cache'});if(!r.ok)throw new Error(f+' '+r.status);return[f,new Response(await r.blob(),{headers:{'Content-Type':r.headers.get('Content-Type')||''}})]}));
 const c=await caches.open(CN);await Promise.all(rs.map(([f,r])=>c.put(DIR+f,r)))}
addEventListener('message',e=>{if(e.data!=='fill')return;const p=e.ports[0];e.waitUntil(fill().then(()=>p&&p.postMessage({ok:1}),x=>p&&p.postMessage({err:String(x&&x.message||x)})))});
// Seite: aus dem Netz, nach 4 Sekunden ohne Antwort (schwaches WLAN) oder ohne Verbindung aus dem Speicher
async function page(e){const net=fetch(e.request).then(r=>r.ok?r:Promise.reject(r)),h=await hit(PAGE);if(!h)return fetch(e.request);
 return Promise.race([net,new Promise((_,no)=>setTimeout(()=>no(0),4000))]).catch(()=>{off.add(e.resultingClientId);return h})}
addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const k=keyOf(new URL(e.request.url));if(!k)return;
 if(e.request.mode==='navigate')return e.respondWith(page(e));
 if(k.startsWith('lib/')||off.has(e.clientId))return e.respondWith(hit(k).then(h=>h||fetch(e.request)));
 e.respondWith(fetch(e.request).catch(async x=>{const h=await hit(k);if(h)return h;throw x}))});
