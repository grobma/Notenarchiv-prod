// Kern für Notenstimmen (aus «Notendruck» übernommen): Besetzung, Stimmenerkennung, Seitenanalyse mit Texterkennung,
// Bereiche und Schnittlinien, Stimmen über mehrere Seiten, PDF einer Stimme erzeugen. Keine Oberfläche.
// Die Bibliotheken in lib/ (pdf.js, pdf-lib, Tesseract) werden erst mit needLib() geladen.

/* ---------- Bibliotheken bei Bedarf laden ---------- */
const LIBS={pdf:'lib/pdf.min.js',pdflib:'lib/pdf-lib.min.js',ocr:'lib/tesseract.min.js'},LP={};
const libUrl=p=>new URL(p,location.href).href;
const loadJs=src=>new Promise((o,e)=>{const s=document.createElement('script');s.src=src;s.onload=o;s.onerror=()=>{s.remove();e(new Error('Bibliothek konnte nicht geladen werden ('+src+'). Bitte Internetverbindung prüfen.'))};document.head.appendChild(s)});
async function needLib(...ks){await Promise.all(ks.map(k=>LP[k]||(LP[k]=loadJs(LIBS[k]).catch(e=>{delete LP[k];throw e}))));if(window.pdfjsLib&&!pdfjsLib.GlobalWorkerOptions.workerSrc)pdfjsLib.GlobalWorkerOptions.workerSrc=libUrl('lib/pdf.worker.min.js')}

/* ---------- Besetzung ---------- */
// Register mit Stimmen. k: Schlüssel (eingebaute Erkennung für die Brass-Band-Schlüssel), n: Name, w: zusätzliche Suchwörter,
// c: Standardanzahl beim Drucken (fehlt: 1)
const BES_BB=[
 {g:'Cornets',v:[{k:'sop',c:1,n:'Es-Sopran-Cornet'},{k:'solo',c:4,n:'Solo-Cornet'},{k:'rep',c:1,n:'Repiano-Cornet'},{k:'c2',c:2,n:'2. Cornet'},{k:'c3',c:2,n:'3. Cornet'},{k:'flg',c:1,n:'Flügelhorn'}]},
 {g:'Hörner und Mittelstimmen',v:[{k:'hs',c:1,n:'Solo-Es-Horn'},{k:'h1',c:1,n:'1. Es-Horn'},{k:'h2',c:1,n:'2. Es-Horn'},{k:'b1',c:1,n:'1. Bariton'},{k:'b2',c:1,n:'2. Bariton'},{k:'eu',c:2,n:'Euphonium'}]},
 {g:'Posaunen',v:[{k:'t1',c:1,n:'1. Posaune'},{k:'t2',c:1,n:'2. Posaune'},{k:'bt',c:1,n:'Bassposaune'}]},
 {g:'Bässe',v:[{k:'eb',c:2,n:'Es-Bass'},{k:'bb',c:2,n:'B-Bass'}]},
 {g:'Percussion',v:[{k:'pc',c:2,n:'Percussion'}]},
 {g:'Dirigent',v:[{k:'sc',c:1,n:'Partitur'}]}];
const BN=Object.fromEntries(BES_BB.flatMap(g=>g.v.map(v=>[v.k,v.n])));
const bes=()=>(S.M.cfg&&Array.isArray(S.M.cfg.bes))?S.M.cfg.bes:BES_BB;
// Vorlagen für die Besetzung (für alle in _notenarchiv.json unter cfg.tpl: [{n: Name, bes}]); ohne gespeicherte Vorlagen: Brass Band
const tpls=()=>(S.M.cfg&&Array.isArray(S.M.cfg.tpl))?S.M.cfg.tpl:[{n:'Brass Band',bes:BES_BB}];
// aus Korrekturen gelernt (cfg.learn): gelesene Beschriftung (normLabel) → Schlüssel, '' = keine Stimme
const learned=()=>(S.M.cfg&&S.M.cfg.learn)||{};
const besVoices=()=>bes().flatMap(g=>g.v.map(v=>({...v,g:g.g})));
// Name eines Schlüssels: «c2», «pc#2» (zweite Percussion-Stimme), «x:Alphorn» (eigener Name)
const vName=k=>{const[b,n]=String(k).split('#'),v=besVoices().find(x=>x.k===b),nm=b.startsWith('x:')?b.slice(2):v?v.n:BN[b]||b;return n?(/\d/.test(nm)?`${nm} (${n})`:`${nm} ${n}`):nm};
const vBase=k=>String(k).split('#')[0];
// Stimmen der Besetzung, die in einer Liste von Schlüsseln fehlen
const vMissing=ks=>{const h=new Set(ks.map(vBase));return besVoices().filter(v=>!h.has(v.k)).map(v=>v.n)};
const scoreKey=()=>besVoices().some(v=>v.k==='sc')?'sc':'x:Partitur';

/* ---------- Stimmenerkennung aus einer Beschriftung ---------- */
const KW=['CORNET','KORNETT','PISTON','TROMPETE','TRUMPET','FLUGELHORN','BUGLE','TENORHORN','HORN','BARITON','BARITONE','EUPHONIUM','POSAUNE','TROMBONE','BASS','TUBA','SOPRANO','SOPRAN','REPIANO','PERCUSSION','SCHLAGZEUG','PAUKEN','TIMPANI','GLOCKENSPIEL','XYLOPHON','DRUMS','SCORE','PARTITUR','DIREKTION'];
function lev(a,b){if(a===b)return 0;const m=a.length,n=b.length;let pr=Array.from({length:n+1},(_,j)=>j);
 for(let i=1;i<=m;i++){const cu=[i];for(let j=1;j<=n;j++)cu[j]=Math.min(pr[j]+1,cu[j-1]+1,pr[j-1]+(a[i-1]===b[j-1]?0:1));pr=cu}return pr[n]}
