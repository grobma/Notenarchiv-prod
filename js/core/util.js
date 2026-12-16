// Hilfsfunktionen: DOM, Texte, Toast, Fortschritt, IndexedDB, Dateiauswahl, Datum
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nice=s=>s.replace(/^\d+_/,'').replace(/_/g,' ');
const hue=s=>Math.abs([...s].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%360;
const toast=(t,err)=>{const e=$('#toast')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'toast'}));e.textContent=t;e.className='show'+(err?' err':'');clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='',3200)};
const db=()=>new Promise((o,e)=>{const r=indexedDB.open('notenarchiv',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>o(r.result);r.onerror=e});
const idb=async(k,v)=>{const d=await db();return new Promise(o=>{const s=d.transaction('h',v?'readwrite':'readonly').objectStore('h'),r=v?s.put(v,k):s.get(k);r.onsuccess=()=>o(r.result)})};
const pickFiles=(acc,mul)=>new Promise(o=>{const i=document.createElement('input');i.type='file';i.accept=acc;i.multiple=mul;i.onchange=()=>o([...i.files]);i.click()});
const prog=(t,f)=>{if(S.quiet)return;for(const[a,b]of[['pbt','pbi'],['bt','bi']]){const e=$('#'+a),i=$('#'+b);if(e)e.textContent=t;if(i&&f!=null)i.style.width=Math.round(f*100)+'%'}};
const busy=t=>{const e=$('#busy');if(e)e.className=t?'on':'';if(t)prog(t,.03)};
async function work(t,f){busy(t);try{return await f()}finally{busy()}}
const fmt=i=>i?i.split('-').reverse().join('.'):'',toISO=t=>{t=(t||'').trim();if(!t)return'';const r=t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);if(!r)return null;const d=new Date(+r[3],r[2]-1,+r[1]);return d.getDate()==r[1]&&d.getMonth()==r[2]-1?`${r[3]}-${r[2].padStart(2,'0')}-${r[1].padStart(2,'0')}`:null};
