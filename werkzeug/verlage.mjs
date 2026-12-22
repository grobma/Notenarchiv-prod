// Verlagssuche für «Angaben suchen». Läuft bei GitHub (Workflow verlage.yml im Repository der Mitglieder-Linkliste), weil die
// Verlage keine Zugriffe aus einer fremden Webseite erlauben. Sucht ein Stück bei den Verlagen und legt das Ergebnis als
// verlage/<ID>.json in dasselbe Repository; die App (online.js) wartet darauf.
// Pro Verlag wenige Anfragen mit Pause. Verlage, die in robots.txt keine automatische Suche wollen (Musikverlag Frank, Lake Music,
// Sheet Music Plus), werden nicht abgefragt; Noten von Frank und Lake führt auch brassband.co.uk.
// Aufruf: T=Titel C=Komponist ID=… REPO=besitzer/name GH=Token node verlage.mjs   (ohne GH: Ergebnis nur anzeigen)
import{pathToFileURL}from'node:url';

const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',pound:'£',euro:'€',auml:'ä',ouml:'ö',uuml:'ü',Auml:'Ä',Ouml:'Ö',Uuml:'Ü',szlig:'ß',eacute:'é',egrave:'è',agrave:'à',ccedil:'ç'};
export const txt=h=>String(h).replace(/<[^>]*>/g,' ').replace(/&(#x?[\da-f]+|\w+);/gi,(a,k)=>k[0]==='#'?String.fromCodePoint(/^#x/i.test(k)?parseInt(k.slice(2),16):+k.slice(1)):ENT[k]??a).replace(/\s+/g,' ').trim();
const plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss');
const words=s=>plain(s).split(/[^a-z0-9]+/).filter(Boolean);
const bare=t=>String(t||'').replace(/\([^)]*\)|\[[^\]]*\]/g,' ').replace(/\s+/g,' ').trim();
export function sim(a,b){const A=words(bare(a)),B=words(bare(b));if(!A.length||!B.length)return 0;if(A.join('')===B.join(''))return 1;const n=A.filter(w=>{const i=B.indexOf(w);if(i<0)return false;B[i]='';return true}).length;return n/Math.max(A.length,B.length)}
const pause=ms=>new Promise(o=>setTimeout(o,ms));
async function get(u,o={}){const r=await fetch(u,{...o,signal:AbortSignal.timeout(20000),headers:{'User-Agent':'Notenarchiv/1.0 (Notenverwaltung eines Musikvereins)',...(o.headers||{})}});if(!r.ok)throw new Error('HTTP '+r.status);return new TextDecoder(/8859|1252/.test(r.headers.get('content-type')||'')?'windows-1252':'utf-8').decode(await r.arrayBuffer())}
// «Morricone, Ennio» → «Ennio Morricone»
export const name=s=>{const t=txt(s).replace(/^(?:arr\.?|arranged by)\s+/i,''),q=t.match(/^([^,\/&]+),\s*([^,\/&]+)$/);return(q?q[2]+' '+q[1]:t).trim()};
// Dauer in Sekunden aus einer Beschreibung: «Duration: 4:15», «Duration: 3.40mins»
export const dur=t=>{const q=String(t).match(/(?:duration|playing time|dauer)\s*[:.]?\s*(?:ca?\.|approx\.?)?\s*(\d{1,2})(?:\s*[:.'’]\s*(\d{2}))?(?!\d)/i),s=q?+q[1]*60+(+q[2]||0):0;return s>=30&&s<=5400&&(+(q[2]||0))<60?s:0};
const lev=t=>(String(t).match(/(?:grade|difficulty|level)\s*[:.]?\s*((?:very |medium[ -]?)?(?:easy|medium|difficult|advanced|hard|\d(?:[.,]\d)?))/i)||String(t).match(/\b((?:very |medium[ -]?)?(?:easy|medium|difficult))\s+difficulty/i)||[])[1]||'';

// Obrasso: Suche, danach die Produktseiten der passenden Titel (mit Schwierigkeit, Dauer und Genre)
export const obrassoList=h=>[...new Map([...h.matchAll(/href="(\/en\/sheet-music\/([a-z-]+)\/(?:[a-z]*\d+[a-z]*-)?([^"~]+)~p\d+)"/g)].map(q=>[q[1],{u:q[1],k:q[2],t:q[3].replace(/-/g,' ')}])).values()];
export function obrassoPage(h,k){const f=l=>txt((h.match(new RegExp('<div[^>]*>\\s*'+l+'\\s*</div>\\s*<(div|h\\d)[^>]*>([\\s\\S]*?)</\\1>','i'))||[])[2]||''),t=txt((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)||[])[1]||'').replace(/,?\s*Sheet Music for.*$/i,''),d=f('Duration').match(/^(?:(\d+):)?(\d+):(\d{2})$/);
 return{s:'Obrasso',t,c:f('Composer'),a:f('Arranger'),g:f('Genre'),d:f('Level'),du:d?(+d[1]||0)*3600+ +d[2]*60+ +d[3]:0,b:/brass-band/.test(k)?'Brass Band':/concert-band/.test(k)?'Concert Band':''}}
async function obrasso(t){const B='https://www.obrasso.ch',rk=k=>/^brass-band/.test(k)?0:/brass-band/.test(k)?1:/concert-band/.test(k)?2:9;
 const h=await get(B+'/en/search?q='+encodeURIComponent(t)).catch(e=>{if(e.message==='HTTP 404')return'';throw e});   // 404 = nichts gefunden
 const l=obrassoList(h).filter(x=>sim(x.t,t)>=.8&&rk(x.k)<9).sort((a,b)=>rk(a.k)-rk(b.k)).slice(0,5),o=[];
 for(const x of l){await pause(500);const r=obrassoPage(await get(B+x.u),x.k);o.push({...r,t:r.t||x.t,u:B+x.u})}return o}

// brassband.co.uk (Händler mit vielen Verlagen): «Titel - Komponist - Arrangeur» und Beschreibung in der Trefferliste
export function brassbandList(h){return[...h.matchAll(/<h3>\s*<a href="([^"]+)">([\s\S]*?)<\/a>\s*<\/h3>\s*(?:<p>([\s\S]*?)<\/p>)?/g)].map(([,u,a,p])=>{const n=txt(a),de=txt(p||''),s=n.split(/\s+-\s+/).map(q=>q.trim()).filter(q=>q&&!/^(?:brass band|score|parts?|set)\b/i.test(q));
  let[t,c,ar]=s;const q=n.match(/^(.+?) by (.+?) arranged for brass band by (.+)$/i);if(q){t=q[1];c=q[2];ar=q[3]}
  if(!ar&&/^[^/]+\/[^/]+$/.test(c||'')&&/\S+ \S+\/\S+ \S+/.test(c))[c,ar]=c.split('/');
  return{s:'brassband.co.uk',t:t||'',c:name(c||''),a:name(ar||''),g:'',d:lev(de),du:dur(de),b:'Brass Band',u:'https://www.brassband.co.uk'+u,x:/score only|extra score|\(partitur/i.test(n+' '+de)}}).filter(r=>!r.x).map(({x,...r})=>r)}
const brassband=async t=>brassbandList(await get('https://www.brassband.co.uk/sheet-music/search/'+encodeURIComponent(t.replace(/\s+/g,'_'))));

// Lindner: Tabelle mit Kategorie, «Titel, Komponist/Arrangeur» und Schwierigkeitsgrad (1–2 leicht, 3 mittelschwer, ab 4 schwer)
export function lindnerList(h){return[...h.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(q=>q[1]).filter(r=>/class="randimages"/.test(r)).map(r=>{const td=[...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(q=>q[1]),k=txt(td[3]||''),n=txt(td[4]||''),i=n.indexOf(','),u=((td[4]||'').match(/href="([^"]+)"/)||[])[1]||'',w=i<0?'':n.slice(i+1).replace(/\s+-\s+.*$/,''),p=w.split('/').map(s=>s.trim()),g=+(txt(td[5]||'').match(/^(\d)\s*-/)||[])[1]||0;
  return{s:'Lindner',t:i<0?n:n.slice(0,i),c:p[0]||'',a:p.length===2?p[1]:'',g:'',d:!g?'':g<=2?'leicht':g===3?'mittel':'schwer',du:0,b:k==='Brass Band'?'Brass Band':k==='Blasorchester'?'Concert Band':'',u:u?'https://www.lindner-music.de'+u.replace(/\s+/g,''):''}}).filter(r=>r.b)}
const lindner=async t=>lindnerList(await get('https://www.lindner-music.de/suche?globalsearch='+encodeURIComponent(t)));

// Just Music: Suchformular, danach höchstens drei Produktseiten (Komponist, Arrangeur im Text)
export const justList=h=>[...h.matchAll(/class="inner_title"><a href="([^"]+)"><b>([\s\S]*?)<\/b>/g)].map(([,u,n])=>({u,t:txt(n).split(/\s+-\s*/)[0]}));
export function justPage(h,x){const p=txt(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi,' ')),c=(p.match(/\bComposer\s+(.{3,60}?)\s+(?:Arranger|Difficulty|Duration|Grade|Information|Publisher|Reviews)\b/)||[])[1]||'',a=(p.match(/\bArranger\s+(.{3,60}?)\s+(?:Difficulty|Duration|Grade|Information|Publisher|Reviews)\b/)||p.match(/\barr(?:\.|anged by)\s*([^).,;]{4,50})/i)||[])[1]||'';
 return{s:'Just Music',t:x.t,c:name(c),a:name(a),g:'',d:lev(p),du:dur(p),b:/brass band|bb\b/i.test(p)?'Brass Band':'',u:'https://www.justmusicuk.com'+x.u}}
async function just(t){const B='https://www.justmusicuk.com',o=[],l=justList(await get(B+'/search',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({for:t}).toString()})).filter(x=>sim(x.t,t)>=.8).slice(0,3);
 for(const x of l){await pause(1000);o.push(justPage(await get(B+x.u),x))}return o}

// Zwei Komponisten stehen oft als «Komponist/Arrangeur»: ist der Arrangeur anderswo als Komponist desselben Stücks genannt, gehört er dazu
export function mitKomponisten(r){const k=s=>words(s).slice(-1)[0],two=new Set(r.filter(x=>/,|&| and /.test(x.c)).flatMap(x=>x.c.split(/,|&| and /)).map(k));return r.map(x=>x.a&&two.has(k(x.a))&&two.has(k(x.c))?{...x,c:x.c+', '+x.a,a:''}:x)}
export const SHOPS={Obrasso:obrasso,'brassband.co.uk':brassband,Lindner:lindner,'Just Music':just};
export async function suche(t){const e=await Promise.allSettled(Object.values(SHOPS).map(f=>f(t))),n=Object.keys(SHOPS),r=[],err=[];
 e.forEach((q,i)=>{if(q.status==='fulfilled')r.push(...q.value.filter(x=>sim(x.t,t)>=.8).slice(0,15));else err.push(n[i]+': '+(q.reason?.cause?.code||q.reason?.message||q.reason))});
 return{t,at:new Date().toISOString(),r:mitKomponisten(r),err}}

async function main(){const{T,ID,REPO,GH}=process.env,t=bare(T).slice(0,120);if(!t)throw new Error('Titel fehlt');const j=await suche(t);
 console.log(JSON.stringify(j,null,1));if(!GH)return;if(!/^[a-z0-9]{6,40}$/.test(ID||''))throw new Error('Ungültige ID');
 // speichern; veröffentlicht die App gleichzeitig ihre Linkliste, antwortet GitHub mit 409, dann nochmals versuchen
 const u=`https://api.github.com/repos/${REPO}/contents/verlage/${ID}.json`,h={Authorization:'Bearer '+GH,Accept:'application/vnd.github+json'};
 for(let k=0;;k++){const c=await fetch(u,{headers:h}),sha=c.ok?(await c.json()).sha:undefined,r=await fetch(u,{method:'PUT',headers:h,body:JSON.stringify({message:'Verlagssuche',content:Buffer.from(JSON.stringify(j)).toString('base64'),...(sha?{sha}:{})})});
  if(r.ok)return;if(k>=4||![409,422,502,503].includes(r.status))throw new Error('Speichern: HTTP '+r.status);await pause(1000*(k+1))}}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
