// Modul Online-Suche: freie Musikdatenbanken im Internet, ohne Schlüssel und ohne eigenen Server (für «Angaben suchen», vorschlaege.js)
// ONLINE: Quellen {n: Name, f: async({t: Titel, c: Komponist, a: Arrangeur, i: Besetzung}, abgebrochen) => [[Feld, Wert, Gewicht 0–1, Quelle?], …], on?: () => verfügbar?}.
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

/* ---------- Brass-Band-Verlage über GitHub ---------- */
// Die Verlage lassen sich aus dem Browser nicht lesen (kein CORS). Darum startet die App bei GitHub den Workflow «Verlagssuche» im
// Repository der Mitglieder-Linkliste (mgRepo, gleicher Token), der werkzeug/verlage.mjs ausführt und das Ergebnis dort als
// verlage/<ID>.json ablegt. Das Ergebnis gilt 90 Tage, danach wird neu gesucht. Der gesuchte Titel ist in diesem Repository öffentlich.
const VLF='.github/workflows/verlage.yml',VLD=90;
const VLY=`name: Verlagssuche
# Sucht für die Notenarchiv-App ein Stück bei Brass-Band-Verlagen und legt das Ergebnis unter verlage/ ab.
on:
  repository_dispatch:
    types: [verlage]
permissions:
  contents: write
jobs:
  suche:
    runs-on: ubuntu-latest
    timeout-minutes: 3
    steps:
      - name: Suchen
        env:
          T: \${{ github.event.client_payload.t }}
          ID: \${{ github.event.client_payload.id }}
          TEST: \${{ github.event.client_payload.test }}
          REPO: \${{ github.repository }}
          GH: \${{ github.token }}
        run: |
          U=https://raw.githubusercontent.com/grobma/Notenarchiv-prod
          B=main; if [ "$TEST" = "true" ]; then B=development; fi
          curl -fsSL "$U/$B/werkzeug/verlage.mjs" -o verlage.mjs || curl -fsSL "$U/development/werkzeug/verlage.mjs" -o verlage.mjs
          node verlage.mjs
`;
const vlId=t=>{const s=words(bareTitle(t)).join(' ');return'v'+mpH(s)+mpH([...s].reverse().join('')+'#')};
const vlOn=()=>typeof ghTok==='function'&&!!ghTok();
let vlBr='main',vlOk=null;   // Standardzweig des Repositorys; Workflow vorhanden? null = noch nicht geprüft
async function vlCheck(){const ok=!!await ghReq(`/repos/${mgRepo()}/contents/${VLF}`);if(!ok){const r=await ghReq(`/repos/${mgRepo()}`);if(r&&r.default_branch)vlBr=r.default_branch}return vlOk=ok}
async function vlRead(id){const j=await ghReq(`/repos/${mgRepo()}/contents/verlage/${id}.json`);return j&&j.content?JSON.parse(decodeURIComponent(escape(atob(j.content.replace(/\s/g,''))))):null}
async function vlGet(t,stop){const id=vlId(t),old=await vlRead(id);if(old&&Date.now()-Date.parse(old.at)<VLD*864e5&&(old.r.length||!old.err.length))return old;
 if(!vlOk&&!await vlCheck()){const e=new Error('Workflow fehlt');e.hint='Die Verlagssuche ist noch nicht eingerichtet (Einstellungen › Mitglieder › Verlagssuche).';throw e}
 await ghReq(`/repos/${mgRepo()}/dispatches`,{method:'POST',body:JSON.stringify({event_type:'verlage',client_payload:{id,t,test:String(DEV)}})});
 for(let k=0;k<30;k++){await new Promise(o=>setTimeout(o,k?4000:12000));if(stop&&stop())return null;const j=await vlRead(id);if(j&&(!old||j.at!==old.at))return j}
 const e=new Error('Zeit abgelaufen');e.hint='Die Verlage haben nicht rechtzeitig geantwortet. Bitte später nochmals suchen.';throw e}
