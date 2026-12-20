// Modul Vorschläge: Komponist und Arrangeur aus Ordnername oder PDF lesen
// Vorschläge für Komponist und Arrangeur
const arrRe=/^(.*?)\s*\b(?:arranged by|arrangiert von|bearbeitet von|arrangement|arr\.|arr\b|bearb\.|bearb\b)\s*[:\-]?\s*(.{2,60})$/i,comRe=/\b(?:composed by|composer|komponist|music by|musik von|comp\.)\s*[:\-]?\s*(.{2,60})$/i;
function fromName(n){const p=parseName(n),r=[];S.ct=p.c||p.a?p.t:'';if(p.c)r.push(['e_c','Komponist',p.c]);if(p.a)r.push(['e_a','Arrangeur',p.a]);if(S.ct&&S.ct!==n)r.unshift(['e_t','Titel',S.ct]);return r}
function parseTxt(ls){let c='',a='';for(const l of ls){const q=l.match(arrRe);if(q){if(!a)a=q[2].trim()}else{const w=l.match(comRe);if(w&&!c)c=w[1].trim()}}return[...(c?[['e_c','Komponist',c]]:[]),...(a?[['e_a','Arrangeur',a]]:[])]}
// brauchbare Zeile? (Texterkennung liest Noten gern als «i il Ji i»): genug Buchstaben, mindestens ein Wort mit 4 Buchstaben
const goodLine=t=>{const w=t.split(/\s+/).filter(Boolean),le=(t.match(/\p{L}/gu)||[]).length;return le>=4&&le/Math.max(1,t.replace(/\s/g,'').length)>=.6&&le/w.length>=2.5&&w.some(x=>(x.match(/\p{L}/gu)||[]).length>=4)};
// Zeilen von Seite 1 lesen: zuerst der eingebettete Text; bei Scans Texterkennung nur im Kopf der Seite (über dem ersten
// Notensystem), mit Prüfung der Lage (quer/gedreht). Liefert {ls:[{t,h}] von oben nach unten, ocr}
async function pdfLines(h,P){await needLib('pdf');const doc=await pdfjsLib.getDocument({data:new Uint8Array(await(await h.getFile()).arrayBuffer())}).promise,page=await doc.getPage(1);
 const tc=await page.getTextContent(),rows=new Map();for(const t of tc.items){if(!t.str.trim())continue;const y=Math.round(t.transform[5]/4);(rows.get(y)||rows.set(y,[]).get(y)).push(t)}
 const txt=[...rows.entries()].sort((a,b)=>b[0]-a[0]).slice(0,14).map(([,a])=>({t:a.sort((p,q)=>p.transform[4]-q.transform[4]).map(t=>t.str).join(' ').replace(/\s+/g,' ').trim(),h:Math.max(...a.map(t=>Math.abs(t.transform[3]))),x:Math.min(...a.map(t=>t.transform[4]))/page.getViewport({scale:1}).width})).filter(l=>l.t);
 if(txt.length)return{ls:txt,ocr:false};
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
  for(const p of(j.pages||[]).filter(p=>p.i===1&&!p.err).sort((a,b)=>sc(a.f)-sc(b.f))){const ls=(p.lines||[]).map(([t,conf,,x0,,y0,y1])=>({t,conf,x0,x:x0,y0,h:y1-y0})).filter(l=>l.y0<.35&&l.conf>=50&&goodLine(l.t)).sort((a,b)=>a.y0-b.y0||a.x0-b.x0);if(ls.length>=2)return{ls,f:p.f}}}catch{}
 return null}