// Lesefehler tolerieren: längere Wörter durch den ähnlichsten Instrumentennamen ersetzen
function fuzzyFix(raw){
 return raw.toUpperCase().replace(/[ÄÀ]/g,'A').replace(/[ÜÚ]/g,'U').replace(/[ÖÓ]/g,'O').replace(/[A-Z]{6,}/g,w=>{
  if(KW.includes(w))return w;
  let best=null,bd=99;for(const k of KW){if(k.length<6)continue;const d=lev(w,k);if(d<bd){bd=d;best=k}}
  if(bd<=Math.floor(w.length*.25))return best;
  const f=KW.find(k=>k.length>w.length&&(k.includes(w.slice(1))||k.includes(w.slice(0,-1))));if(f)return f;
  return w});
}
// eingebaute Erkennung für Brass Band; liefert einen Schlüssel aus BES_BB oder null
// römische Nummern, wie die Texterkennung sie liest: «|», «l», «1» und Mischungen davon als I, II, III (z. B. «Il», «I1» = II)
const romanTok=s=>String(s).replace(/(^|\s)([|Il1!]{1,3})(?=\s|$)/g,(m,a,b)=>a+'I'.repeat(b.length));
function matchVoice(raw){
 raw=fuzzyFix(romanTok(raw).replace(/[-–]\s*\d+\s*[-–]/g,' '));   // Seitenzahl «- 2 -» ist keine Stimmennummer
 const t=' '+raw.toUpperCase().replace(/[ÄÀ]/g,'A').replace(/Ü/g,'U').replace(/COMET/g,'CORNET').replace(/TROMP/g,'CORNET TROMP').replace(/[^A-Z0-9 ]/g,' ').replace(/\s+/g,' ').replace(/ BASE /g,' BASS ').replace(/ B0 /g,' BB ')+' ';
 const has=w=>t.includes(' '+w);
 const ord=()=>/ (2|2ND|ND|2D|ZND|IND|II|SECOND|ZWEITE)/.test(t)?2:/ (3|3RD|RD|III|THIRD|DRITTE)/.test(t)?3:/ (1|1ST|IST|LST|ST|I|FIRST|ERSTE)/.test(t)?1:0;
 if(/ (FULL )?SCORE|PARTITUR|DIREKTION|CONDUCTOR/.test(t))return'sc';
 if(has('FLUGEL')||has('FLUEGEL')||has('FLUGL')||has('BUGLE'))return'flg';
 if(has('SOPRAN')&&!has('SAXOPHON'))return'sop';
 if(has('REPIAN')||has('RIPIEN'))return'rep';
 if(has('TENORHORN')){if(/ IN (ES|EB) /.test(t))return ord()===2?'h2':'h1';return ord()===2?'b2':'b1'}
 if(has('PISTON'))return/ IN (ES|EB) /.test(t)?'sop':ord()===2?'c2':ord()===3?'c3':'solo';
 if(has('TUBA'))return/ IN (B|BB) /.test(t)?'bb':'eb';
 if(has('EUPHON'))return'eu';
 if(has('TIMP')||has('PAUKE')||has('PERCUS')||has('SCHLAG')||has('DRUM')||has('GLOCKEN')||has('XYLO')||has('MARIMBA')||has('VIBRA'))return'pc';
 if(/BASS ?TROM|BASS ?POSAUN/.test(t))return'bt';
 if(has('TROMB')||has('POSAUN'))return ord()===2?'t2':'t1';
 if(has('BARIT'))return ord()===2?'b2':'b1';
 if(has('CORNET')||has('KORNET')){if(/ (E|EB|ES|E FLAT|EFLAT|SOP) CORNET/.test(t)||has('SOP '))return'sop';if(has('SOLO'))return'solo';if(/ IN (ES|EB) /.test(t))return'sop';const o=ord();return o===2?'c2':o===3?'c3':'solo'}
 if(/HORN|HOM |HORM/.test(t)){if(has('SOLO'))return'hs';return ord()===2?'h2':'h1'}
 if(/BASS|BAS5/.test(t)){if(/ IN (B|BB) /.test(t))return'bb';if(/ IN (ES|EB) /.test(t))return'eb';const q=t.match(/ (\S+) BAS/);const c=q?q[1][0]:'';return c==='B'||c==='8'?'bb':'eb'}
 return null;
}
// musste die Erkennung raten? (Nummer oder Stimmung fehlt)
function isUnsure(raw,v){
 const t=' '+romanTok(raw).toUpperCase().replace(/[^A-Z0-9 ]/g,' ').replace(/\s+/g,' ')+' ';
 if(v==='solo')return!/ SOLO /.test(t)&&!/ (1|1ST|IST|FIRST) /.test(t);
 if(['h1','t1','b1'].includes(v))return!/ (1|1ST|IST|LST|FIRST|ERSTE|I) /.test(t);
 if(v==='eb')return!/ (E|EB|ES|E FLAT|EFLAT|EP)( |-)?BAS| IN (ES|EB) /.test(t);
 if(v==='bb')return!/ (B|BB|8B|B FLAT|BFLAT)( |-)?BAS| IN (B|BB) /.test(t);
 return false;
}
function normLabel(t){return String(t||'').toUpperCase().replace(/[ÄÀÁ]/g,'A').replace(/[ÖÓ]/g,'O').replace(/[ÜÚ]/g,'U')
 .replace(/COMET/g,'CORNET').replace(/\bTROMP(ETE|ET)?\b\.?/g,'TROMPETE').replace(/[^A-Z0-9+]/g,' ').replace(/\s+/g,' ').trim()}
// Stimme zu einer Beschriftung in der aktuellen Besetzung: zuerst eigene Suchwörter (längstes gewinnt), dann eingebaute Erkennung
function voiceOf(t){const L=learned(),q=normLabel(t),vs=besVoices();
 if(q&&Object.prototype.hasOwnProperty.call(L,q)){const k=L[q];return k&&(k.startsWith('x:')||vs.some(v=>v.k===k))?k:null}
 const n=' '+q+' ';let best=null,bl=0;
 for(const v of vs)for(const w of v.w||[]){const q=normLabel(w);if(q&&q.length>bl&&n.includes(' '+q+' ')){best=v.k;bl=q.length}}
 if(best)return best;
 const k=matchVoice(t);return k&&vs.some(v=>v.k===k)?k:null}
const TITLE_RX=/\b(duet|duett|trio|quartet|quartett|feature|featuring|concerto|konzert|solo for|solo mit|arranged|arr\.|copyright)\b/i;

/* ---------- Sitzung: geladene PDFs eines Stücks und ihre Seiten ---------- */
// NT.docs: [{n: Dateiname, mod, bytes, pdf, layout, score}]
// NT.pages: [{d, i, base, fix, rot, w, h, paper, probe, lines, H, wh, th, mid, cutMode, regions, cuts, warn, err}]
// NT.ovr: Bereich (sigR) → {items:[{v}]}, von Hand gesetzte Instrumente; NT.segs/NT.asg: Stimmen-Einheiten und Zuteilung
let NT=null;
const ntNew=()=>({docs:[],pages:[],ovr:new Map(),segs:[],asg:{}});
const sigR=(P,y0)=>NT.docs[P.d].n+':'+P.i+':'+(+y0).toFixed(3)+(P.hx?':'+P.hx[0].toFixed(3):'');
// Seitenname, bei geteilten Seiten (P.hx, z. B. zwei A4-Stimmen auf einem A3-Blatt) mit «links»/«rechts»
const pgName=P=>P.i+(P.hx?(P.hx[0]<.01?' links':' rechts'):'');

/* ---------- Texterkennung (2 parallel) ---------- */
// Anzahl paralleler Texterkennungen: Kerne - 1, mindestens 2, höchstens 4 (wenig Arbeitsspeicher: 2)
const NW=(navigator.deviceMemory&&navigator.deviceMemory<=4)?2:Math.min(4,Math.max(2,(navigator.hardwareConcurrency||2)-1));
const ocrW=[];
const mkOcr=()=>Tesseract.createWorker('eng',1,{workerPath:libUrl('lib/ocr-worker.js'),corePath:'https://local/core',langPath:'https://local/lang',cacheMethod:'none',workerBlobURL:false});
// i: Nummer im gemeinsamen Vorrat oder ein eigener Worker (mkOcr, z. B. für die Erkennung im Hintergrund)
const getOcr=i=>typeof i==='object'&&i?i:ocrW[i]||(ocrW[i]=mkOcr());
async function ntFree(){const l=ocrW.splice(0);for(const w of l)if(w)try{await(await w).terminate()}catch{}}
// hx: [x0, x1] nur diesen waagrechten Teil der (gedrehten) Seite zeichnen
async function renderTo(page,rot,scale,hx){
 const vp=page.getViewport({scale,rotation:rot}),c=document.createElement('canvas'),x0=hx?hx[0]:0,x1=hx?hx[1]:1;
 c.width=Math.round(vp.width*(x1-x0));c.height=Math.round(vp.height);
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
 await page.render({canvasContext:ctx,viewport:vp,...(x0?{transform:[1,0,0,1,-vp.width*x0,0]}:{})}).promise;return c}
// Grösse einer (Teil-)Seite in Punkten
const pgSize=(page,P)=>{const v=page.getViewport({scale:1,rotation:P.rot});return{width:v.width*(P.hx?P.hx[1]-P.hx[0]:1),height:v.height}};
// Notenlinien waagrecht? sonst Seite um 90° gedreht
async function staffAxis(page,rot){
 const v1=page.getViewport({scale:1,rotation:rot}),c=await renderTo(page,rot,700/Math.max(v1.width,v1.height));
 const W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,row=new Float32Array(H),col=new Float32Array(W);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(d[(y*W+x)*4]<190){row[y]++;col[x]++}}
 let rs=0,cs=0;for(let y=0;y<H;y++)if(row[y]>W*.45)rs++;for(let x=0;x<W;x++)if(col[x]>H*.45)cs++;
 return cs>rs*1.5&&cs>=5?'v':'h'}
// Zeile an grossen Wortabständen auftrennen (Beschriftung links, «Arranged by» rechts)
function chunks(l,W){const out=[];let cur=null;
 for(const w of l.words){if(cur&&(w.bbox.x0-cur.x1)>W*.08){out.push(cur);cur=null}
  if(!cur)cur={t:w.text,x0:w.bbox.x0,x1:w.bbox.x1,y0:w.bbox.y0,y1:w.bbox.y1,c:[w.confidence]};
  else{cur.t+=' '+w.text;cur.x1=w.bbox.x1;cur.y0=Math.min(cur.y0,w.bbox.y0);cur.y1=Math.max(cur.y1,w.bbox.y1);cur.c.push(w.confidence)}}
 if(cur)out.push(cur);
 return out.map(c=>({...c,conf:c.c.reduce((a,b)=>a+b,0)/c.c.length,n:c.t.split(' ').length}))}
