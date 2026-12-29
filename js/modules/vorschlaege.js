// Modul Vorschläge: «Angaben suchen» im Stück-Formular. Ein Knopf durchsucht alle Quellen und schlägt pro Feld das Beste vor:
// Ordner- und Dateinamen, Noten (Text oder Texterkennung), das eigene Archiv, Demoaufnahmen und das Internet (online.js).
// Oben: Namen und PDF lesen. Unten: Fundstellen sammeln (SG), zusammenfassen (sgGroups), anzeigen (sgHtml), übernehmen.
const arrRe=/^(.*?)\s*\b(?:arranged by|arrangiert von|bearbeitet von|arrangement|arr\.|arr\b|bearb\.|bearb\b)\s*[:\-]?\s*(.{2,60})$/i,comRe=/\b(?:composed by|composer|komponist|music by|musik von|comp\.)\s*[:\-]?\s*(.{2,60})$/i;
function parseTxt(ls){let c='',a='';for(const l of ls){const q=l.match(arrRe);if(q){if(!a)a=q[2].trim()}else{const w=l.match(comRe);if(w&&!c)c=w[1].trim()}}return[...(c?[['e_c','Komponist',c]]:[]),...(a?[['e_a','Arrangeur',a]]:[])]}
// brauchbare Zeile? (Texterkennung liest Noten gern als «i il Ji i»): genug Buchstaben, mindestens ein Wort mit 4 Buchstaben
const goodLine=t=>{const w=t.split(/\s+/).filter(Boolean),le=(t.match(/\p{L}/gu)||[]).length;return le>=4&&le/Math.max(1,t.replace(/\s/g,'').length)>=.6&&le/w.length>=2.5&&w.some(x=>(x.match(/\p{L}/gu)||[]).length>=4)};
// Zeilen von Seite 1 lesen: zuerst der eingebettete Text; bei Scans Texterkennung nur im Kopf der Seite (über dem ersten
// Notensystem), mit Prüfung der Lage (quer/gedreht). Liefert {ls:[{t,h}] von oben nach unten, ocr}
async function pdfLines(h,P){await needLib('pdf');const doc=await pdfjsLib.getDocument({data:new Uint8Array(await(await h.getFile()).arrayBuffer())}).promise,page=await doc.getPage(1);
 const tc=await page.getTextContent(),rows=new Map();for(const t of tc.items){if(!t.str.trim())continue;const y=Math.round(t.transform[5]/4);(rows.get(y)||rows.set(y,[]).get(y)).push(t)}
 // Zeilen mit grossem Abstand trennen: «Solo Cornet» links und der Komponist rechts stehen oft auf gleicher Höhe
 const pw=page.getViewport({scale:1}).width,split=a=>{const o=[];let e=0;for(const t of a.sort((p,q)=>p.transform[4]-q.transform[4])){const x=t.transform[4];if(!o.length||x-e>pw*.07)o.push([]);o[o.length-1].push(t);e=x+(t.width||0)}return o};
 const txt=[...rows.entries()].sort((a,b)=>b[0]-a[0]).flatMap(([,a])=>split(a)).slice(0,18).map(a=>({t:a.map(t=>t.str).join(' ').replace(/\s+/g,' ').trim(),h:Math.max(...a.map(t=>Math.abs(t.transform[3]))),x:a[0].transform[4]/pw})).filter(l=>l.t);
 if(txt.length){let ex=tc.items.map(t=>t.str).join(' ');for(let i=2;i<=Math.min(3,doc.numPages);i++)ex+=' '+(await(await doc.getPage(i)).getTextContent()).items.map(t=>t.str).join(' ');return{ls:txt,ocr:false,ex}}
 if(P)P('Kein Text in der PDF, Texterkennung läuft …',.2);await needLib('ocr');
 // alle vier Lagen versuchen (gedrehte Scans), wahrscheinlichste zuerst, 180° zuletzt; beim ersten sauberen Ergebnis aufhören
 const ownW=!NT;try{const base=page.rotate||0,cand=(await staffAxis(page,base))==='v'?[90,270,0,180]:[0,90,270,180];let best=null;
  for(const f of cand){const ls=await ocrHead(page,(base+f)%360),sc=ls.reduce((t,l)=>t+l.conf*l.t.length,0);if(!best||sc>best.sc)best={ls,sc};if(ls.filter(l=>l.conf>=70).length>=2)break}
  return{ls:best.ls,ocr:true}}finally{if(ownW)ntFree()}}
