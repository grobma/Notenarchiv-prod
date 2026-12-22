// Modul Online-Suche: freie Musikdatenbanken im Internet, ohne Schlüssel und ohne eigenen Server (für «Angaben suchen», vorschlaege.js)
// ONLINE: Quellen {n: Name, f: async({t: Titel, c: Komponist, a: Arrangeur}) => [[Feld, Wert, Gewicht 0–1], …]}.
// Eine weitere Quelle braucht nur einen Eintrag hier; der Dienst muss Zugriffe aus dem Browser erlauben (CORS).
// Gesendet werden nur Titel und Namen, nie Dateien oder Angaben zum Verein.
const ONLINE=[],ONC=new Map();
async function onJson(u){if(ONC.has(u))return ONC.get(u);const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
 try{const get=()=>fetch(u,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});let r=await get();
  // Dienst überlastet: einmal kurz warten und nochmals versuchen
  if(r.status===503||r.status===429){await new Promise(o=>setTimeout(o,2000));r=await get()}
  if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();ONC.set(u,j);return j}finally{clearTimeout(t)}}
const qs=o=>new URLSearchParams(o).toString();
const surname=n=>{const w=String(n||'').trim().split(/\s+/);return w[w.length-1]||''};
// Aufnahmen von Blasmusik: deren Länge passt zum Arrangement, die der Originalaufnahme nur ungefähr
const BANDRX=/brass|\bwinds?\b|bl[aä]s(?:er|orch|mus)|harmonie|musikverein|musikgesellschaft|musikkorps|kapelle|military|concert band|symphonic band|colliery|black dyke|guards|marines|fanfare/i;
// Längen (Sekunden) zu einem Vorschlag: mittlere Länge, sicherer wenn mehrere Aufnahmen übereinstimmen
function lenHint(l){const o=[],med=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];for(const[b,w]of[[true,.4],[false,.15]]){const a=l.filter(q=>q.b===b&&q.s>=40&&q.s<=2400).map(q=>q.s);if(!a.length)continue;const s=Math.round(med(a)),n=a.filter(v=>Math.abs(v-s)<=.12*s).length;o.push(['e_du',s,n>=2?w+.15:w]);break}return o}