const linesOf=data=>{const o=[];for(const b of data.blocks||[])for(const p of b.paragraphs)for(const l of p.lines)o.push(l);return o};
// Probe aus den gelesenen Zeilen: Stimme oben links, Lesbarkeit oben links (conf) und auf der ganzen Seite (all)
function probeOf(P){const top=P.w>P.h?.6:.35;let v=null,t='',sum=0,nl=0,sa=0,na=0;
 for(const l of P.lines){const le=(l.t.match(/\p{L}/gu)||[]).length;if(le>=3){sa+=l.conf;na++}
  if(l.x0>.45||l.y0>top)continue;if(le>=3){sum+=l.conf;nl++}
  if(!v&&l.conf>=50&&l.n<=6&&!TITLE_RX.test(l.t)){const m=voiceOf(l.t);if(m){v=m;t=l.t}}}
 return{v,t,conf:nl?sum/nl:0,all:na?sa/na:0,na}}
// Bilder einer Seite: kleine Vorschau und mittlere Ansicht
function thumbs(P,c){const mk=w=>{const t=document.createElement('canvas');t.width=w;t.height=Math.round(c.height*w/c.width);t.getContext('2d').drawImage(c,0,0,t.width,t.height);return t.toDataURL('image/jpeg',.72)};P.th=mk(170);P.mid=mk(480)}
// Seite lesen: Zeilen mit Lage, weisse Zeilen (für Schnittlinien) und Vorschaubilder.
// Schnell: Die Notensysteme (Zeilen mit langen waagrechten Linien) werden nicht gelesen, nur die Streifen dazwischen,
// wo Titel, Stimmen-Beschriftungen und Kopfzeilen stehen. Ohne erkennbare Notensysteme wird die ganze Seite gelesen.
async function readFull(P,page,wi){
 const v1=pgSize(page,P),c=await renderTo(page,P.rot,1240/Math.min(v1.width,v1.height),P.hx);
 const W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,half=W/2,dark=new Uint16Array(H),wh=[];let s=-1;
 for(let y=0;y<=H;y++){let white=false;if(y<H){let n=0;for(let x=0;x<W;x+=2)if(d[(y*W+x)*4]<160)n++;dark[y]=n;white=n/half<.004}if(white&&s<0)s=y;if(!white&&s>=0){wh.push([s,y]);s=-1}}
 thumbs(P,c);
 const sys=[];for(let y=0;y<H;y++)if(dark[y]>half*.35){const g=sys[sys.length-1];if(g&&y-g[1]<H*.02)g[1]=y;else sys.push([y,y])}
 const mus=sys.filter(g=>g[1]-g[0]>=H*.008),w=await getOcr(wi),out=[];
 const rd=async img=>{const r=await w.recognize(img,{},{blocks:true});return linesOf(r.data).flatMap(l=>chunks(l,W))};
 if(mus.length<2)out.push(...await rd(c));
 else{const lim=half*.004,B=[];let a=0;
  // Rand um jedes System (Notenhälse, Balken): halbe Systemhöhe, höchstens 1.2 % der Seitenhöhe
  for(const[g0,g1]of[...mus,[H,H]]){const m=Math.min(Math.round(H*.012),Math.round((g1-g0)/2));let a0=Math.max(0,a),b0=Math.min(H,g0-m);a=g1+m;
   while(a0<b0&&dark[a0]<=lim)a0++;while(b0>a0&&dark[b0-1]<=lim)b0--;if(b0-a0<10)continue;
   B.push([Math.max(0,a0-6),Math.min(H,b0+6)])}
  // Gelesen werden nur der Kopf der Seite und auffällig grosse Lücken (dort stehen Titel und Stimmen-Beschriftungen,
  // z. B. die zweite Stimme auf einer geteilten Seite). Normale Lücken zwischen Systemen enthalten nur Dynamik und Notenhälse.
  const hs=B.slice(1).map(([a0,b0])=>b0-a0).sort((p,q)=>p-q),med=hs.length?hs[hs.length>>1]:0;
  B.splice(0,B.length,...B.filter(([a0,b0],i)=>i===0&&a0<H*.5||b0-a0>=Math.max(H*.04,med*1.4)));
  // alle Streifen untereinander in ein Bild (mit weissem Abstand) und in einem Durchgang lesen; das ist viel schneller
  // als jeder Streifen einzeln. Die Option «rectangle» von Tesseract liefert hier falsche Ergebnisse.
  if(B.length){const G=24,img=document.createElement('canvas'),map=[];img.width=W;img.height=B.reduce((t,[a0,b0])=>t+b0-a0+G,G);
   const x=img.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,img.height);let y=G;
   for(const[a0,b0]of B){x.drawImage(c,0,a0,W,b0-a0,0,y,W,b0-a0);map.push([y,y+b0-a0,a0]);y+=b0-a0+G}
   for(const k of await rd(img)){const mc=(k.y0+k.y1)/2,q=map.find(([s0,s1])=>mc>=s0-G/2&&mc<s1+G/2);if(q)out.push({...k,y0:k.y0-q[0]+q[2],y1:k.y1-q[0]+q[2]})}}}
 P.lines=out.map(c=>({t:c.t.trim(),conf:c.conf,n:c.n,x0:c.x0/W,x1:c.x1/W,y0:c.y0/H,y1:c.y1/H})).filter(l=>l.t).sort((a,b)=>a.y0-b.y0||a.x0-b.x0);
 P.H=H;P.wh=wh}
function paper(w,h){
 const L=Math.max(w,h),Sm=Math.min(w,h),near=(a,b)=>Math.abs(a-b)<b*.06;
 const nm=near(L,842)&&near(Sm,595)?'A4':near(L,595)&&near(Sm,420)?'A5':near(L,1191)&&near(Sm,842)?'A3':near(L,792)&&near(Sm,612)?'Letter':Math.round(Sm/2.835)+'×'+Math.round(L/2.835)+' mm';
 return{nm,q:w>h}}
const fmtTxt=P=>`${P.paper.nm} ${P.paper.q?'quer':'hoch'}`;
// eine Seite analysieren; fix = von Hand gesetzte Drehung. Lage: Notenlinien waagrecht? Dann normal lesen;
// nur wenn kaum etwas lesbar ist und keine Stimme gefunden wurde, auch um 180° gedreht versuchen.
async function analyzePage(P,wi,fix){
 const page=await(P.pdf||NT.docs[P.d].pdf).getPage(P.i),base=page.rotate||0;   // P.pdf: Seite ausserhalb der Sitzung NT (Hintergrund)
 const run=async f=>{const T={d:P.d,i:P.i,hx:P.hx,base,fix:f,rot:(base+f)%360},vp=pgSize(page,T);T.w=vp.width;T.h=vp.height;T.paper=paper(T.w,T.h);await readFull(T,page,wi);T.probe=probeOf(T);return T};
 let T;
 if(fix===undefined){const cand=(await staffAxis(page,base))==='v'?[90,270]:[0,180];T=await run(cand[0]);
  // Partitur (P.sc): Lage nur aus den Notenlinien, nicht raten (Beschriftungen einer Partitur sind dafür zu unsicher)
  if(!P.sc&&!T.probe.v&&T.probe.na>=2&&T.probe.all<55){const U=await run(cand[1]);if(U.probe.v||U.probe.all>T.probe.all+15)T=U}}
 else T=await run(fix);
 for(const k of['base','fix','rot','w','h','paper','lines','H','wh','th','mid','probe'])P[k]=T[k];P.err=false;P.big=null;
 P.sx=fix===undefined&&!P.hx&&P.split!==false?await gutter(page,P.rot):null}
