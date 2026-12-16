// Konfiguration: Version, Microsoft-App-Registrierung, Icon, Design
const ICON=document.querySelector('link[rel=icon]').href;
(()=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=180;const x=c.getContext('2d');x.fillStyle='#3a29f0';x.fillRect(0,0,180,180);x.drawImage(i,0,0,180,180);const l=document.createElement('link');l.rel='apple-touch-icon';l.href=c.toDataURL('image/png');document.head.appendChild(l)};i.src=ICON})();
const applyTheme=()=>{const t=localStorage.getItem('na_theme')||'auto';if(t==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t};applyTheme();
const VER='1.10.0',VERD='16.12.2026';
const CFG={clientId:'6ea3f370-5ea4-400b-94ca-7a42aa3bcbbb',authority:'https://login.microsoftonline.com/common'};
