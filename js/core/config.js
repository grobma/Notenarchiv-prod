// Konfiguration: Version, Microsoft-App-Registrierung, Icon, Design
const ICON=document.querySelector('link[rel=icon]').href;
(()=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=180;const x=c.getContext('2d');x.fillStyle='#3a29f0';x.fillRect(0,0,180,180);x.drawImage(i,0,0,180,180);const l=document.createElement('link');l.rel='apple-touch-icon';l.href=c.toDataURL('image/png');document.head.appendChild(l)};i.src=ICON})();
// Akzentfarben: [Schlüssel, Name, Farbe hell, Farbe dunkel]
const ACC=[['indigo','Indigo','#3322e8','#a59cff'],['blau','Blau','#2563eb','#7aa7ff'],['petrol','Petrol','#0f766e','#4fd1c5'],['smaragd','Smaragd','#059669','#4ade80'],['bernstein','Bernstein','#b45309','#fbbf24'],['orange','Orange','#ea580c','#fb923c'],['rot','Rot','#dc2626','#f87171'],['himbeere','Himbeere','#db2777','#f472b6'],['violett','Violett','#7c3aed','#c4b5fd'],['graphit','Graphit','#334155','#cbd5e1']];
// Design (na_theme: auto/light/dark) und Akzentfarbe (na_acc) aus dem Browser anwenden
const applyTheme=()=>{const t=localStorage.getItem('na_theme')||'auto',r=document.documentElement;if(t==='auto')delete r.dataset.theme;else r.dataset.theme=t;
 const a=ACC.find(x=>x[0]===localStorage.getItem('na_acc'))||ACC[0],[,,L,D]=a,dk=`--ac:${D};--soft:color-mix(in srgb,${D} 16%,#131c2e)`;let st=document.getElementById('accst');if(!st){st=document.createElement('style');st.id='accst';document.head.appendChild(st)}
 st.textContent=a===ACC[0]?'':`:root{--ac:${L};--soft:color-mix(in srgb,${L} 11%,#fff)}@media(prefers-color-scheme:dark){:root:not([data-theme=light]){${dk}}}:root[data-theme=dark]{${dk}}`};applyTheme();
const VER='2.18.1',VERD='21.12.2026';
// Repository mit der Linkliste für die Mitgliederseite (mitglieder.json); änderbar in den Einstellungen (cfg.mg.repo)
const MG_REPO='grobma/Notenarchiv-mitglieder';
const CFG={clientId:'6ea3f370-5ea4-400b-94ca-7a42aa3bcbbb',authority:'https://login.microsoftonline.com/common'};