// Zwei Stimmen nebeneinander auf einem Querblatt (z. B. 2× A4 auf A3)? Liefert die Lage der Mittelspalte (Anteil der
// Breite) oder null. Bedingung: Querformat, links und rechts je mehrere Notenlinien, und zwischen 35 und 65 % eine Spalte,
// in der die Notenlinien unterbrochen sind. Ein Falz oder Schatten in der Mitte (schmale dunkle Linie) stört nicht.
// Eine Partitur im Querformat, deren Notenlinien über die ganze Breite gehen, wird nicht geteilt.
async function gutter(page,rot){const v1=page.getViewport({scale:1,rotation:rot});if(v1.width<v1.height*1.2)return null;
 const c=await renderTo(page,rot,1600/v1.width),W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,g=new Uint8Array(W*H),h=W>>1;
 for(let p=0;p<W*H;p++)g[p]=(d[p*4]+d[p*4+1]+d[p*4+2])<600?1:0;
 // Notenlinien-Zeilen je Hälfte (dünne Linien liegen oft auf zwei Pixelzeilen: Zeile y oder y+1 zählt)
 const rows=[];let nl=0,nr=0;
 for(let y=0;y<H-1;y++){let l=0,r=0;const o=y*W;for(let x=0;x<W;x++){if(g[o+x]||g[o+W+x]){if(x<h)l++;else r++}}
  const L=l>h*.3&&l<h*.97,R=r>h*.3&&r<h*.97;if(L)nl++;if(R)nr++;if(L||R)rows.push(y)}
 if(nl<5||nr<5)return null;
 // pro Spalte: wie viele dieser Zeilen sind dort dunkel? In der Mittelspalte fast keine.
 const x0=Math.round(W*.35),x1=Math.round(W*.65),lim=rows.length*.1,hit=[];
 for(let x=x0;x<=x1;x++){let n=0;for(const y of rows)if(g[y*W+x]||g[y*W+W+x])n++;hit.push(n<=lim)}
 // längste freie Strecke, schmale dunkle Stellen (Falz) bis 1 % der Breite überbrücken
 const gap=Math.max(3,Math.round(W*.01));let best=null,a=-1,last=-1;
 for(let k=0;k<=hit.length;k++){if(k<hit.length&&hit[k]){if(a<0||k-last>gap+1)a=k;last=k;const w=last-a+1;if(!best||w>best.w)best={a,b:last,w}}}
 if(!best||best.w<W*.012)return null;
 return +((x0+(best.a+best.b)/2)/W).toFixed(4)}
// Seite analysieren und, falls nötig, in zwei Hälften teilen (list: Seitenliste, in die die rechte Hälfte kommt);
// liefert die zusätzlich entstandene Seite oder null
async function ntAnalyze(P,wi,list){await analyzePage(P,wi);if(!P.sx)return null;const s=P.sx;P.sx=null;return ntHalve(P,s,wi,list)}
// Seite P bei s (Anteil der Breite) in zwei Hälften teilen und beide neu lesen; die rechte Hälfte kommt nach P in list
async function ntHalve(P,s,wi,list){const Q={d:P.d,i:P.i,pdf:P.pdf,sc:P.sc,cutMode:'auto',regions:[],cuts:[],warn:[],hx:[s,1]};P.hx=[0,s];
 list.splice(list.indexOf(P)+1,0,Q);await analyzePage(P,wi,P.fix||0);await analyzePage(Q,wi,P.fix||0);return Q}
// Vorschaubilder ohne Texterkennung (beim Laden einer gespeicherten Erkennung)
async function ntThumb(P){const page=await NT.docs[P.d].pdf.getPage(P.i),v1=pgSize(page,P);thumbs(P,await renderTo(page,P.rot,480/v1.width,P.hx))}
async function ntBig(P){if(P.big)return P.big;const page=await NT.docs[P.d].pdf.getPage(P.i),c=await renderTo(page,P.rot,1100/Math.max(P.w,P.h),P.hx);return P.big=c.toDataURL('image/jpeg',.85)}

/* ---------- Beschriftungen, Bereiche, Schnitt ---------- */
function labelsOf(P){
 const labs=[],raws=[];
 for(const l of P.lines||[]){
  if(TITLE_RX.test(l.t))continue;
  // schwach gelesen: nur ein kurzes Instrumentenwort links oben (z. B. «Timp») zählt, als unsicher
  const weak=l.conf<50;if(weak&&!(l.conf>=10&&l.n<=2&&l.x0<.15&&l.y0<.2&&/^\p{L}{4,}\.?$/u.test(l.t.replace(/\s/g,''))))continue;
  const y=(l.y0+l.y1)/2,h=l.y1-l.y0,v=l.n<=6?voiceOf(l.t):null;
  if(v)labs.push({v,items:[{v}],t:l.t,y,x:l.x0,h,unsure:l.conf<70||isUnsure(l.t,v)});
  else if(weak)continue;
  else{const ch=l.t.replace(/\s/g,''),le=(ch.match(/\p{L}/gu)||[]).length;
   if(l.x0<.15&&l.n<=4&&le>=4&&le/ch.length>=.8&&l.conf>=60&&!/andante|allegro|moderato|tempo|march|marsch|mute|straight|harmon|cup|open|muted|solo$|rit|rall|accel|cresc|dim|tutti|maestoso|lento|vivace|presto|largo|fine|coda|trio|segno|divisi|unis|sempre|poco|molto|legato|staccato|marcato|espress|dolce|swing|fill|break/i.test(l.t))raws.push({t:l.t,y,x:l.x0,h})}
 }
 const pv=P.probe&&P.probe.v&&besVoices().some(v=>v.k===P.probe.v)?P.probe.v:null;
 if(pv&&!labs.some(l=>l.y<.4&&l.t===P.probe.t)&&!labs.some(l=>l.v===pv&&l.y<.4)){
  const ln=(P.lines||[]).find(l=>l.t===P.probe.t);
  labs.push({t:P.probe.t,y:ln?(ln.y0+ln.y1)/2:.15,x:ln?ln.x0:.05,h:ln?ln.y1-ln.y0:Math.max(.012,...labs.map(l=>l.h)),v:pv,items:[{v:pv}],unsure:isUnsure(P.probe.t,pv)})}
 const maxH=Math.max(0,...labs.map(l=>l.h));labs.forEach(l=>l.small=l.h<maxH*.65);
 return{labs,raws}}
// längste weisse Zeilenfolge zwischen a und b (relativ); null wenn keine saubere Lücke
function gap(P,a,b){if(!P.H)return null;const H=P.H,y0=Math.max(0,Math.floor(a*H)),y1=Math.min(H,Math.ceil(b*H));let best=null;
 for(const[s,e]of P.wh||[]){const s2=Math.max(s,y0),e2=Math.min(e,y1);if(e2-s2>0&&(!best||e2-s2>best.len))best={len:e2-s2,c:(s2+e2)/2}}
 return best&&best.len>=H*.006?best.c/H:null}
const whereTxt=(x,y)=>(y<.33?'oben':y<.66?'Mitte':'unten')+' '+(x<.33?'links':x>.66?'rechts':'Mitte');
// gleiche Titelzeile weiter unten = zweiter Kopf (z. B. zwei Marschkarten auf einer Seite)
function titleRepeat(P){
 const CUE=/mute|muted|andante|allegro|moderato|tempo|solo|tutti|cresc|dim|rit|straight|open|cup|harmon/i;
 const ok=l=>{const c=(l.x0+l.x1)/2;return l.conf>=40&&(l.t.match(/\p{L}/gu)||[]).length>=8&&c>.2&&c<.8&&!CUE.test(l.t)};
 const ls=P.lines||[],head=ls.filter(l=>l.y0<.2&&ok(l));if(!head.length)return null;
 const maxH=Math.max(...head.map(l=>l.y1-l.y0)),titles=head.filter(l=>l.y1-l.y0>=maxH*.7),words=t=>normLabel(t).split(' ').filter(w=>w.length>=4);
 for(const l of ls){if(l.y0<.35||l.y0>.85||!ok(l))continue;const n=normLabel(l.t),hh=l.y1-l.y0,wn=words(l.t);
  if(titles.some(t=>{const tn=normLabel(t.t),th=t.y1-t.y0;if(hh<th*.6||hh>th*1.6)return false;
   if(lev(tn,n)<=Math.max(2,Math.floor(n.length*.3)))return true;
   const tw=words(t.t);return wn.filter(w=>tw.some(x=>lev(x,w)<=1)).length>=2}))return l.y0}
 return null}
