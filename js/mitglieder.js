// Mitgliederseite: Konzert und Stimme wählen, PDF in OneDrive öffnen (dort drucken oder herunterladen). Ohne Anmeldung.
// Liest die Linkliste mitglieder.json, die die Verwalter-App beim Erstellen der Mappen ins GitHub-Repository schreibt
// (Standard MG_REPO aus config.js, sonst ?r=besitzer/name). Aufbau: {v, t, ml, k:[{n, d, st:[{k, n, g, u, s:[{nr, t, u}]}], og:[{nr, t, f:[{n, u}]}]}]};
// og: Stücke ohne Einzelstimmen, die Mitglieder bekommen die ganzen Original-PDFs (alle Stimmen).
// Die Auswahl steht in der Adresse (#k=Konzert&s=Stimme), so lässt sich die eigene Stimme als Lesezeichen speichern.
(()=>{const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const repo=new URLSearchParams(location.search).get('r')||MG_REPO,root=document.getElementById('mg');let D=null,err='';
 const day=d=>d?new Date(d+'T12:00').toLocaleDateString('de-CH',{weekday:'short',day:'numeric',month:'long',year:'numeric'}):'';
 const today=new Date().toLocaleDateString('sv-SE');
 const st=()=>{const h=new URLSearchParams(location.hash.slice(1));return{k:h.get('k')||'',s:h.get('s')||''}};
 const go=(k,s)=>{const h=new URLSearchParams();if(k)h.set('k',k);if(s)h.set('s',s);location.hash=h.toString();try{if(s)localStorage.setItem('na_mg_s',s)}catch{}};
 const head=(t,back)=>`<header class="mgh">${back?`<a class="mgbk" href="${back}">← Zurück</a>`:`<img src="${E(ICON)}" width="40" height="40" alt="">`}<h1>${t}</h1></header>`;
 const tip='<p class="mu mgtip">Die PDF öffnet sich in OneDrive. Dort auf «Drucken» oder «Herunterladen» tippen. Eine Anmeldung ist nicht nötig.</p>';
 const cb=x=>`<a class="mgc${x.d&&x.d<today?' mgold':''}" href="#${new URLSearchParams({k:x.n})}"><b>${E(x.n)}</b><small>${E(day(x.d))||'&nbsp;'}${x.d&&x.d<today?' · vorbei':''}</small></a>`;
 // Stücke ohne Einzelstimmen: pro Original-PDF ein Link
 const ogl=o=>o.f.map(f=>pdf(f.u,`<i>${o.nr}</i> ${E(o.t)}`,`Ganze PDF «${E(f.n.replace(/\.pdf$/i,''))}», alle Stimmen`)).join('');
 const pdf=(u,t,sub,cls='')=>`<a class="mgl ${cls}" href="${E(u)}" target="_blank" rel="noopener"><span>${t}${sub?`<small>${sub}</small>`:''}</span><b>PDF ↗</b></a>`;
 function view(){if(err)return head('Noten für Mitglieder')+`<div class="pan"><p>${E(err)}</p><button class="b" onclick="location.reload()">Nochmals versuchen</button></div>`;
  if(!D)return head('Noten für Mitglieder')+'<p class="mu">Wird geladen …</p>';
  const ks=D.k,up=ks.filter(c=>!c.d||c.d>=today),past=ks.filter(c=>c.d&&c.d<today).sort((a,b)=>b.d.localeCompare(a.d)),s=st(),c=ks.find(x=>x.n===s.k)||(ks.length===1&&!s.k?ks[0]:null),foot=`<footer class="mgf mu">${D.ml?`<a href="${E(D.ml)}" target="_blank" rel="noopener">Alle Ordner in OneDrive ↗</a> · `:''}Stand ${E(new Date(D.t).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'}))}</footer>`;
  if(!c)return head('Noten für Mitglieder')+(ks.length?`<p class="mu">Konzert wählen</p>${up.length?`<section class="mgs"><h2>Anstehend</h2><div class="mgg">${up.map(cb).join('')}</div></section>`:''}${past.length?`<section class="mgs"><h2>Vergangen</h2><div class="mgg">${past.map(cb).join('')}</div></section>`:''}`:'<div class="pan"><p>Zurzeit sind keine Noten freigegeben.</p></div>')+foot;
  const back=ks.length>1?'#':'',v=c.st.find(x=>x.k===s.s);
  const og=c.og||[];
  if(!c.st.length)return head(E(c.n),back)+`<p class="mu">${E(day(c.d))}${c.d&&c.d<today?' (vorbei)':''}</p><p class="mu">Für dieses Konzert gibt es noch keine Einzelstimmen. Hier sind die ganzen PDFs mit allen Stimmen.</p><section class="mgs">${og.map(ogl).join('')}</section>${tip}`+foot;
  if(!v){const gs=[];for(const x of c.st){let g=gs.find(q=>q.g===x.g);if(!g)gs.push(g={g:x.g,v:[]});g.v.push(x)}let last='';try{last=localStorage.getItem('na_mg_s')||''}catch{}const lv=c.st.find(x=>x.k===last);
   return head(E(c.n),back)+`<p class="mu">${E(day(c.d))}${c.d&&c.d<today?' (vorbei)':''}${c.d?' · ':''}Stimme wählen</p>${lv?`<a class="mgl mgp" href="#${new URLSearchParams({k:c.n,s:lv.k})}"><span>${E(lv.n)}<small>zuletzt gewählt</small></span><b>→</b></a>`:''}
   ${gs.map(g=>`<section class="mgs">${g.g?`<h2>${E(g.g)}</h2>`:''}<div class="mgv">${g.v.map(x=>`<a class="mgc" href="#${new URLSearchParams({k:c.n,s:x.k})}">${E(x.n)}</a>`).join('')}</div></section>`).join('')}`+foot}
  try{localStorage.setItem('na_mg_s',v.k)}catch{}
  return head(E(v.n),'#'+new URLSearchParams({k:c.n}))+`<p class="mu">${E(c.n)}${c.d?' · '+E(day(c.d)):''}${c.d&&c.d<today?' (vorbei)':''}</p>
   ${pdf(v.u,'Ganzes Konzert',`${v.s.length} ${v.s.length===1?'Stück':'Stücke'} in Programmreihenfolge`,'mgp')}
   <section class="mgs"><h2>Einzelne Stücke</h2>${[...v.s.map(p=>[p.nr,pdf(p.u,`<i>${p.nr}</i> ${E(p.t)}`,'')]),...og.map(o=>[o.nr,ogl(o)])].sort((a,b)=>a[0]-b[0]).map(a=>a[1]).join('')}</section>
   ${og.length?`<p class="mu">${og.length===1?'Ein Stück hat':og.length+' Stücke haben'} noch keine Einzelstimmen und ${og.length===1?'ist':'sind'} nicht in der Mappe «Ganzes Konzert». Dafür gibt es die ganze PDF mit allen Stimmen.</p>`:''}${tip}`+foot}
 const draw=()=>{root.innerHTML=view();window.scrollTo(0,0)};
 addEventListener('hashchange',draw);
 fetch(`https://raw.githubusercontent.com/${repo}/HEAD/mitglieder.json?t=${Date.now()}`,{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error(r.status===404?'Es sind noch keine Noten freigegeben.':'Die Liste konnte nicht geladen werden (Fehler '+r.status+').');return r.json()})
  .then(j=>{D=j;draw()}).catch(e=>{err=e.message&&/freigegeben|Fehler/.test(e.message)?e.message:'Die Liste konnte nicht geladen werden. Bitte Internetverbindung prüfen.';draw()});
 draw()})();
