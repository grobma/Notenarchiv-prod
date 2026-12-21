// Hilfe-Suche: findet zu einer Frage die passenden Hilfethemen, ohne Server und ohne KI. Gebraucht von der App (hilfe.js)
// und der Mitgliederseite (mitglieder-hilfe.js). Tolerant gegenüber Umlauten, Wortendungen und Tippfehlern.
// hFind(liste, frage, bonus) → [{e: Eintrag, s: Punkte}], beste zuerst; Einträge mit t (Titel), k (Stichwörter), tip, txt.
// bonus(e) ist ein optionaler Faktor, z. B. 1.1 für Themen der aktuellen Ansicht.
const HSTOP=new Set('wie was wo wer wann warum wieso weshalb welche welcher welches ich du er sie es wir ihr man mein meine meinen meinem mir mich dir dich kann kannst konnen muss musst mussen soll sollte will mochte mache machen macht mach tun tue geht gehen gibt hat habe haben bin ist sind war wird werden wurde der die das den dem des ein eine einen einem einer und oder aber im in ins an am auf aus fur zu zum zur bei von vom nach uber unter vor hier da dann denn noch schon auch nur so mal bitte eigentlich genau ja nein hallo nicht kein keinen dass wenn ob'.split(' '));
const hNorm=s=>String(s||'').toLowerCase().replace(/<[^>]+>/g,' ').replace(/&[a-z]+;/g,' ').replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ');
// einfache Stammform: «Stimmen», «Stimme» → «stimm»
const hStem=w=>{for(const s of['ungen','ung','en','er','es','e','n','s'])if(w.length-s.length>=4&&w.endsWith(s))return w.slice(0,-s.length);return w};
const hTok=s=>hNorm(s).split(' ').filter(w=>w.length>1&&!HSTOP.has(w)).map(hStem);
// Tippfehler: Abstand höchstens 1 (ab 5 Buchstaben) bzw. 2 (ab 8 Buchstaben)
function hLev(a,b,mx){if(Math.abs(a.length-b.length)>mx)return mx+1;let p=[...Array(b.length+1).keys()];
 for(let i=1;i<=a.length;i++){const c=[i];let lo=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));lo=Math.min(lo,c[j])}if(lo>mx)return mx+1;p=c}return p[b.length]}
// Ähnlichkeit zweier Wörter: gleich, Anfang, Teil eines zusammengesetzten Worts, Tippfehler
function hSim(q,t){if(q===t)return 1;const[s,l]=q.length<t.length?[q,t]:[t,q];if(s.length>=3&&l.startsWith(s))return .8;if(s.length>=5&&l.includes(s))return .6;
 const mx=q.length>=8?2:q.length>=5?1:0;return mx&&hLev(q,t,mx)<=mx?.7:0}

// Index pro Liste: pro Eintrag Wort → Gewicht (Stichwörter und Titel zählen am meisten), die Häufigkeit jedes Worts über alle
// Einträge und ph (Titel und Stichwörter als Wortfolge): steht die ganze Frage so darin, zählt der Eintrag mehr
const HIX=new WeakMap();
function hIndexOf(L){const o=HIX.get(L);if(o&&o.n===L.length)return o;
 const docs=L.map(e=>{const w=new Map(),add=(s,g)=>{for(const t of hTok(s))w.set(t,Math.max(w.get(t)||0,g))};add(e.txt,1);add(e.tip,1.5);add(e.t,3.5);add(e.k,3);return{e,w,ph:` ${hTok(e.t).join(' ')} | ${hTok(e.k).join(' ')} `}}),df=new Map();
 for(const d of docs)for(const t of d.w.keys())df.set(t,(df.get(t)||0)+1);const ix={n:L.length,docs,df};HIX.set(L,ix);return ix}
function hFind(L,q,bonus){const ix=hIndexOf(L),qs=[...new Set(hTok(q))],N=ix.docs.length;if(!qs.length)return[];
 return ix.docs.map(d=>{let s=0,hit=0;for(const w of qs){let b=0;for(const[t,g]of d.w){const k=hSim(w,t);if(k)b=Math.max(b,k*g*Math.log(1+N/ix.df.get(t)))}if(b)hit++;s+=b}
  if(hit)s*=.5+.5*hit/qs.length;if(qs.length>1&&d.ph.includes(` ${qs.join(' ')} `))s*=1.6;if(bonus)s*=bonus(d.e)||1;return{e:d.e,s}}).filter(r=>r.s>=2).sort((a,b)=>b.s-a.s)}