// Bereiche einer Seite bilden; Vorlage der Datei: auto | one | two | card; P.cutMode: auto | none | force | manual (P.mcuts)
function regionsOf(P,demote,layout){
 const{labs,raws}=labelsOf(P),dm=l=>demote.has(l.v+'@'+Math.round(l.y*10));
 const prim=labs.filter(l=>!l.small&&!dm(l)).sort((a,b)=>a.y-b.y),small=labs.filter(l=>l.small||dm(l));
 const cl=[];for(const l of prim){const c=cl[cl.length-1];if(c&&l.y-c.y<.1)c.ls.push(l);else cl.push({y:l.y,ls:[l]})}
 P.warn=[];
 const mk=(y0,y1)=>{const ls=cl.filter(c=>c.y>=y0&&c.y<y1).flatMap(c=>c.ls),first=ls[0];
  const notes=small.filter(s=>s.y>=y0&&s.y<y1).map(s=>`${s.small?'kleiner Hinweis':'Kopfzeile'} «${s.t}» (${s.items.map(i=>vName(i.v)).join(' + ')})`);
  let r=null;if(!ls.length){const rw=raws.find(w=>w.y>=y0&&w.y<y0+.3);if(rw)r=rw.t}
  const items=[];for(const l of ls)for(const it of l.items)if(!items.some(x=>x.v===it.v))items.push({...it});
  return{y0,y1,items,lab:first?first.t:r,r,lh:first?first.h:0,where:first?whereTxt(first.x,first.y):'',notes,unsure:!first||ls.some(l=>l.unsure)}};
 let cuts=[];const half=()=>gap(P,.35,.65)??.5;
 if(P.cutMode==='manual'&&P.mcuts)cuts=P.mcuts.slice();   // von Hand verschobene Schnittlinie
 else if(P.cutMode==='force')cuts=[gap(P,.3,.7)??.5];
 else if(P.cutMode==='none'||layout==='one'||layout==='card')cuts=[];
 else if(layout==='two')cuts=[half()];
 else if(!P.paper.q&&P.paper.nm!=='A5'){
  // automatisch: Titel zweimal = zwei Stimmen; Schnitt in der Lücke über dem zweiten Titel
  const tr=titleRepeat(P);
  if(tr!==null)cuts=[gap(P,tr-.08,tr)??Math.max(.05,tr-.01)];
  const heads=tr!==null?[]:cl.map(c=>c.y);
  for(let j=1;j<heads.length;j++){if(heads[j]-heads[j-1]<.25)continue;
   const c=gap(P,Math.max(heads[j-1]+.08,heads[j]-.2),heads[j]);
   if(c===null){P.warn.push('Zwei Stimmen, aber keine saubere Lücke zum Schneiden: ganze Seite.');cuts=[];break}
   cuts.push(c)}
 }
 if(!cl.length&&!cuts.length){const rw=raws.find(w=>w.y<.3);P.regions=rw||layout==='card'?[mk(0,1)]:[];P.regions.forEach(r=>r.card=P.paper.nm==='A5'||layout==='card');P.cuts=[];return}
 const ys=[0,...cuts,1],reg=[];for(let k=0;k<ys.length-1;k++)reg.push(mk(ys[k],ys[k+1]));
 reg.forEach(r=>r.card=cuts.length>0||P.paper.nm==='A5'||layout==='card');
 P.regions=reg;P.cuts=cuts}
// Titel/Kopfzeilen, die auf vielen Seiten an gleicher Stelle stehen, nicht als Stimme werten
function demoteSet(d){
 const ps=NT.pages.filter(P=>P.d===d),cntm={},per={};
 for(const P of ps){const seen=new Set();for(const l of labelsOf(P).labs){if(l.small)continue;const k=l.v+'@'+Math.round(l.y*10);if(!seen.has(k)){seen.add(k);cntm[k]=(cntm[k]||0)+1}}per[P.i]=seen}
 const lim=Math.max(3,ps.length*.5),out=new Set();
 for(const k in cntm)if(cntm[k]>=lim&&ps.every(P=>[...per[P.i]].some(x=>x!==k)))out.add(k);
 return out}
function resolveDoc(d){
 const doc=NT.docs[d],ps=NT.pages.filter(P=>P.d===d);
 if(doc.score){const k=scoreKey();for(const P of ps){P.regions=P===ps[0]?[{y0:0,y1:1,items:[{v:k}],lab:'Partitur (aus Dateiname)',where:'',notes:[]}]:[];P.cuts=[];P.warn=[]}return}
 const dm=demoteSet(d);
 for(const P of ps){if(P.err){P.regions=[];P.cuts=[];P.warn=['Seite konnte nicht gelesen werden.'];continue}regionsOf(P,dm,doc.layout||'auto');if(dm.size&&P.i===1)P.warn.push('Wiederkehrende Kopfzeile nicht als Stimme gewertet.')}
 // Beschriftung deutlich kleiner als die grössten im ganzen PDF = Kopfzeile einer Folgeseite
 const mx=Math.max(0,...ps.flatMap(P=>P.regions.map(r=>r.lh||0)));ps.forEach(P=>P.regions.forEach(r=>r.small=r.lh>0&&r.lh<mx*.7))}

/* ---------- Stimmen-Einheiten über Seiten ---------- */
// Stimmen-Einheiten über Seiten. Seite ohne Beschriftung = Fortsetzung der vorherigen Stimme.
// Bereich mit Stimme «>» (von Hand) = Fortsetzung. Automatisch Fortsetzung: einziger Bereich oben auf der Seite, gleiche
// Stimme wie die vorherige, die bis zum Seitenende ging, und gleiche Beschriftung oder kleine Kopfzeile (z. B. «2nd Cornet – 2»).
const labKey=t=>normLabel(romanTok(String(t).replace(/[-–]\s*\d+\s*[-–]/g,' ')));   // Beschriftung ohne Seitenzahl «- 2 -»
// Stimmennummer am Ende der Beschriftung (Percussion I / II, Horn 1 / 2): verschieden = andere Stimme
const partNo=t=>{const m=labKey(t).match(/ (I{1,3}|IV|[1-4])$/);return m?({I:1,II:2,III:3,IV:4}[m[1]]||+m[1]):0};
// gleiche Beschriftung, evtl. mit Seitenzahl oder Lesefehler
const labNear=(a,b)=>{a=labKey(a);b=labKey(b);return a===b||a.includes(b)||b.includes(a)||lev(a,b)<=2};
const isCont=R=>!!R&&((R.items||[]).length===1&&R.items[0].v==='>'||(!R.manual&&R.cont));
function buildSegs(){
 const out=[],same=(a,b)=>a.length&&a.length===b.length&&a.every(i=>b.some(j=>j.v===i.v));
 NT.docs.forEach((doc,d)=>{let cur=null;
  for(const P of NT.pages.filter(P=>P.d===d)){const pi=NT.pages.indexOf(P);
   for(const R of P.regions)R.cont=false;
   if(!P.regions.length){if(cur)cur.parts.push({p:pi,y0:0,y1:1});else{cur={parts:[{p:pi,y0:0,y1:1}],items:[],lab:null,r:null};out.push(cur)}continue}
   for(const R of P.regions){const part={p:pi,y0:R.y0,y1:R.y1},last=cur&&cur.parts[cur.parts.length-1];
    if(cur&&!R.manual&&!doc.score&&P.regions.length===1&&R.y0===0&&last.y1===1&&same(R.items||[],cur.items)&&!(R.lab&&cur.lab&&partNo(R.lab)&&partNo(cur.lab)&&partNo(R.lab)!==partNo(cur.lab))&&(R.lab&&cur.lab?labNear(R.lab,cur.lab)&&(R.small||labKey(R.lab)===labKey(cur.lab)):R.small))R.cont=true;
    if(isCont(R)){if(cur)cur.parts.push(part);else{cur={parts:[part],items:[],lab:null,r:null};out.push(cur)}continue}
    cur={parts:[part],items:R.items||[],lab:R.lab,r:R.r};out.push(cur)}}});
 return out}
// von Hand gewählte Instrumente auf die Bereiche anwenden
function applyOverrides(){
 for(const P of NT.pages){
  const set=(R,o)=>{if(R.auto0===undefined)R.auto0=(R.items||[]).map(i=>i.v).join(',');R.items=o.items.map(i=>({...i}));R.manual=true};   // auto0: was die Erkennung gefunden hatte
  for(const R of P.regions){const o=NT.ovr.get(sigR(P,R.y0));if(o)set(R,o)}
  if(!P.regions.length){const o=NT.ovr.get(sigR(P,0));if(o){const R={y0:0,y1:1,lab:null,r:null,where:'',notes:[],card:P.paper.nm==='A5',added:true};set(R,o);P.regions=[R]}}}}
function rebuild(){
 for(const P of NT.pages)if(P.regions.length===1&&P.regions[0].added&&!NT.ovr.get(sigR(P,0)))P.regions=[];
 applyOverrides();NT.segs=buildSegs();NT.asg={};
 // Instrument in mehreren Bereichen: nummerieren in der Reihenfolge der Noten (Percussion 1, 2 …)
 const occ={};NT.segs.forEach((s,i)=>s.items.forEach(it=>{const l=occ[it.v]=occ[it.v]||[];if(!l.includes(i))l.push(i)}));
 for(const v in occ){const l=occ[v];if(l.length===1)NT.asg[v]=l[0];else l.forEach((i,n)=>NT.asg[v+'#'+(n+1)]=i)}}
