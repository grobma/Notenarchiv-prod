// Modul Übersicht: Startseite mit Kennzahlen, nächstem Konzert, Pflegeliste
function home(){const inc=S.data.filter(x=>!m(x).composer),nop=S.data.filter(x=>!x.pdfs.length),rec=[...S.data].sort((a,b)=>b.mod-a.mod).slice(0,6),today=new Date().toLocaleDateString('sv-SE'),next=[...S.C].filter(c=>c.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const st=(n,l)=>`<div class="st"><b>${n}</b><span>${l}</span></div>`;
 return`<div class="bar"><h1>Übersicht</h1></div><div class="stats">${st(S.data.length,'Stücke')}${st(new Set(S.data.map(x=>x.g)).size,'Genres')}${st(S.data.reduce((a,x)=>a+x.pdfs.length,0),'PDF-Dateien')}${st(S.C.length,'Konzerte')}</div>
 <div class="pan"><h3>Nächstes Konzert</h3>${next?`<div class="it"><a data-a="csel" data-v="${esc(next.name)}"><b>${esc(next.name)}</b></a><span>${next.date.split('-').reverse().join('.')} · ${next.items.length} Stücke</span></div>`:'<span class="mu">Kein anstehendes Konzert. Lege unter «Konzerte» eines an.</span>'}</div>
 <div class="pan"><h3>Zu pflegen</h3><div class="it"><span>${inc.length} Stücke ohne Komponist</span></div><div class="it"><span>${nop.length} Stücke ohne PDF</span></div>${S.orph.length?`<div class="it"><a data-a="nav" data-v="orph">${S.orph.length} lose PDFs ohne Stückordner (einsortieren)</a></div>`:''}</div>
 <div class="pan"><h3>Zuletzt geändert</h3>${rec.map(x=>`<div class="it"><a data-a="sel" data-v="${esc(x.id)}">${esc(m(x).title)}</a><small>${x.mod?new Date(x.mod).toLocaleDateString('de-CH'):''}</small></div>`).join('')||'<span class="mu">Noch keine Stücke.</span>'}</div>`}
VIEWS.home=home;