// Kopf einer Seite lesen: Bereich über dem ersten Notensystem (ohne erkennbare Systeme: oberes Drittel bzw. quer die Hälfte)
async function ocrHead(page,rot){const v1=page.getViewport({scale:1,rotation:rot}),c=await renderTo(page,rot,1240/Math.min(v1.width,v1.height)),W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,half=W/2;
 const sys=[];for(let y=0;y<H*.7;y++){let n=0;for(let x=0;x<W;x+=2)if(d[(y*W+x)*4]<160)n++;if(n>half*.35){const g=sys[sys.length-1];if(g&&y-g[1]<H*.02)g[1]=y;else sys.push([y,y])}}
 const first=sys.find(g=>g[1]-g[0]>=H*.008),top=Math.max(Math.round(H*.06),Math.min(Math.round(H*.45),first?first[0]-Math.round(H*.01):Math.round(H*(W>H?.5:.38))));
 const cc=document.createElement('canvas');cc.width=W;cc.height=top;cc.getContext('2d').drawImage(c,0,0,W,top,0,0,W,top);
 const r=await(await getOcr(0)).recognize(cc,{},{blocks:true});
 return linesOf(r.data).flatMap(l=>chunks(l,W)).map(k=>({...k,t:k.t.replace(/\s+/g,' ').trim()})).filter(k=>k.conf>=50&&goodLine(k.t)).sort((a,b)=>a.y0-b.y0||a.x0-b.x0).slice(0,14).map(k=>({t:k.t,h:k.y1-k.y0,conf:k.conf,x:k.x0/W}))}
// bereits gelesene Zeilen aus der Stimmen-Erkennung (_stimmen.json): Kopf der ersten Seiten, Partitur zuerst
async function stHead(x){if(typeof stOf!=='function'||!stOf(x)||!x.dir)return null;
 try{const j=JSON.parse(await(await(await x.dir.getFileHandle(STF)).getFile()).text()),sc=n=>/partitur|score|direktion|conductor/i.test(n)?0:1;
  for(const p of(j.pages||[]).filter(p=>p.i===1&&!p.err).sort((a,b)=>sc(a.f)-sc(b.f))){const ls=(p.lines||[]).map(([t,conf,,x0,,y0,y1])=>({t,conf,x0,x:x0,y0,h:y1-y0})).filter(l=>l.y0<.35&&l.conf>=50&&goodLine(l.t)).sort((a,b)=>a.y0-b.y0||a.x0-b.x0);if(ls.length>=2)return{ls,f:p.f,ex:(j.pages||[]).filter(q=>q.f===p.f&&q.i<=3).flatMap(q=>(q.lines||[]).filter(l=>l[1]>=50).map(l=>l[0])).join(' ')}}}catch{}
 return null}