// Schlüssel in Besetzungsreihenfolge, danach eigene Namen
function ntKeys(){const ks=Object.keys(NT.asg),order=besVoices().map(v=>v.k),rank=k=>{const i=order.indexOf(vBase(k));return i<0?999:i};
 return ks.sort((a,b)=>rank(a)-rank(b)||+(a.split('#')[1]||0)-+(b.split('#')[1]||0)||NT.asg[a]-NT.asg[b])}
const segLabel=s=>{const a=s.parts[0],b=s.parts[s.parts.length-1],P=NT.pages[a.p],Q=NT.pages[b.p],pg=P===Q?`S. ${pgName(P)}`:`S. ${pgName(P)}–${pgName(Q)}`;
 const part=a.y0>0||a.y1<1?(a.y0===0?' oben':a.y1===1?' unten':' Mitte'):'';return`${NT.docs[P.d].n.replace(/\.pdf$/i,'')} · ${pg}${part}`};
// Ergebnis: Stimmen mit ihren Teilen (Datei, Seite, Drehung, Bereich)
const ntVoices=()=>ntKeys().map(k=>{const s=NT.segs[NT.asg[k]];return{k,n:vName(k),src:segLabel(s),parts:s.parts.map(a=>{const P=NT.pages[a.p];return{f:NT.docs[P.d].n,i:P.i,r:P.rot,...(P.hx?{x0:P.hx[0],x1:P.hx[1]}:{}),...(P.dk?{dk:1}:{}),...(P.cr?{cr:1}:{}),y0:+a.y0.toFixed(4),y1:+a.y1.toFixed(4)}})}});

/* ---------- Speichern und Laden (Datei _stimmen.json im Stückordner) ---------- */
const r4=v=>Math.round(v*1e4)/1e4;
function ntSerialize(){return{v:1,d:new Date().toLocaleDateString('sv-SE'),
 files:NT.docs.map(d=>({n:d.n,mod:d.mod||0,layout:d.layout||'auto',score:!!d.score})),
 pages:NT.pages.map(P=>({f:NT.docs[P.d].n,i:P.i,...(P.hx?{hx:P.hx}:{}),...(P.split===false?{ns:1}:{}),...(P.dk?{dk:1}:{}),...(P.cr?{cr:1}:{}),...(P.cutMode==='manual'&&P.mcuts?{mc:P.mcuts.map(r4)}:{}),base:P.base||0,fix:P.fix||0,w:r4(P.w),h:r4(P.h),cut:P.cutMode||'auto',err:P.err?1:0,probe:P.probe||null,H:P.H||0,wh:P.wh||[],
  lines:(P.lines||[]).map(l=>[l.t,Math.round(l.conf),l.n,r4(l.x0),r4(l.x1),r4(l.y0),r4(l.y1)])})),
 ovr:[...NT.ovr].map(([k,o])=>[k,o.items.map(i=>i.v)]),
 voices:ntVoices()}}
// gespeicherte Seiten einer Datei übernehmen (ohne Texterkennung); liefert false, wenn sie nicht passt
function ntRestore(j,d){const doc=NT.docs[d],ps=(j.pages||[]).filter(p=>p.f===doc.n);if(!ps.length||new Set(ps.map(p=>p.i)).size!==doc.pdf.numPages)return false;
 const fi=(j.files||[]).find(f=>f.n===doc.n);if(fi){doc.layout=fi.layout||'auto';doc.score=!!fi.score}
 for(const p of ps){const rot=(p.base+p.fix)%360;NT.pages.push({d,i:p.i,...(p.hx?{hx:p.hx}:{}),...(p.ns?{split:false}:{}),...(p.dk?{dk:1}:{}),...(p.cr?{cr:1}:{}),...(p.mc?{mcuts:p.mc}:{}),base:p.base,fix:p.fix,rot,w:p.w,h:p.h,paper:paper(p.w,p.h),probe:p.probe,H:p.H,wh:p.wh,err:!!p.err,cutMode:p.cut||'auto',regions:[],cuts:[],warn:[],
  lines:p.lines.map(([t,conf,n,x0,x1,y0,y1])=>({t,conf,n,x0,x1,y0,y1}))})}
 return true}
const ntOvr=j=>{for(const[k,vs]of j.ovr||[])NT.ovr.set(k,{items:vs.map(v=>({v}))})};

/* ---------- PDF einer Stimme erzeugen ---------- */
// src(f) liefert die Bytes einer Original-Datei. Ein Teil ist eine (gedrehte) Seite; eingepasst wird er mit ntPlace.
// eine Seite gedreht als eigene Seite (für Ausschnitte); leere Seiten ohne Inhalt: {blank, W, H}.
// Zuerst als Vektorgrafik mit pdf-lib (scharf, klein). Manche PDFs (z. B. aus Scannern oder Notensatzprogrammen) kann
// pdf-lib nicht übernehmen; dann wird die Seite mit pdf.js als Bild mit 300 dpi gezeichnet und eingesetzt.
function ntPart(a,src,cache){const key=a.f+'|'+a.i+'|'+(a.r||0);
 return cache[key]||(cache[key]=(async()=>{
  try{return await ntVector(a,src,cache)}catch(e){console.warn('Seite als Bild übernommen:',a.f,a.i,e)}
  try{return await ntRaster(a,src,cache)}catch(e){throw new Error(`«${a.f}», Seite ${a.i} kann nicht verarbeitet werden (${e&&e.message||e}).`)}})())}
// Verschlüsselte PDFs (Verlage sperren oft das Bearbeiten mit einem Besitzer-Passwort; Öffnen geht ohne Passwort) kann
// pdf-lib nicht lesen: ihre Inhalte kämen verschlüsselt (leer) oder nur als Bild mit weniger Schärfe ins Stimmen-PDF.
// Deshalb werden sie zuerst mit der pdf-lib-Ausgabe von Cantoo (kann entschlüsseln) ohne Passwort entschlüsselt.
let PDFDEC=null;
const pdfDec=()=>PDFDEC||(PDFDEC=(async()=>{const cur=window.PDFLib;
 try{await loadJs(libUrl('lib/pdf-lib-entschluesseln.min.js'));return window.PDFLib}catch(e){PDFDEC=null;throw e}finally{window.PDFLib=cur}})());
// Danach wird geprüft, ob die entschlüsselte Datei gleich aussieht wie das Original (bei manchen Notensatz-PDFs gehen
// sonst eingebettete Notenschriften kaputt). Weicht sie ab, wird die Datei als Bild mit 300 dpi übernommen (ntRaster).
async function pdfLoad(u){const{PDFDocument}=PDFLib,d=await PDFDocument.load(u,{ignoreEncryption:true});if(!d.isEncrypted)return d;
 const D=await pdfDec(),dd=await D.PDFDocument.load(u.slice(),{password:''}),cx=dd.context,X=D.PDFName.of('XRef'),T=D.PDFName.of('Type');
 // Verschlüsselungs-Einträge entfernen: die Inhalte sind jetzt entschlüsselt und dürfen nicht nochmals entschlüsselt werden.
 // Auch die alten Querverweis-Objekte (XRef) der Originaldatei fallen weg, sonst hält pdf-lib die Datei weiter für verschlüsselt.
 const er=cx.trailerInfo.Encrypt;if(er){cx.trailerInfo.Encrypt=undefined;if(er instanceof D.PDFRef)cx.delete(er)}
 for(const[r,o]of cx.enumerateIndirectObjects()){const dct=o&&o.dict;
  if(dct&&dct.get(T)===X||o instanceof D.PDFInvalidObject&&/\/Type\s*\/XRef/.test(new TextDecoder('latin1').decode(o.data.subarray(0,4000))))cx.delete(r)}
 const plain=await dd.save({useObjectStreams:false});
 if(!await pdfSame(u,plain))throw new Error('Entschlüsselte Datei sieht anders aus als das Original');
 return PDFDocument.load(plain)}
async function pdfSame(a,b){await needLib('pdf');const A=await pdfjsLib.getDocument({data:a.slice()}).promise,B=await pdfjsLib.getDocument({data:b.slice()}).promise;
 try{if(A.numPages!==B.numPages)return false;
  for(let i=1;i<=Math.min(3,A.numPages);i++){const[pa,pb]=await Promise.all([A.getPage(i),B.getPage(i)]);
   const ca=await renderTo(pa,0,100/72),cb=await renderTo(pb,0,100/72);if(ca.width!==cb.width||ca.height!==cb.height)return false;
   const x=ca.getContext('2d').getImageData(0,0,ca.width,ca.height).data,y=cb.getContext('2d').getImageData(0,0,cb.width,cb.height).data;
   let n=0;for(let p=0;p<x.length;p+=4)if(Math.abs(x[p]-y[p])+Math.abs(x[p+1]-y[p+1])+Math.abs(x[p+2]-y[p+2])>96)n++;
   if(n>x.length/4*.002)return false}
  return true}finally{A.destroy();B.destroy()}}