// Komponist ohne «Music by»: Name rechts oben (2–4 Wörter mit Grossbuchstaben, keine Ziffern), nicht Titel oder Arrangeur
function rightName(ls,title){const l=ls.slice(0,10).find(l=>l.x>.5&&l.t!==title&&!arrRe.test(l.t)&&!/\d/.test(l.t)&&/^(\p{Lu}[\p{L}.'’-]*\s+){1,3}\p{Lu}[\p{L}.'’-]+$/u.test(l.t)&&!(typeof voiceOf==='function'&&voiceOf(l.t)));return l?l.t:''}
// Titel: grösste Schrift oben, die keine Stimme, kein Komponist/Arrangeur und kein Tempo ist
function titleOf(ls){const no=l=>arrRe.test(l.t)||comRe.test(l.t)||(typeof voiceOf==='function'&&l.t.split(' ').length<=6&&voiceOf(l.t))||/^(score|partitur|full score|direktion|allegro|andante|moderato|tempo)\b/i.test(l.t)||(l.t.match(/\p{L}/gu)||[]).length<3;
 const c=ls.slice(0,8).filter(l=>!no(l));if(!c.length)return'';const b=c.reduce((p,q)=>q.h>p.h?q:p);return b.h>=Math.max(...c.map(l=>l.h))*.99?b.t:''}
function showSug(r,src,ls){S.sg=r;S.sl=ls||[];$('#sug').innerHTML=`<div class="p10 pan"><div class="mb6 mu">Vorschlag aus ${esc(src)}</div>${r.map(([id,l,v],i)=>`<div class="it"><span><small>${l}</small>${esc(v)}</span><button class="b" data-a="useS" data-v="${i}">Übernehmen</button></div>`).join('')||'<span class="mu">Nichts Eindeutiges gefunden.</span>'}${ls?`<details class="mt8"><summary class="mu">Gelesene Zeilen (T = Titel, K = Komponist, A = Arrangeur)</summary>${ls.map((l,i)=>`<div class="it"><span class="mu">${esc(l)}</span><button class="mini" data-a="useL" data-v="t|${i}" title="Als Titel">T</button><button class="mini" data-a="useL" data-v="c|${i}" title="Als Komponist">K</button><button class="mini" data-a="useL" data-v="a|${i}" title="Als Arrangeur">A</button></div>`).join('')}</details>`:''}</div>`}
const newForm=()=>!!($('#dlg').open&&$('#dlg #e_t'));
Object.assign(A,{
 // Im Dialog «Neues Stück» aus den gewählten PDFs, beim Bearbeiten aus dem Stückordner
 sugName(){if(newForm()){const f=NF[0];if(!f)return toast('Zuerst PDFs wählen, dann kann der Dateiname ausgewertet werden',1);const n=f.name.replace(/\.pdf$/i,''),r=fromName(n);if(!r.some(q=>q[0]==='e_t'))r.unshift(['e_t','Titel',n.replace(/_/g,' ').trim()]);return showSug(r,'Dateiname «'+f.name+'»')}const x=byId(S.sel);showSug(fromName(x.p),'Ordnername «'+x.p+'»')},
 async sugPdf(){const nf=newForm(),fs=nf?NF.map(f=>({n:f.name,h:{getFile:async()=>f}})):byId(S.sel).pdfs;if(!fs.length)return toast(nf?'Zuerst PDFs wählen':'Das Stück hat noch keine PDF',1);
  const show=(r,src)=>{const ls=r.ls.map(l=>l.t),sug=parseTxt(ls),t=titleOf(r.ls);if(!sug.some(q=>q[0]==='e_c')){const c=rightName(r.ls,t);if(c)sug.splice(0,0,['e_c','Komponist',c])}if(t)sug.unshift(['e_t','Titel',t]);S.ct='';showSug(sug,src,ls)};
  // 1. schon erkannte Stimmen: Text ist bereits gelesen
  if(!nf){const st=await stHead(byId(S.sel));if(st)return show(st,`Stimmen-Erkennung («${st.f}»)`)}
  // 2. Partitur zuerst, dann die übrigen PDFs (höchstens 3), bis ein Titel gefunden ist
  const sc=q=>/partitur|score|direktion|conductor/i.test(q.n)?0:1,list=[...fs].sort((a,b)=>sc(a)-sc(b)).slice(0,3);let last=null;
  const r=await work('PDF wird gelesen …',async()=>{for(let k=0;k<list.length;k++){const f=list[k];prog(`«${f.n}» wird gelesen …`,k/list.length);const q=await pdfLines(f.h);q.f=f.n;if(q.ls.length&&(!q.ocr||titleOf(q.ls)))return q;if(q.ls.length&&!last)last=q}return last});
  if(!r||!r.ls.length)return toast('Auf der ersten Seite wurde kein brauchbarer Text erkannt',1);
  show(r,'PDF «'+r.f+'»'+(r.ocr?' (Texterkennung)':''))},
 useS(i){const[id,,v]=S.sg[+i];$('#'+id).value=v;if(S.ct&&(id==='e_c'||id==='e_a'))$('#e_t').value=S.ct},
 useL(v){const[t,i]=v.split('|');$(t==='t'?'#e_t':t==='c'?'#e_c':'#e_a').value=S.sl[+i]},
});