// Komponist ohne «Music by»: Name rechts oben (2–4 Wörter mit Grossbuchstaben, keine Ziffern), nicht Titel oder Arrangeur
function rightName(ls,title){const l=ls.slice(0,10).find(l=>l.x>.5&&l.t!==title&&!arrRe.test(l.t)&&!/\d/.test(l.t)&&/^(\p{Lu}[\p{L}.'’-]*\s+){1,3}\p{Lu}[\p{L}.'’-]+$/u.test(l.t)&&!(typeof voiceOf==='function'&&voiceOf(l.t)));return l?l.t:''}
// Titel: grösste Schrift oben, die keine Stimme, kein Komponist/Arrangeur und kein Tempo ist
function titleOf(ls){const no=l=>arrRe.test(l.t)||comRe.test(l.t)||(typeof voiceOf==='function'&&l.t.split(' ').length<=6&&voiceOf(l.t))||/^(score|partitur|full score|direktion|allegro|andante|moderato|tempo)\b/i.test(l.t)||(l.t.match(/\p{L}/gu)||[]).length<3;
 const c=ls.slice(0,8).filter(l=>!no(l));if(!c.length)return'';const b=c.reduce((p,q)=>q.h>p.h?q:p);return b.h>=Math.max(...c.map(l=>l.h))*.99?b.t:''}

/* ---------- Angaben aus einem Text lesen ---------- */
// Dauer in Sekunden aus «Dauer: ca. 4:30», «Duration 5'», «Spielzeit 3 min 20»; 0 = nichts gefunden
function durIn(t){const q=String(t).match(/(?:\bdauer|spieldauer|aufführungsdauer|spielzeit|duration|playing time|performance time|durée)\s*[:.]?\s*(?:ca?\.?|approx\.?|about|circa|etwa)?\s*(\d{1,2})\s*(?:[:.'’′]|min(?:uten|utes|\.)?)?\s*(\d{2})?(?!\d)/i);if(!q)return 0;const s=+q[1]*60+(+q[2]||0);return(+q[2]||0)<60&&s>=30&&s<=5400?s:0}
// Schwierigkeit: Grade 1 bis 6 (auch römisch) oder in Worten → Leicht, Mittel, Schwer
const grade=n=>n<2.5?'Leicht':n<4.5?'Mittel':'Schwer';
const ROM={I:1,II:2,III:3,IV:4,V:5,VI:6};
function difIn(t){t=String(t);const k='(?:grade|schwierigkeitsgrad|schwierigkeit|difficulty|difficulté|level)\\s*[:.]?\\s*(?:level|stufe|grade)?\\s*',q=t.match(new RegExp(k+'([1-6](?:[.,]\\d)?|IV|VI|V|I{1,3})(?![\\p{L}\\d])','iu'));if(q){const n=ROM[q[1].toUpperCase()]||parseFloat(q[1].replace(',','.'));return n<=6?grade(n):''}
 const w=t.match(new RegExp(k+'(sehr leicht|leicht|easy|facile|mittelschwer|mittel|medium|moyen|sehr schwer|schwer|schwierig|difficult|advanced|difficile)','i'));if(!w)return'';const v=w[1].toLowerCase();return/leicht|easy|facile/.test(v)?'Leicht':/mittel|medium|moyen/.test(v)?'Mittel':'Schwer'}
// Besetzung und Genre: [Name, Muster]. Gibt es im Archiv schon einen passenden Eintrag, wird dessen Schreibweise verwendet
const INS=[['Brass Band',/brass ?band/i],['Big Band',/big ?band/i],['Harmonie',/concert band|wind band|wind orchestra|symphonic band|blasorchester|harmonie(?:orchester|musik|besetzung)|orchestre d.harmonie/i],['Fanfare',/fanfare ?(?:band|orchester|orchestra|orkest)/i]];
const GEN=[['Weihnachten',/weihnacht|christmas|x-?mas|\bno[eë]l\b|advent|jingle/i],['Marsch',/marsch|m[aä]rsche|\bmarch(?:es)?\b|\bmarcia\b|\bmarche\b/i],['Polka',/polka/i],['Walzer',/walzer|waltz|\bvalse/i],['Filmmusik',/\bfilm|soundtrack|movie|motion picture/i],['Musical',/musical\b|broadway/i],['Choral',/choral|\bhymn|kirchenlied|geistlich|sakral|\bgospel/i],['Swing und Jazz',/jazz|swing|blues|ragtime|dixie/i],['Latin',/latin|samba|bossa|\btango|salsa|mambo|cha.?cha/i],['Pop und Rock',/\bpop\b|\brock\b|disco|schlager|\bsoul\b/i],['Volksmusik',/volks(?:musik|lied|tümlich)|folk (?:song|music)|jodel|ländler/i],['Klassik',/klassi|classical|ouvert[uü]re|overture|sinfoni|symphon/i],['Unterhaltung',/unterhaltung|entertainment|light music/i]];
const insOf=t=>{const q=INS.find(([,r])=>r.test(t));if(!q)return'';const c=new Map();for(const x of S.data){const i=m(x).instr;if(i&&(q[1].test(i)||norm(i)===norm(q[0])))c.set(i,(c.get(i)||0)+1)}return c.size?[...c].sort((a,b)=>b[1]-a[1])[0][0]:q[0]};
// liefert den Genre-Ordner des Archivs, sonst den Namen für ein neues Genre
const genOf=t=>{const q=GEN.find(([,r])=>r.test(t));return q?genres().find(g=>q[1].test(nice(g)))||q[0]:''};

/* ---------- Namen vergleichen ---------- */
const plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const words=s=>plain(s).replace(/ß/g,'ss').split(/[^a-z0-9]+/).filter(Boolean);
// Name aufräumen: Jahreszahlen und Klammern weg, GROSSBUCHSTABEN zu normaler Schreibweise
const person=s=>{let t=String(s||'').replace(/\([^)]*\)|\[[^\]]*\]/g,' ').replace(/\b\d{4}\b.*$/,'').replace(/^\s*(?:Sir|Dr\.|Prof\.)\s+/i,'').replace(/\s+/g,' ').replace(/^[\s,;:–-]+|[\s,;:–-]+$/g,'').replace(/(\p{L}{4})\.$/u,'$1');if(t&&t===t.toUpperCase()&&/\p{L}{3}/u.test(t))t=t.toLowerCase().replace(/(^|[\s.'’-])(\p{L})/gu,(a,b,c)=>b+c.toUpperCase());return t};
// gleiche Person? «Morricone», «E. Morricone» und «Ennio Morricone» gehören zusammen
function samePerson(a,b){const A=words(a),B=words(b);if(A.length>1&&[...A].sort().join(' ')===[...B].sort().join(' '))return true;if(!A.length||!B.length||A[A.length-1]!==B[B.length-1])return false;const[k,l]=A.length<=B.length?[A,B]:[B,A];let i=0;return k.slice(0,-1).every(w=>{while(i<l.length-1){const o=l[i++];if(o===w||(w.length===1&&o[0]===w)||(o.length===1&&w[0]===o))return true}return false})}
const bareTitle=t=>String(t||'').replace(/\([^)]*\)|\[[^\]]*\]/g,' ').replace(/_/g,' ').replace(/\s+/g,' ').trim();
// Ähnlichkeit zweier Titel von 0 bis 1
function titleSim(a,b){const A=words(bareTitle(a)),B=words(bareTitle(b));if(!A.length||!B.length)return 0;if(A.join('')===B.join(''))return 1;const n=A.filter(w=>{const i=B.indexOf(w);if(i<0)return false;B[i]='';return true}).length;return n/Math.max(A.length,B.length)}

/* ---------- Fundstellen sammeln ---------- */
// SG: laufende Suche {key: Stück-ID oder 'neu', cand: [{f: Feld, v: Wert, src: Quelle, w: Gewicht 0–1}], st: [{n: Quelle, s: run|ok|none|err}], pick, ls: gelesene Zeilen}
const SGF=[['e_t','Titel'],['e_c','Komponist'],['e_a','Arrangeur'],['e_g','Genre'],['e_i','Besetzung'],['e_d','Schwierigkeit'],['e_du','Dauer']];
let SG=null;
const newForm=()=>!!($('#dlg').open&&$('#dlg #e_t'));
const sgKey=()=>newForm()?'neu':S.sel;
const sgAdd=(g,f,v,src,w)=>{if(f==='e_c'||f==='e_a')v=person(v);if(typeof v==='string')v=v.trim();if(v&&w>0&&!(f!=='e_du'&&String(v).length>120))g.cand.push({f,v,src,w})};
const sameVal=(f,a,b)=>f==='e_du'?Math.abs(a-b)<=Math.max(8,.06*Math.max(a,b)):f==='e_c'||f==='e_a'?samePerson(a,b):words(a).join('')===words(b).join('');
// Fundstellen mit gleichem Wert zusammenfassen; mehrere Quellen erhöhen die Sicherheit (p), dieselbe Quelle zählt nur einmal
function sgGroups(g,f){const o=[];for(const c of g.cand.filter(c=>c.f===f).sort((a,b)=>b.w-a.w)){const q=o.find(q=>sameVal(f,q.v,c.v));if(!q)o.push({v:c.v,src:new Map([[c.src,c.w]])});else{if(!q.src.has(c.src))q.src.set(c.src,c.w);if((f==='e_c'||f==='e_a')&&words(c.v).join('').length>words(q.v).join('').length)q.v=c.v}}
 return o.map(q=>({v:q.v,src:[...q.src.keys()],p:1-[...q.src.values()].reduce((a,w)=>a*(1-w),1)})).sort((a,b)=>b.p-a.p).slice(0,4)}
const sgBest=(g,f)=>{const q=sgGroups(g,f)[0];return q?q.v:''};
// jetziger Wert im Formular; ein Titel, der nur aus dem Ordnernamen stammt, und das vorgewählte Genre bei «Neues Stück» gelten als leer
function sgNow(g,f){const e=$('#'+f);if(!e)return'';if(f==='e_g')return g.key==='neu'?(e.value&&e.value===S.genre?e.value:''):e.value;const v=e.value.trim();if(f==='e_i'&&g.key==='neu'&&OR&&v&&v===OR.iv)return'';
 if(f==='e_du')return parseDur(v)||0;if(f==='e_t'&&v&&g.key!=='neu'){const x=byId(g.key),t=x&&(S.M.pieces[x.id]||{}).title;if(x&&v===x.p&&(!t||/_/.test(v)))return''}return v}
const sgShow=(f,v)=>f==='e_du'?fmtDur(v):f==='e_g'?nice(v)+(genres().includes(v)?'':' (neu)'):v;
// gewählter Vorschlag eines Feldes: von Hand gewählt, sonst der beste, wenn das Feld leer und der Fund brauchbar ist
function sgSel(g,f,gr){if(f in g.pick){const p=g.pick[f];return p===null?null:gr.find(q=>sameVal(f,q.v,p))||null}return!sgNow(g,f)&&gr[0]&&gr[0].p>=.3?gr[0]:null}

// Quelle 1: Ordnername und Dateinamen
function srcNames(g,x,fs){const isV=t=>INSTR.test(t)||(typeof voiceOf==='function'&&!!voiceOf(t));
 const one=(n,src,w,only)=>{const p=parseName(n);if(!p.c&&!p.a){const q=p.t.match(/^(.+?)\s+[-–]\s+(.+)$/);if(q&&!isV(q[2])){const r=q[2].replace(/[()]/g,' ').match(ARR);p.t=q[1];if(r){p.c=r[1].trim();p.a=r[2].trim()}else p.c=q[2]}}
  if(p.t&&!isV(p.t)&&!(only&&!p.c&&!p.a))sgAdd(g,'e_t',p.t.replace(/_/g,' '),src,p.c||p.a?w+.1:w);if(p.c&&/\p{L}{3}/u.test(p.c)&&!isV(p.c))sgAdd(g,'e_c',p.c,src,w);if(p.a)sgAdd(g,'e_a',p.a,src,w+.1);sgAdd(g,'e_g',genOf(p.t),'Titel',.4)};
 if(x)one(x.p,'Ordnername',.5);for(const f of fs)one(f.n,'Dateiname',x?.4:.5,!!x);
 // Besetzung aus den Stimmen (Dateinamen und Stimmen-Erkennung)
 const st=x&&typeof stOf==='function'&&stOf(x),ks=st?st.v.map(vBase):fs.map(f=>typeof voiceOf==='function'&&voiceOf(f.n.replace(/\.pdf$/i,'').split('_').pop())).filter(Boolean),t=fs.map(f=>f.n).concat(st?st.v.map(vName):[]).join(' ');
 if(/klarinett|clarinet|fl[oö]te|flute|oboe|fagott|bassoon|saxo/i.test(t))sgAdd(g,'e_i',insOf('Blasorchester'),'Stimmen',.6);else if(ks.some(k=>['rep','sop'].includes(k))||(ks.includes('solo')&&ks.some(k=>['hs','h1','h2'].includes(k))))sgAdd(g,'e_i',insOf('Brass Band'),'Stimmen',.6);
 sgAdd(g,'e_i',insOf((x?x.p+' ':'')+fs.map(f=>f.n).join(' ')),'Dateiname',.5)}
// Quelle 2: Noten lesen (schon erkannte Stimmen, sonst Partitur und höchstens zwei weitere PDFs)
async function srcPdf(g,x,fs,say){let r=x?await stHead(x):null;
 if(!r){const sc=q=>/partitur|score|direktion|conductor/i.test(q.n)?0:1;for(const f of[...fs].sort((a,b)=>sc(a)-sc(b)).slice(0,3)){if(SG!==g)return;say(f.n);let q;try{q=await pdfLines(f.h)}catch(e){console.warn('PDF nicht lesbar:',f.n,e);continue}q.f=f.n;if(q.ls.length&&(!q.ocr||titleOf(q.ls))){r=q;break}if(q.ls.length&&!r)r=q}}
 if(!r||!r.ls.length)return;const ls=r.ls.map(l=>l.t),t=titleOf(r.ls),w=r.ocr?.55:.7,all=ls.join(' ')+' '+(r.ex||'');g.ls=ls;g.lf=r.f;
 sgAdd(g,'e_t',t,'Noten',w-.1);const s=parseTxt(ls);for(const[f,,v]of s)sgAdd(g,f,v,'Noten',w);if(!s.some(q=>q[0]==='e_c'))sgAdd(g,'e_c',rightName(r.ls,t),'Noten',w-.2);
 sgAdd(g,'e_du',durIn(all),'Noten',.8);sgAdd(g,'e_d',difIn(all),'Noten',.75);sgAdd(g,'e_i',insOf(all),'Noten',.65);sgAdd(g,'e_g',genOf(ls.join(' ')),'Noten',.4)}
// Quelle 3: eigenes Archiv (gleicher Titel in anderem Ordner, bekannte Schreibweise der Namen, Genre und Besetzung ähnlicher Stücke)
function srcArchive(g,x){const oth=S.data.filter(y=>y!==x),t=sgNow(g,'e_t')||sgBest(g,'e_t'),c=sgNow(g,'e_c')||sgBest(g,'e_c');
 const most=(l,f,src,min,w)=>{const n=new Map();for(const v of l)if(v)n.set(v,(n.get(v)||0)+1);const s=[...n.values()].reduce((a,b)=>a+b,0),b=[...n].sort((a,b)=>b[1]-a[1])[0];if(b&&b[1]>=min&&b[1]/s>=.6)sgAdd(g,f,b[0],src,w)};
 for(const y of oth.filter(y=>t&&titleSim(m(y).title,t)===1).slice(0,3)){const d=m(y);if(c&&d.composer&&!samePerson(c,d.composer))continue;sgAdd(g,'e_c',d.composer,'Archiv',.45);sgAdd(g,'e_g',y.g,'Archiv',.5);sgAdd(g,'e_i',d.instr,'Archiv',.3);if(!c||!d.arranger||samePerson(d.arranger,sgNow(g,'e_a')||sgBest(g,'e_a')||d.arranger)){sgAdd(g,'e_a',d.arranger,'Archiv',.25);sgAdd(g,'e_d',d.difficulty,'Archiv',.35);sgAdd(g,'e_du',d.dur,'Archiv',.35)}}
 for(const[f,k]of[['e_c','composer'],['e_a','arranger']]){const v=sgBest(g,f);if(!v)continue;const n=oth.map(y=>m(y)[k]).find(n=>n&&samePerson(n,v));if(n)sgAdd(g,f,n,'Archiv',.3)}
 if(c)most(oth.filter(y=>m(y).composer&&samePerson(m(y).composer,c)).map(y=>y.g),'e_g','Andere Stücke des Komponisten',2,.35);
 most(oth.map(y=>m(y).instr),'e_i','Meiste Stücke im Archiv',3,.3)}
// Quelle 4: Demoaufnahme in einem Konzert mit diesem Stück
async function srcDemo(g,x){if(!x||typeof audioFor!=='function'||typeof audioDur!=='function')return;for(const c of S.C.filter(c=>inC(c,x)&&(c.audio||c.ha))){if(SG!==g)return;await loadAudio(c);const a=audioFor(c,x);if(!a)continue;const s=a.du||Math.round(await audioDur(a.h));if(s){sgAdd(g,'e_du',s,'Demoaufnahme',.9);return}}}

// Suche starten: zuerst die eigenen Quellen, dann mit dem gefundenen Titel und Komponisten ins Internet
async function sgRun(){const nf=newForm(),x=nf?null:byId(S.sel),fs=nf?[...(orForm()?orFiles():[]),...NF.map(f=>({n:f.name,h:{getFile:async()=>f}}))]:[...x.pdfs,...NF.map(f=>({n:f.name,h:{getFile:async()=>f}}))];
 if(nf&&!fs.length&&!$('#e_t').value.trim())return toast('Zuerst PDFs wählen oder einen Titel eingeben',1);
 const dm=x&&S.C.some(c=>inC(c,x)&&(c.audio||c.ha)),on=typeof ONLINE!=='undefined'?ONLINE.filter(o=>!o.on||o.on()):[];
 const g=SG={key:sgKey(),cand:[],st:[],pick:{},ls:null,run:true,n:2+(fs.length?1:0)+(dm?1:0)+on.length};
 const step=async(n,f)=>{const s={n,s:'run',i:''},k=g.cand.length;g.st.push(s);sgPaint(g);try{await f(i=>{s.i=i;sgPaint(g)});s.s=g.cand.length>k?'ok':'none'}catch(e){console.warn(n,e);s.s='err'}s.i='';sgPaint(g)};
 await step('Namen',async()=>srcNames(g,x,fs));
 if(fs.length)await step('Noten',say=>srcPdf(g,x,fs,say));if(SG!==g)return;
 if(dm)await step('Demoaufnahme',()=>srcDemo(g,x));if(SG!==g)return;
 await step('Archiv',async()=>srcArchive(g,x));
 if(on.length){const t=bareTitle(sgNow(g,'e_t')||sgBest(g,'e_t'));if(t)await Promise.all(on.map(async o=>{const s={n:o.n,s:'run',i:''};g.st.push(s);sgPaint(g);try{const r=await o.f({t,c:sgNow(g,'e_c')||sgBest(g,'e_c'),a:sgNow(g,'e_a')||sgBest(g,'e_a'),i:sgNow(g,'e_i')||sgBest(g,'e_i')},()=>SG!==g);
  // ein Genre, das es im Archiv noch nicht gibt, wird nur bei mehreren Quellen vorgewählt
  for(const[f,v,w,src]of r)sgAdd(g,f,v,src||o.n,f==='e_g'&&!genres().includes(v)?w*.6:w);s.s=r.length?'ok':'none'}catch(e){console.warn(o.n,e);s.s='err';if(e.hint)g.hint=e.hint}sgPaint(g)}))}
 if(SG!==g)return;srcArchive(g,x);g.run=false;sgPaint(g)}

/* ---------- Anzeige ---------- */
const SGI={run:'…',ok:'✓',none:'–',err:'!'},SGT={run:'wird durchsucht',ok:'etwas gefunden',none:'nichts gefunden',err:'nicht erreichbar'};
// Stand der Suche: läuft (mit Balken und den Quellen, auf die sie noch wartet) oder fertig
function sgStat(g){if(!g.run){const n=SGF.filter(([f])=>sgGroups(g,f).length).length;return`<div class="sgst done" role="status"><b>✓ Suche fertig</b><span>${n?`Etwas gefunden bei ${n} von ${SGF.length} Feldern.`:'Leider nichts gefunden.'}</span></div>`}
 const w=g.st.filter(s=>s.s==='run').map(s=>s.n),d=g.st.length-w.length;return`<div class="sgst" role="status"><i class="spin"></i><b>Suche läuft …</b><span>${d} von ${g.n} Quellen fertig${w.length?`, wartet auf ${esc(w.join(', '))}`:''}${w.includes('Verlage')?' (kann bis zu 2 Minuten dauern)':''}</span><progress max="${g.n}" value="${d}"></progress></div>`}
function sgHtml(){const g=SG;if(!g||g.key!==(newForm()?'neu':S.sel))return'';
 const rows=SGF.map(([f,l])=>{const gr=sgGroups(g,f),now=sgNow(g,f),sel=sgSel(g,f,gr);
  return`<div class="sgr"><b>${l}</b><div class="sgc">${now?`<button class="sgo ${sel?'':'on'}" data-a="sgPick" data-v="${f}|" aria-pressed="${!sel}">${esc(sgShow(f,now))}<small>bisher</small></button>`:''}${gr.filter(q=>!now||!(String(sgShow(f,q.v))===String(sgShow(f,now)))).map(q=>{const i=g.vals.push([f,q.v])-1;return`<button class="sgo ${sel===q?'on':''}" data-a="sgPick" data-v="${f}|${i}" aria-pressed="${sel===q}">${esc(sgShow(f,q.v))}<small>${esc(q.src.join(', '))} · ${q.p>=.7?'gut belegt':q.p>=.4?'wahrscheinlich':'unsicher'}</small></button>`}).join('')||(now?'':`<span class="mu">${g.run?'Wird gesucht …':'Nichts gefunden'}</span>`)}</div></div>`});
 const n=SGF.filter(([f])=>sgSel(g,f,sgGroups(g,f))).length;
 return`<div class="p10 pan sgp">${sgStat(g)}<div class="sgs mu">${g.st.map(s=>`<span class="${s.s}" title="${esc(SGT[s.s])}">${SGI[s.s]} ${esc(s.n)}${s.i?` («${esc(s.i)}»)`:''}</span>`).join('')}</div>${g.hint?`<p class="mu mb6">${esc(g.hint)}</p>`:''}${rows.join('')}${typeof selfHtml==='function'?selfHtml(bareTitle(sgNow(g,'e_t')||sgBest(g,'e_t'))):''}<div class="row mt8"><button class="b" data-a="sgUse" ${n?'':'disabled'}>${n?pl(n,'Vorschlag','Vorschläge')+' übernehmen':'Nichts ausgewählt'}</button><button class="b" data-a="sgClose">${g.run?'Abbrechen':'Schliessen'}</button></div>${g.ls?`<details class="mt8" ${g.open?'open':''}><summary class="mu">Gelesene Zeilen aus «${esc(g.lf)}» (T = Titel, K = Komponist, A = Arrangeur)</summary>${g.ls.map((l,i)=>`<div class="it"><span class="mu">${esc(l)}</span>${[['t','T','Titel'],['c','K','Komponist'],['a','A','Arrangeur']].map(([k,b,n])=>`<button class="mini" data-a="useL" data-v="${k}|${i}" title="Als ${n}">${b}</button>`).join('')}</div>`).join('')}</details>`:''}</div>`}
function sgPaint(g){if(SG!==g)return;const e=$('#sug');if(!e||g.key!==sgKey())return;const d=e.querySelector('details');g.open=!!(d&&d.open);g.vals=[];e.innerHTML=sgHtml();sgBtn()}
// der Knopf selbst zeigt auch, dass die Suche läuft
function sgBtn(){const b=document.querySelector('[data-a="sgFind"]'),r=!!(SG&&SG.run&&SG.key===sgKey());if(!b)return;b.disabled=r;b.innerHTML=r?'<i class="spin"></i> Sucht …':'Angaben suchen'}
Object.assign(A,{
 sgFind(){return sgRun()},
 sgClose(){SG=null;const e=$('#sug');if(e)e.innerHTML='';sgBtn()},
 sgPick(v){const[f,i]=v.split('|');if(!SG)return;const val=i===''?null:SG.vals[+i][1],s=sgSel(SG,f,sgGroups(SG,f));SG.pick[f]=val!==null&&s&&sameVal(f,s.v,val)?null:val;sgPaint(SG)},
 sgUse(){const g=SG;if(!g)return;let n=0;for(const[f]of SGF){const s=sgSel(g,f,sgGroups(g,f)),e=$('#'+f);if(!s||!e)continue;n++;
   if(f==='e_g'){const ex=genres().includes(s.v);e.value=ex?s.v:'';$('#e_ngw').hidden=ex;if(!ex)$('#e_ng').value=s.v}else e.value=f==='e_du'?fmtDur(s.v):s.v}
  A.sgClose();orHint();toast(pl(n,'Angabe','Angaben')+' übernommen, bitte prüfen und speichern')},
 useL(v){const[t,i]=v.split('|');if(SG&&SG.ls)$(t==='t'?'#e_t':t==='c'?'#e_c':'#e_a').value=SG.ls[+i];if(SG)sgPaint(SG)},
 // «Neues Stück»: leere Felder gleich aus dem Namen der ersten Datei füllen
 sgName(){const f=NF[0];if(!f)return;const p=parseName(f.name);for(const[i,v]of[['e_t',p.t],['e_c',p.c],['e_a',p.a]]){const e=$('#'+i);if(e&&!e.value&&v)e.value=v}},
});
SAFE.add('sgPick');SAFE.add('sgUse');SAFE.add('sgClose');SAFE.add('useL');