async function ntVector(a,src,cache){const{PDFDocument,degrees}=PDFLib;if(!cache[a.f])cache[a.f]=(async()=>pdfLoad(await src(a.f)))();
 const sd=await cache[a.f],sp=sd.getPages()[a.i-1],r=a.r||0;if(!sp)throw new Error('Seite fehlt in pdf-lib');
 if(!sp.node.Contents()){const{width:w,height:h}=sp.getSize();return{blank:true,W:r%180?h:w,H:r%180?w:h}}
 const nd=await PDFDocument.create(),[e]=await nd.embedPages([sp]),w=e.width,h=e.height;
 if(r===90)nd.addPage([h,w]).drawPage(e,{x:0,y:w,rotate:degrees(-90)});
 else if(r===180)nd.addPage([w,h]).drawPage(e,{x:w,y:h,rotate:degrees(180)});
 else if(r===270)nd.addPage([h,w]).drawPage(e,{x:h,y:0,rotate:degrees(90)});
 else nd.addPage([w,h]).drawPage(e,{x:0,y:0});
 const np=(await PDFDocument.load(await nd.save())).getPage(0),{width:W,height:H}=np.getSize();return{np,W,H}}
async function ntRaster(a,src,cache){await needLib('pdf');const k='pdfjs|'+a.f;
 if(!cache[k])cache[k]=(async()=>pdfjsLib.getDocument({data:(await src(a.f)).slice()}).promise)();
 const page=await(await cache[k]).getPage(a.i),v1=page.getViewport({scale:1,rotation:a.r||0}),sc=Math.min(300/72,5000/Math.max(v1.width,v1.height));
 const c=await renderTo(page,a.r||0,sc),jpg=await new Promise((o,e)=>c.toBlob(b=>b?o(b):e(new Error('Bild konnte nicht erstellt werden')),'image/jpeg',.94));
 const{PDFDocument}=PDFLib,nd=await PDFDocument.create(),im=await nd.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
 nd.addPage([v1.width,v1.height]).drawImage(im,{x:0,y:0,width:v1.width,height:v1.height});
 const np=(await PDFDocument.load(await nd.save())).getPage(0),{width:W,height:H}=np.getSize();return{np,W,H}}
/* ---------- Druckfertig: Schieflage, Ränder, Normformat ---------- */
// Jeder Teil wird vor dem Einsetzen mit pdf.js vermessen (ca. 90 dpi): Schieflage aus den Notenlinien (bis ±3°) und
// Rahmen um den Inhalt. Weisse Ränder fallen weg; fast ganz schwarze Zeilen/Spalten (Scanner-Schatten am Rand) zählen nicht.
// Der Inhalt wird dann gerade gestellt, auf A4 oder A5 eingepasst, waagrecht zentriert und oben ausgerichtet.
const MG=14.17;   // Rand auf dem Blatt: 5 mm
const MEAS=new Map(),MPG=new Map();
async function ntGray(a,src,cache){const k=a.f+'|'+a.i+'|'+(a.r||0);if(MPG.has(k))return MPG.get(k);
 await needLib('pdf');const dk='pdfjs|'+a.f;
 if(!cache[dk])cache[dk]=(async()=>pdfjsLib.getDocument({data:(await src(a.f)).slice()}).promise)();
 const page=await(await cache[dk]).getPage(a.i),v1=page.getViewport({scale:1,rotation:a.r||0});
 const c=await renderTo(page,a.r||0,Math.min(90/72,1100/Math.max(v1.width,v1.height)));
 const W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,g=new Uint8Array(W*H);
 for(let p=0;p<W*H;p++)g[p]=(d[p*4]+d[p*4+1]+d[p*4+2])<480?1:0;
 const o={W,H,g};MPG.set(k,o);if(MPG.size>4)MPG.delete(MPG.keys().next().value);return o}
// Liefert {ang: Schieflage in Grad (positiv: Linien fallen nach rechts ab), bx0..bx1, by0..by1: Inhalt im gerade
// gestellten Teil, relativ zur Mitte, als Anteil von Breite/Höhe} oder null (leer). Ohne pdf.js: ganzer Teil.
async function ntMeasure(a,src,cache){const k=[a.f,a.i,a.r||0,a.y0,a.y1,a.x0||0,a.x1||1].join('|');if(MEAS.has(k))return MEAS.get(k);
 let res={ang:0,bx0:-.5,bx1:.5,by0:-.5,by1:.5};
 try{const{W:PW,H,g}=await ntGray(a,src,cache),Y0=Math.round(a.y0*H),h=Math.max(1,Math.round(a.y1*H)-Y0),X0=Math.round((a.x0||0)*PW),W=Math.max(1,Math.round((a.x1||1)*PW)-X0);
  const rowN=new Uint32Array(h),colN=new Uint32Array(W);
  for(let y=0;y<h;y++){const o=(Y0+y)*PW+X0;for(let x=0;x<W;x++)if(g[o+x]){rowN[y]++;colN[x]++}}
  const xs=[],ys=[],cx=W/2,cy=h/2;
  for(let y=0;y<h;y++){if(rowN[y]>W*.8)continue;const o=(Y0+y)*PW+X0;for(let x=0;x<W;x++)if(g[o+x]&&colN[x]<h*.8){xs.push(x-cx);ys.push(y-cy)}}
  if(xs.length<30)res=null;
  else{
   // Schieflage: Winkel, bei dem die Zeilenprojektion am schärfsten ist (Notenlinien liegen dann in wenigen Zeilen)
   const n=xs.length,st=Math.max(1,Math.floor(n/150000)),off=Math.ceil(W*.06+h/2)+2,bins=new Float64Array(2*off+2);
   const score=t=>{bins.fill(0);for(let p=0;p<n;p+=st){const b=Math.round(ys[p]-xs[p]*t)+off;if(b>=0&&b<bins.length)bins[b]++}let s=0;for(const v of bins)s+=v*v;return s};
   const s0=score(0);let best=0,bs=s0;
   for(let d=-3;d<=3.001;d+=.1){const t=Math.tan(d*Math.PI/180),s=score(t);if(s>bs){bs=s;best=d}}
   if(best){for(const d of[best-.05,best+.05]){const s=score(Math.tan(d*Math.PI/180));if(s>bs){bs=s;best=d}}}
   const ang=Math.abs(best)>=.15&&bs>s0*1.04?+best.toFixed(2):0,A=ang*Math.PI/180,co=Math.cos(A),si=Math.sin(A);
   // Rahmen im gerade gestellten Teil: Projektionen, einzelne Staubkörner (unter 3 Punkten) zählen nicht
   const R=Math.ceil(Math.hypot(W,h)/2)+2,px=new Uint32Array(2*R),py=new Uint32Array(2*R);
   for(let p=0;p<n;p++){px[Math.round(xs[p]*co+ys[p]*si)+R]++;py[Math.round(ys[p]*co-xs[p]*si)+R]++}
   const ext=q=>{let i0=0,i1=q.length-1;while(i0<i1&&q[i0]<3)i0++;while(i1>i0&&q[i1]<3)i1--;return[i0-R-3,i1-R+4]};
   const[x0,x1]=ext(px),[y0,y1]=ext(py);
   res=x1-x0<8||y1-y0<8?null:{ang,bx0:Math.max(-.5,x0/W),bx1:Math.min(.5,x1/W),by0:Math.max(-.5,y0/h),by1:Math.min(.5,y1/h)}}
 }catch(e){console.warn('Vermessen nicht möglich:',a.f,a.i,e)}
 MEAS.set(k,res);return res}
