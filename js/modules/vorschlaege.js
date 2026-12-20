// Modul Vorschläge: Komponist und Arrangeur aus Ordnername oder PDF lesen
// Vorschläge für Komponist und Arrangeur
const arrRe=/^(.*?)\s*\b(?:arranged by|arrangiert von|bearbeitet von|arrangement|arr\.|arr\b|bearb\.|bearb\b)\s*[:\-]?\s*(.{2,60})$/i,comRe=/\b(?:composed by|composer|komponist|music by|musik von|comp\.)\s*[:\-]?\s*(.{2,60})$/i;
function fromName(n){const p=parseName(n),r=[];S.ct=p.c||p.a?p.t:'';if(p.c)r.push(['e_c','Komponist',p.c]);if(p.a)r.push(['e_a','Arrangeur',p.a]);if(S.ct&&S.ct!==n)r.unshift(['e_t','Titel',S.ct]);return r}
function parseTxt(ls){let c='',a='';for(const l of ls){const q=l.match(arrRe);if(q){if(!a)a=q[2].trim()}else{const w=l.match(comRe);if(w&&!c)c=w[1].trim()}}return[...(c?[['e_c','Komponist',c]]:[]),...(a?[['e_a','Arrangeur',a]]:[])]}
// Zeilen von Seite 1 lesen: zuerst der eingebettete Text (schnell); bei Scans ohne Text mit Texterkennung (Tesseract aus
// lib/, oberer Teil der Seite, wo Titel, Komponist und Arrangeur stehen). Liefert {ls:[{t,h}] von oben nach unten, ocr}
async function pdfLines(h,P){await needLib('pdf');const doc=await pdfjsLib.getDocument({data:new Uint8Array(await(await h.getFile()).arrayBuffer())}).promise,page=await doc.getPage(1);
 const tc=await page.getTextContent(),rows=new Map();for(const t of tc.items){if(!t.str.trim())continue;const y=Math.round(t.transform[5]/4);(rows.get(y)||rows.set(y,[]).get(y)).push(t)}
 const txt=[...rows.entries()].sort((a,b)=>b[0]-a[0]).slice(0,14).map(([,a])=>({t:a.sort((p,q)=>p.transform[4]-q.transform[4]).map(t=>t.str).join(' ').replace(/\s+/g,' ').trim(),h:Math.max(...a.map(t=>Math.abs(t.transform[3])))})).filter(l=>l.t);
 if(txt.length)return{ls:txt,ocr:false};
 // Scan: oberes Drittel (quer: obere Hälfte) mit Texterkennung lesen
 if(P)P('Kein Text in der PDF, Texterkennung läuft …',.2);await needLib('ocr');
 const v1=page.getViewport({scale:1}),c=await renderTo(page,page.rotate||0,1600/v1.width),top=Math.round(c.height*(v1.width>v1.height?.5:.38));
 const cc=document.createElement('canvas');cc.width=c.width;cc.height=top;cc.getContext('2d').drawImage(c,0,0,c.width,top,0,0,c.width,top);
 const ownW=!NT;try{const r=await(await getOcr(0)).recognize(cc,{},{blocks:true});
  return{ls:linesOf(r.data).flatMap(l=>chunks(l,cc.width)).filter(k=>k.conf>=45&&(k.t.match(/\p{L}/gu)||[]).length>=3).sort((a,b)=>a.y0-b.y0||a.x0-b.x0).slice(0,14).map(k=>({t:k.t.replace(/\s+/g,' ').trim(),h:k.y1-k.y0})),ocr:true}}
 finally{if(ownW)ntFree()}}
// Titel: grösste Schrift oben, die keine Stimme, kein Komponist/Arrangeur und kein Tempo ist
function titleOf(ls){const no=l=>arrRe.test(l.t)||comRe.test(l.t)||(typeof voiceOf==='function'&&l.t.split(' ').length<=6&&voiceOf(l.t))||/^(score|partitur|full score|direktion|allegro|andante|moderato|tempo)\b/i.test(l.t)||(l.t.match(/\p{L}/gu)||[]).length<3;
 const c=ls.slice(0,8).filter(l=>!no(l));if(!c.length)return'';const b=c.reduce((p,q)=>q.h>p.h?q:p);return b.h>=Math.max(...c.map(l=>l.h))*.99?b.t:''}
function showSug(r,src,ls){S.sg=r;S.sl=ls||[];$('#sug').innerHTML=`<div class="p10 pan"><div class="mb6 mu">Vorschlag aus ${esc(src)}</div>${r.map(([id,l,v],i)=>`<div class="it"><span><small>${l}</small>${esc(v)}</span><button class="b" data-a="useS" data-v="${i}">Übernehmen</button></div>`).join('')||'<span class="mu">Nichts Eindeutiges gefunden.</span>'}${ls?`<details class="mt8"><summary class="mu">Gelesene Zeilen (T = Titel, K = Komponist, A = Arrangeur)</summary>${ls.map((l,i)=>`<div class="it"><span class="mu">${esc(l)}</span><button class="mini" data-a="useL" data-v="t|${i}" title="Als Titel">T</button><button class="mini" data-a="useL" data-v="c|${i}" title="Als Komponist">K</button><button class="mini" data-a="useL" data-v="a|${i}" title="Als Arrangeur">A</button></div>`).join('')}</details>`:''}</div>`}
const newForm=()=>!!($('#dlg').open&&$('#dlg #e_t'));
Object.assign(A,{
 // Im Dialog «Neues Stück» aus den gewählten PDFs, beim Bearbeiten aus dem Stückordner
 sugName(){if(newForm()){const f=NF[0];if(!f)return toast('Zuerst PDFs wählen, dann kann der Dateiname ausgewertet werden',1);const n=f.name.replace(/\.pdf$/i,''),r=fromName(n);if(!r.some(q=>q[0]==='e_t'))r.unshift(['e_t','Titel',n.replace(/_/g,' ').trim()]);return showSug(r,'Dateiname «'+f.name+'»')}const x=byId(S.sel);showSug(fromName(x.p),'Ordnername «'+x.p+'»')},
 async sugPdf(){const fs=newForm()?NF.map(f=>({n:f.name,h:{getFile:async()=>f}})):byId(S.sel).pdfs;if(!fs.length)return toast(newForm()?'Zuerst PDFs wählen':'Das Stück hat noch keine PDF',1);
  const f=fs.find(q=>/partitur|score|direktion|conductor/i.test(q.n))||fs[0],r=await work('PDF «'+f.n+'» wird gelesen …',()=>pdfLines(f.h,(t,v)=>prog(t,v)));
  if(!r.ls.length)return toast('Auf der ersten Seite wurde kein Text erkannt',1);
  const ls=r.ls.map(l=>l.t),sug=parseTxt(ls),t=titleOf(r.ls);if(t)sug.unshift(['e_t','Titel',t]);S.ct='';showSug(sug,'PDF «'+f.n+'»'+(r.ocr?' (Texterkennung)':''),ls)},
 useS(i){const[id,,v]=S.sg[+i];$('#'+id).value=v;if(S.ct&&(id==='e_c'||id==='e_a'))$('#e_t').value=S.ct},
 useL(v){const[t,i]=v.split('|');$(t==='t'?'#e_t':t==='c'?'#e_c':'#e_a').value=S.sl[+i]},
});