// MusicBrainz: Werke mit Komponist und Arrangeur, Aufnahmen mit Länge. Höchstens eine Anfrage pro Sekunde (Regel des Dienstes)
let mbT=Promise.resolve();
const mb=(k,q)=>{const p=mbT.then(()=>onJson(`https://musicbrainz.org/ws/2/${k}?`+qs({query:q,limit:15,fmt:'json'})));mbT=p.catch(()=>{}).then(()=>new Promise(o=>setTimeout(o,1100)));return p};
const lq=s=>'"'+String(s).replace(/["\\]/g,' ')+'"';
ONLINE.push({n:'MusicBrainz',async f({t,c}){const o=[];
 let ws=c?(await mb('work',`work:${lq(t)} AND artist:${lq(surname(c))}`)).works||[]:[];if(!ws.length)ws=(await mb('work','work:'+lq(t))).works||[];
 const rel=(w,k)=>(w.relations||[]).filter(r=>r.type===k&&r.artist).map(r=>r.artist.name);
 ws=ws.filter(w=>titleSim(w.title,t)>=.8);const cs=ws.map(w=>rel(w,'composer')).filter(l=>l.length),hit=c?cs.filter(l=>l.some(n=>samePerson(n,c))):cs;
 // ohne bekannten Komponisten zählt ein Fund nur richtig, wenn alle Werke mit diesem Titel denselben haben
 if(hit.length){const n=c?hit[0].find(n=>samePerson(n,c)):hit[0][0],eind=hit.every(l=>l.some(k=>samePerson(k,n)));o.push(['e_c',n,c?.6:eind?.5:.2])}
 if(c)for(const w of ws)if(rel(w,'composer').some(n=>samePerson(n,c)))for(const n of rel(w,'arranger').slice(0,1))o.push(['e_a',n,.2]);
 const rs=(await mb('recording',`recording:${lq(t)} AND artist:(brass OR band OR wind OR harmonie OR blasorchester OR musikverein)`)).recordings||[];
 o.push(...lenHint(rs.filter(r=>r.length&&titleSim(r.title,t)>=.8).map(r=>({s:r.length/1000,b:true,n:(r['artist-credit']||[]).map(a=>a.name).join(' ')})).filter(r=>BANDRX.test(r.n))));
 return o}});

// Apple Music (iTunes-Suche): Aufnahmen mit Länge und Stilrichtung
ONLINE.push({n:'Apple Music',async f({t,c}){const get=async q=>((await onJson('https://itunes.apple.com/search?'+qs({term:q,media:'music',entity:'song',limit:50,country:'CH'}))).results||[]).filter(r=>r.trackTimeMillis&&titleSim(r.trackName.replace(/\s[-–].*$/,''),t)>=.8);
 const a=await get(t+' brass band'),b=await get(t+(c?' '+surname(c):'')),l=[...new Map([...a,...b].map(r=>[r.trackId,r])).values()],band=r=>BANDRX.test(r.artistName+' '+(r.collectionName||'')),o=lenHint(l.map(r=>({s:r.trackTimeMillis/1000,b:band(r)})));
 const g=new Map();for(const r of l){const k=genOf((r.primaryGenreName||'')+' '+(r.collectionName||''));if(k)g.set(k,(g.get(k)||0)+1)}const top=[...g].sort((x,y)=>y[1]-x[1])[0];if(top&&top[1]>=2)o.push(['e_g',top[0],.25]);
 return o}});

// Wikipedia (deutsch und englisch): Komponist und Art des Stücks aus der Einleitung
const NAME="(\\p{Lu}[\\p{L}.'’-]+(?:\\s+(?:de|van|von|der|di|la))*(?:\\s+\\p{Lu}[\\p{L}.'’-]+){1,3})";
// Reihenfolge zählt: «von X komponiert», «Komponisten X», «Marsch von X»; ohne Treffer bleibt das Feld leer
const nx=(a,b='')=>new RegExp(a+NAME+b,'u'),wikiBy={
 de:[nx('\\bvon\\s+(?:dem\\s+\\p{L}+\\s+Komponisten\\s+)?','(?:\\s*\\([^)]*\\))*\\s+(?:komponiert|geschrieben)'),nx('Komponist(?:en)?\\s+'),nx('(?:komponiert\\p{L}*|[Mm]arsch|Lied|Polka|Walzer|Stück|Werk|Komposition|Musik)\\s+von\\s+')],
 en:[nx('(?:composed|written|music|march|song|piece|work|waltz|suite)\\s+(?:in\\s+\\d{4}\\s+)?by\\s+(?:the\\s+)?(?:\\p{L}+\\s+)?(?:composers?\\s+|musicians?\\s+|bandmaster\\s+)?')]},
 wikiArr={de:[nx('\\bvon\\s+','(?:\\s*\\([^)]*\\))*\\s+arrangiert')],en:[nx('arranged\\s+(?:for\\s+[^.]{0,40})?by\\s+')]},
 firstOf=(l,e)=>{for(const r of l){const q=e.match(r);if(q)return q[1]}return''};
ONLINE.push({n:'Wikipedia',async f({t,c}){const o=[],r=await Promise.allSettled(['de','en'].map(async l=>({l,p:Object.values(((await onJson(`https://${l}.wikipedia.org/w/api.php?`+qs({action:'query',generator:'search',gsrsearch:t+(c?' '+surname(c):''),gsrlimit:5,prop:'extracts',exintro:1,explaintext:1,exlimit:5,format:'json',origin:'*'}))).query||{}).pages||{})})));
 if(r.every(q=>q.status==='rejected'))throw r[0].reason;
 for(const q of r){if(q.status!=='fulfilled')continue;const{l,p}=q.value,tw=words(t),same=n=>titleSim(n,t)>=.9||(tw.length>=3&&words(n).slice(0,tw.length).join(' ')===tw.join(' ')),a=p.sort((x,y)=>x.index-y.index).find(a=>same(a.title)&&/komponi|compos|musik|music|lied\b|song|marsch|march|walzer|polka/i.test(a.extract||''));if(!a)continue;
  const e=a.extract.slice(0,900),n=firstOf(wikiBy[l],e),ar=firstOf(wikiArr[l],e);if(n&&(!c||samePerson(n,c))){o.push(['e_c',n,.45]);if(ar)o.push(['e_a',ar,.2])}
  // nur der Teil nach «ist ein …», damit z. B. «March 1968» nicht als Marsch gilt
  const k=genOf((e.match(/\b(?:ist|war|is|was)\s+(?:ein\w*|der|die|das|an?|the)\s+([^.]{3,260})/)||[])[1]||'');if(k)o.push(['e_g',k,.4])}
 return o}});

// Wind Repertory Project: Blasorchester-Literatur mit Dauer und Schwierigkeit (Stufen I bis VI)
const wrUrl=o=>'https://www.windrep.org/api.php?'+qs({format:'json',origin:'*',...o});
const wikiTxt=s=>String(s).replace(/\[\[(?:Image|File):(?:[^\[\]]|\[\[[^\]]*\]\])*\]\]/gi,'').replace(/<!--[\s\S]*?-->|<[^>]+>/g,' ').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/'{2,}/g,'').replace(/[ \t]+/g,' ');
ONLINE.push({n:'Wind Repertory Project',async f({t,c}){const o=[],hs=((await onJson(wrUrl({action:'query',list:'search',srsearch:t,srlimit:10}))).query||{}).search||[];
 for(const h of hs.filter(h=>titleSim(h.title,t)>=.8).slice(0,3)){const p=(await onJson(wrUrl({action:'parse',page:h.title,prop:'wikitext'}))).parse,w=p&&p.wikitext?wikiTxt(p.wikitext['*']||p.wikitext):'';if(!w)continue;
  const head=w.split(/General Info/i)[0].split('\n').map(l=>l.replace(/^[=\s]+|[=\s]+$/g,'')).filter(Boolean),by=head.find(l=>l!==h.title&&new RegExp('^'+NAME,'u').test(l))||'',n=(by.match(new RegExp('^'+NAME,'u'))||[])[1]||'',ar=(by.match(/\b(?:arr\.|arranged by|trans\.|transcribed by)\s*([^);]+)/i)||[])[1]||'';
  if(c&&n&&!samePerson(n,c))continue;if(n)o.push(['e_c',n,c?.5:.35]);if(ar)o.push(['e_a',ar,.2]);const d=durIn(w),g=difIn(w);if(d)o.push(['e_du',d,.6]);if(g)o.push(['e_d',g,.5]);break}
 return o}});
