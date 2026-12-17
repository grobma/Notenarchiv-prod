// Modul Einstellungen: Darstellung (automatisch, hell, dunkel) und Akzentfarbe. Gilt nur für diesen Browser.
VIEWS.settings=()=>{const t=localStorage.getItem('na_theme')||'auto',a=localStorage.getItem('na_acc')||'indigo';
 return`<div class="bar"><h1>Einstellungen</h1></div><div class="setg">
 <div class="pan"><h3>Darstellung</h3><p class="mu mb10">«Automatisch» folgt der Einstellung des Geräts.</p><div class="thm">${[['auto','Automatisch'],['light','Hell'],['dark','Dunkel']].map(([v,l])=>`<button class="thc ${t===v?'on':''}" data-a="setTheme" data-v="${v}" aria-pressed="${t===v}"><span class="tpv ${v}"><i></i><i></i></span>${l}</button>`).join('')}</div></div>
 <div class="pan"><h3>Farbe</h3><p class="mu mb10">Akzentfarbe für Knöpfe, Auswahl und Hervorhebungen.</p><div class="sws">${ACC.map(([k,n,L,D])=>`<button class="sw ${a===k?'on':''}" data-a="setAcc" data-v="${k}" style="--sw:${L};--swd:${D}" aria-pressed="${a===k}" aria-label="${n}"><i>${a===k?'✓':''}</i><span>${n}</span></button>`).join('')}</div></div>
 <div class="pan"><h3>Archiv und Konto</h3><div class="it"><span>Ordner<small>${esc(S.root?S.root.name:'–')}</small></span><button class="b sm" data-a="choose">Anderen Ordner verbinden</button></div><div class="it"><span>Angemeldet als<small>${esc(acct&&acct.username||'–')}</small></span><button class="b sm" data-a="logout">Abmelden</button></div><div class="it"><span>Version<small>${VER} · Stand ${VERD}</small></span></div></div>
 <p class="mu">Diese Einstellungen gelten nur für diesen Browser auf diesem Gerät.</p></div>`};
Object.assign(A,{
 setTheme(v){localStorage.setItem('na_theme',v);applyTheme();render()},
 setAcc(v){localStorage.setItem('na_acc',v);applyTheme();render()},
});
SAFE.add('setTheme');SAFE.add('setAcc');