// Schwierigkeit in den Worten der Verlage; Zwischenstufen zählen zur leichteren
const vlDif=d=>/easy|leicht/i.test(d)?'Leicht':/medium|mittel/i.test(d)?'Mittel':/difficult|advanced|hard|schwer/i.test(d)?'Schwer':/^\d/.test(d)?grade(parseFloat(d.replace(',','.'))):'';
// Treffer der Verlage zu Vorschlägen: Dauer und Schwierigkeit gehören zu einem Arrangement. Passt der Arrangeur, zählen sie viel, sonst wenig
function vlHints(r,{t,c,a,i}){const o=[],parts=s=>String(s).split(/,|&|\/| and | und /).map(q=>q.trim()).filter(Boolean),hasC=x=>parts(x.c).some(n=>parts(c).some(k=>samePerson(n,k)||(words(n).length===1&&words(k).slice(-1)[0]===words(n)[0])));
 r=r.filter(x=>titleSim(x.t,t)>=.8);if(c)r=r.filter(x=>!x.c||hasC(x));
 // gleiche Besetzung wie das Stück bevorzugen (ohne Angabe: Brass Band)
 const want=/harmonie|blasorch|concert/i.test(i||'')?'Concert Band':'Brass Band',eq=r.filter(x=>x.b===want);if(eq.length)r=eq;const f=eq.length?1:.5;
 if(!r.length)return o;const add=(k,v,w,x)=>{if(v)o.push([k,v,w*f,x.s])};
 r=r.map(x=>({...x,c:parts(x.c).join(', ')}));const full=r.filter(x=>x.c&&parts(x.c).every(q=>words(q).length>1)),cs=full.length?full:r.filter(x=>x.c),n=v=>cs.filter(x=>x.c===v||samePerson(x.c,v)).length;for(const x of cs)add('e_c',x.c,c?.5:n(x.c)*2>=cs.length?.45:.2,x);
 const ex=a?r.filter(x=>x.a&&samePerson(x.a,a)):[],arr=[...new Map(r.filter(x=>x.a).map(x=>[words(x.a).slice(-1)[0],x.a])).values()];
 for(const x of a?ex:r)add('e_a',x.a,a?.5:arr.length===1?.45:.12,x);
 const base=ex.length?ex:r,w=ex.length?.7:arr.length<=1?.5:.2;for(const x of base){add('e_du',x.du,w,x);add('e_d',vlDif(x.d||''),w,x)}
 for(const x of r)if(x.g)add('e_g',genOf(x.g),.35,x);
 return o}
ONLINE.push({n:'Verlage',on:vlOn,async f(q,stop){const j=await vlGet(q.t,stop);if(!j)return[];if(!j.r.length&&j.err.length>=3)throw new Error(j.err.join(', '));return vlHints(j.r,q)}});
// Einstellungen › Mitglieder: Verlagssuche einrichten. GitHub öffnet die neue Datei fertig ausgefüllt, es braucht nur noch «Commit»
const vlPan=()=>{if(vlOn()&&vlOk===null&&!vlPan.busy){vlPan.busy=1;vlCheck().catch(()=>{vlOk=undefined}).finally(()=>{vlPan.busy=0;if(S.view==='settings')render()})}
 return`<div class="pan"><h3>Verlagssuche ${scope(1)}</h3><p class="mu mb10">«Angaben suchen» fragt damit auch Obrasso, brassband.co.uk, Lindner und Just Music ab. Die Suche läuft gratis bei GitHub im Repository «${esc(mgRepo())}» und braucht den GitHub-Zugang oben. Die gesuchten Titel sind dort öffentlich sichtbar.</p>
 <div class="it"><span>${!vlOn()?'<span class="mu">Zuerst den GitHub-Zugang hinterlegen</span>':vlOk?'✓ Eingerichtet':vlOk===null?'<span class="mu">Wird geprüft …</span>':vlOk===undefined?'Konnte nicht geprüft werden':'Noch nicht eingerichtet<small>GitHub öffnet eine fertige Datei. Dort nur «Commit changes» wählen und danach hier «Prüfen».</small>'}</span>${vlOn()&&!vlOk&&vlOk!==null?`<span class="row vlb"><a class="b sm" target="_blank" rel="noopener" href="https://github.com/${esc(mgRepo())}/new/${esc(vlBr)}?${esc(qs({filename:VLF,value:VLY}))}">Einrichten ↗</a><button class="b sm" data-a="vlTest">Prüfen</button></span>`:''}</div></div>`};
Object.assign(A,{async vlTest(){vlOk=null;await vlCheck();render();toast(vlOk?'Die Verlagssuche ist eingerichtet':'Die Datei wurde auf GitHub noch nicht gefunden',vlOk?0:1)}});
SAFE.add('vlTest');
