// Mitgliederseite: links die Konzerte (anstehend und vergangen), rechts das gewählte Konzert mit Programm, Demoaufnahmen und
// Noten (Stimme wählen, ganze Mappe oder einzelne Stücke als PDF in OneDrive öffnen und dort drucken). Ohne Anmeldung.
// Auf dem Handy zuerst die Liste, dann das Konzert. Liest die Linkliste mitglieder.json, die die Verwalter-App beim Erstellen
// der Mappen ins GitHub-Repository schreibt (Standard MG_REPO aus config.js, sonst ?r=besitzer/name).
// Aufbau: {v, t, ml, k:[{n, d, p:[{nr, t, k, a, du}], au:[{n, u, du}], st:[{k, n, g, u, s:[{nr, t, u}]}], og:[{nr, t, f:[{n, u}]}]}]}
// og: Stücke ohne Einzelstimmen (ganze Original-PDFs). Die Auswahl steht in der Adresse (#k=Konzert&s=Stimme) für Lesezeichen.
(()=>{const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const repo=new URLSearchParams(location.search).get('r')||MG_REPO,root=document.getElementById('mg');let D=null,err='';
 const day=d=>d?new Date(d+'T12:00').toLocaleDateString('de-CH',{weekday:'short',day:'numeric',month:'long',year:'numeric'}):'';
 const today=new Date().toLocaleDateString('sv-SE'),past=c=>!!(c.d&&c.d<today),wide=()=>matchMedia('(min-width:820px)').matches;
 const dur=s=>s?`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`:'';
 const st=()=>{const h=new URLSearchParams(location.hash.slice(1));return{k:h.get('k')||'',s:h.get('s')||''}};
 const hr=(k,s)=>'#'+new URLSearchParams(s?{k,s}:{k});
 const pdf=(u,t,sub,cls='')=>`<a class="mgl ${cls}" href="${E(u)}" target="_blank" rel="noopener"><span>${t}${sub?`<small>${sub}</small>`:''}</span><b>PDF ↗</b></a>`;
 const ogl=o=>o.f.map(f=>pdf(f.u,`<i>${o.nr}</i> ${E(o.t)}`,`Ganze PDF «${E(f.n.replace(/\.pdf$/i,''))}», alle Stimmen`)).join('');
 const tip='<p class="mu mgtip">Die PDF öffnet sich in OneDrive. Dort auf «Drucken» oder «Herunterladen» tippen. Eine Anmeldung ist nicht nötig.</p>';
 // linke Spalte
 function side(ks,c){const up=ks.filter(x=>!past(x)),pa=ks.filter(past).sort((a,b)=>b.d.localeCompare(a.d)),
  li=x=>`<a class="mgc${past(x)?' mgold':''}${c===x?' on':''}" href="${hr(x.n)}"><b>${E(x.n)}</b><small>${E(day(x.d))||'&nbsp;'}${past(x)?' · vorbei':''}</small></a>`;
  return`<aside class="mgside"><header class="mgh"><img src="${E(ICON)}" width="36" height="36" alt=""><h1>Noten</h1></header>
  ${up.length?`<h2>Anstehend</h2><div class="mgg">${up.map(li).join('')}</div>`:''}${pa.length?`<h2>Vergangen</h2><div class="mgg">${pa.map(li).join('')}</div>`:''}
  ${ks.length?'':'<p class="mu">Zurzeit sind keine Noten freigegeben.</p>'}
  <footer class="mgf mu">${D.ml?`<a href="${E(D.ml)}" target="_blank" rel="noopener">Alle Ordner in OneDrive ↗</a><br>`:''}Stand ${E(new Date(D.t).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'}))}</footer></aside>`}
 // rechte Spalte: ein Konzert
 function main(c,s){const p=c.p||[],au=c.au||[],og=c.og||[],v=(c.st||[]).find(x=>x.k===s),tot=p.reduce((a,x)=>a+(x.du||0),0);
  const prog=p.length?`<section class="pan"><h3>Programm</h3><ol class="mgprog">${p.map(x=>`<li><i>${x.nr}</i><span>${E(x.t)}<small>${E([x.k,x.a&&'arr. '+x.a].filter(Boolean).join(' · '))}</small></span>${x.du?`<b>${dur(x.du)}</b>`:''}</li>`).join('')}</ol>${tot?`<p class="mu mgtot">Gesamt ${dur(tot)}${p.some(x=>!x.du)?' (ohne Stücke ohne Dauer)':''}</p>`:''}</section>`:'';
  const aud=au.length?`<section class="pan"><h3>Demoaufnahmen</h3>${au.map(a=>`<a class="mgl" href="${E(a.u)}" target="_blank" rel="noopener"><span>▶ ${E(a.n)}${a.du?` <small>${dur(a.du)}</small>`:''}</span><b>Anhören ↗</b></a>`).join('')}<p class="mu">Die Aufnahme spielt in OneDrive ab.</p></section>`:'';
  let notes;
  if(!(c.st||[]).length)notes=`<p class="mu">Für dieses Konzert gibt es noch keine Einzelstimmen. Hier sind die ganzen PDFs mit allen Stimmen.</p>${og.map(ogl).join('')}${tip}`;
  else{const gs=[];for(const x of c.st){let g=gs.find(q=>q.g===x.g);if(!g)gs.push(g={g:x.g,v:[]});g.v.push(x)}
   notes=`<p class="mu">Stimme wählen</p>${gs.map(g=>`<div class="mgreg">${g.g?`<h4>${E(g.g)}</h4>`:''}<div class="mgv">${g.v.map(x=>`<a class="mgch${x===v?' on':''}" href="${x===v?hr(c.n):hr(c.n,x.k)}">${E(x.n)}</a>`).join('')}</div></div>`).join('')}
   ${v?`<div id="mgsel" class="mgselv"><h4>${E(v.n)}</h4>${pdf(v.u,'Ganzes Konzert',`${v.s.length} ${v.s.length===1?'Stück':'Stücke'} in Programmreihenfolge`,'mgp')}
    ${[...v.s.map(x=>[x.nr,pdf(x.u,`<i>${x.nr}</i> ${E(x.t)}`,'')]),...og.map(o=>[o.nr,ogl(o)])].sort((a,b)=>a[0]-b[0]).map(a=>a[1]).join('')}
    ${og.length?`<p class="mu">${og.length===1?'Ein Stück hat':og.length+' Stücke haben'} noch keine Einzelstimmen und ${og.length===1?'ist':'sind'} nicht in der Mappe «Ganzes Konzert». Dafür gibt es die ganze PDF mit allen Stimmen.</p>`:''}${tip}</div>`:''}`}
  return`<section class="mgmain"><a class="mgbk" href="#">← Alle Konzerte</a><div class="mghd"><h1>${E(c.n)}</h1><p class="mu">${E(day(c.d))}${past(c)?' · vorbei':''}</p></div>
  ${prog}${aud}<section class="pan" id="mgnoten"><h3>Noten</h3>${notes}</section></section>`}
 function view(){if(err)return`<div class="mgone"><header class="mgh"><img src="${E(ICON)}" width="36" height="36" alt=""><h1>Noten</h1></header><div class="pan"><p>${E(err)}</p><button class="b" onclick="location.reload()">Nochmals versuchen</button></div></div>`;
  if(!D)return'<p class="mu mgone">Wird geladen …</p>';
  const ks=D.k,s=st();let c=ks.find(x=>x.n===s.k)||null;
  // auf dem breiten Bildschirm (oder mit nur einem Konzert) gleich das nächste Konzert zeigen
  if(!c&&(wide()||ks.length===1))c=ks.filter(x=>!past(x)).sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999'))[0]||ks.filter(past).sort((a,b)=>b.d.localeCompare(a.d))[0]||null;
  return`<div class="mgw${c&&(s.k||ks.length===1)?' mgsel':''}">${side(ks,c)}${c?main(c,s.s):'<section class="mgmain mgempty"></section>'}</div>`}
 let lastK=null;
 const draw=()=>{const s=st();root.innerHTML=view();const el=s.s&&document.getElementById('mgsel');if(el&&s.k===lastK)el.scrollIntoView({block:'start',behavior:'smooth'});else if(s.k!==lastK)window.scrollTo(0,0);lastK=s.k};
 addEventListener('hashchange',draw);addEventListener('resize',()=>{if(!st().k)draw()});
 fetch(`https://raw.githubusercontent.com/${repo}/HEAD/mitglieder.json?t=${Date.now()}`,{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error(r.status===404?'Es sind noch keine Noten freigegeben.':'Die Liste konnte nicht geladen werden (Fehler '+r.status+').');return r.json()})
  .then(j=>{D=j;draw()}).catch(e=>{err=e.message&&/freigegeben|Fehler/.test(e.message)?e.message:'Die Liste konnte nicht geladen werden. Bitte Internetverbindung prüfen.';draw()});
 draw()})();