const PAPER={A5:[419.53,595.28],A4:[595.28,841.89],A3:[841.89,1190.55]};
// Blatt für einen Teil: fest (A4/A5/A3) oder automatisch: A5 für A5-Seiten und geteilte Seiten (Karten), A3 bleibt A3
// (eine A3-Seite mit zwei A4-Stimmen wird bei der Erkennung in zwei Hälften geteilt, siehe gutter), sonst A4.
// Hoch oder quer wie der Inhalt (eine Partitur im Querformat kommt auf A4 quer).
function ntSheet(a,c,M,pp){const m=M||{bx0:-.5,bx1:.5,by0:-.5,by1:.5},rw=c.W*((a.x1||1)-(a.x0||0)),rh=c.H*(a.y1-a.y0),pn=paper(rw,c.H).nm;
 const nm=PAPER[pp]?pp:(pn==='A5'||a.y1-a.y0<.75?'A5':pn==='A3'?'A3':'A4');
 const q=(m.bx1-m.bx0)*rw>(m.by1-m.by0)*rh*1.05,[w,h]=PAPER[nm];return{nm,q,w:q?h:w,h:q?w:h}}
// Teil a gerade gestellt in den Rahmen fr {x,y,w,h} (Punkte) auf Seite pg zeichnen: waagrecht zentriert, oben bündig,
// höchstens mx-fach vergrössert. Liefert den Massstab.
async function ntPlace(out,pg,a,c,M,fr,mx){const lx=c.W*(a.x0||0),rw=c.W*((a.x1||1)-(a.x0||0)),rh=c.H*(a.y1-a.y0),m=M||{ang:0,bx0:-.5,bx1:.5,by0:-.5,by1:.5};
 const bw=(m.bx1-m.bx0)*rw,bh=(m.by1-m.by0)*rh,sc=Math.min(fr.w/bw,fr.h/bh,mx);
 const A=(m.ang||0)*Math.PI/180,co=Math.cos(A),si=Math.sin(A);
 // gerade gestellt (Bild, y nach unten, Mitte = 0) → PDF-Koordinaten des Teils (y nach oben)
 const pdf=(xp,yp)=>[rw/2+xp*co-yp*si,rh/2-(xp*si+yp*co)];
 const cs=[[m.bx0,m.by0],[m.bx1,m.by0],[m.bx0,m.by1],[m.bx1,m.by1]].map(([x,y])=>pdf(x*rw,y*rh));
 const L=Math.max(0,Math.min(...cs.map(p=>p[0]))),Rt=Math.min(rw,Math.max(...cs.map(p=>p[0]))),B=Math.max(0,Math.min(...cs.map(p=>p[1]))),T=Math.min(rh,Math.max(...cs.map(p=>p[1])));
 const[ccx,ccy]=pdf((m.bx0+m.bx1)/2*rw,(m.by0+m.by1)/2*rh),bot=c.H*(1-a.y1);
 const ep=await out.embedPage(c.np,{left:lx+L,right:lx+Rt,bottom:bot+B,top:bot+T});
 // Ziel: Mitte des Inhalts → waagrecht Mitte des Rahmens, oben bündig
 const tx=fr.x+fr.w/2,ty=fr.y+fr.h-bh*sc/2,dx=L-ccx,dy=B-ccy;
 pg.drawPage(ep,{x:tx+sc*(dx*co-dy*si),y:ty+sc*(dx*si+dy*co),width:ep.width*sc,height:ep.height*sc,rotate:PDFLib.degrees(m.ang||0)});
 return sc}
const MXS=1.15; // ohne «vergrössern»: höchstens 15 % grösser (fällt durch das Wegschneiden der Ränder an)

// PDF einer Stimme: jeder Teil gerade gestellt auf A4, A5 oder A3 (wie ntSheet automatisch)
// Vermessung für einen Teil nach Wunsch: dk = gerade stellen, cr = Ränder wegschneiden; null = Teil unverändert
async function ntFit(a,c,src,cache,dk,cr){if(c.blank||!(dk||cr))return null;const M=await ntMeasure(a,src,cache);if(!M)return null;
 return{...M,ang:dk?M.ang:0,...(cr?{}:{bx0:-.5,bx1:.5,by0:-.5,by1:.5})}}
// PDF einer Stimme: jeder Teil unverändert in seiner Grösse (A5 bleibt A5, eine halbe Seite wird eine Seite in
// halber Grösse). Nur auf Wunsch (Teil mit dk/cr, im Editor pro Seite gesetzt) gerade gestellt bzw. Ränder weggeschnitten;
// mit cr kommt der Teil auf A4/A5/A3 (ntSheet).
async function ntPdf(parts,src,cache={}){
 const out=await PDFLib.PDFDocument.create();
 for(const a of parts){const c=await ntPart(a,src,cache),lx=c.W*(a.x0||0),rw=c.W*((a.x1||1)-(a.x0||0)),rh=c.H*(a.y1-a.y0),bot=c.H*(1-a.y1);
  if(c.blank){out.addPage([rw,rh]);continue}
  const M=await ntFit(a,c,src,cache,a.dk,a.cr);
  if(a.cr){const s=ntSheet(a,c,M,'auto'),pg=out.addPage([s.w,s.h]);await ntPlace(out,pg,a,c,M,{x:MG,y:MG,w:s.w-2*MG,h:s.h-2*MG},MXS);continue}
  if(M){const pg=out.addPage([rw,rh]);await ntPlace(out,pg,a,c,M,{x:0,y:0,w:rw,h:rh},1);continue}
  // unverändert: genau der Ausschnitt, ohne Massstab (gleiche Qualität wie das Original)
  const ep=await out.embedPage(c.np,{left:lx,right:lx+rw,bottom:bot,top:bot+rh});out.addPage([rw,rh]).drawPage(ep,{x:0,y:0,width:rw,height:rh})}
 return out.save()}

/* ---------- Druck: viele Stimmen auf ein Papierformat ---------- */
// jobs: [{parts:[{f,i,r,y0,y1}], src: f => Bytes, key: Zwischenspeicher-Name, label}] in Druckreihenfolge.
// opt: {paper:'auto'|'A4'|'A5'|'A3', two: 2 A5 auf ein A4-Blatt (mit Schnittlinie), duplex: jede Stimme beginnt auf
// einer Vorderseite, grow: kleine Stimmen bis √2 vergrössern, caches: Zwischenspeicher pro key, um ihn über mehrere
// Aufrufe weiterzuverwenden (z. B. Mappen)}
// Liefert {bytes, pages, small:[Bezeichnungen stark verkleinerter Stimmen]}
async function ntPrint(jobs,opt,P){
 const out=await PDFLib.PDFDocument.create(),caches=opt.caches||{},small=new Set(),[aw,ah]=PAPER.A4;
 let half=null;   // A4-Blatt mit erst einer A5-Hälfte: {pg, q}
 const cutLine=(pg,q)=>{const o={thickness:.5,color:PDFLib.rgb(.65,.65,.65),dashArray:[5,4]};
  if(q)pg.drawLine({start:{x:0,y:ah/2},end:{x:aw,y:ah/2},...o});else pg.drawLine({start:{x:ah/2,y:0},end:{x:ah/2,y:aw},...o})};
 for(let k=0;k<jobs.length;k++){const j=jobs[k],cache=caches[j.key]||(caches[j.key]={});if(P)P(`${j.label} (${k+1} von ${jobs.length})`,k/jobs.length);
  if(opt.duplex){half=null;const n=out.getPageCount();if(n%2){const{width,height}=out.getPage(n-1).getSize();out.addPage([width,height])}}
  for(const a of j.parts){const c=await ntPart(a,j.src,cache),cr=opt.fit||a.cr,M=await ntFit(a,c,j.src,cache,opt.fit||a.dk,cr),s=ntSheet(a,c,M,opt.paper),G=cr?MG:0;let pg,fr;
   if(opt.two&&s.nm==='A5'){
    // A5 quer: oben/unten auf A4 hoch; A5 hoch: links/rechts auf A4 quer
    const second=half&&half.q===s.q;
    if(second){pg=half.pg;half=null}else{pg=out.addPage(s.q?[aw,ah]:[ah,aw]);cutLine(pg,s.q);half={pg,q:s.q}}
    fr=s.q?{x:G,y:second?G:ah/2+G,w:aw-2*G,h:ah/2-2*G}:{x:second?ah/2+G:G,y:G,w:ah/2-2*G,h:aw-2*G}}
   else{half=null;pg=out.addPage([s.w,s.h]);fr={x:G,y:G,w:s.w-2*G,h:s.h-2*G}}
   if(c.blank)continue;
   const sc=await ntPlace(out,pg,a,c,M,fr,opt.grow?Math.SQRT2:cr?MXS:1);if(sc<.7)small.add(j.label)}}
 if(P)P('PDF wird erstellt …',1);
 return{bytes:await out.save(),pages:out.getPageCount(),small:[...small]}}
