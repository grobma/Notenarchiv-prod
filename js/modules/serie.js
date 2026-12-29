// Modul Mehrfachauswahl: in der Stückliste mehrere Stücke ankreuzen (S.ms), gemeinsam Besetzung und Schwierigkeit setzen oder ins Konzert legen
const msIds=()=>[...S.ms||[]].filter(byId);
// in der Reihenfolge der Liste
const msList=()=>{const s=new Set(msIds());return sorted(S.data).filter(x=>s.has(x.id))};
function msBar(){const n=msIds().length,l=list(),on=l.filter(x=>S.ms.has(x.id)).length,d=n?'':' disabled';
 return`<b>${n} ausgewählt</b>${n>on?`<span class="mu">${n-on} davon nicht in dieser Liste</span>`:''}<span class="f1"></span>${on<l.length?`<button class="b sm" data-a="msAll">Alle ${l.length} auswählen</button>`:''}${n?'<button class="b sm" data-a="msNone">Auswahl leeren</button>':''}<button class="b sm" data-a="msSet"${d}>Angaben setzen</button><button class="b sm" data-a="msConc"${d}>Ins Konzert</button><button class="b sm p" data-a="msOn">Fertig</button>`}
const msPaint=()=>{const b=$('#msb');if(b)b.innerHTML=msBar();document.querySelectorAll('[data-a="msT"]').forEach(e=>{const on=S.ms.has(e.dataset.v);e.classList.toggle('mson',on);e.setAttribute('aria-pressed',on)})};
Object.assign(A,{
 msOn(){S.ms=S.ms?null:new Set();S.pm=S.fopen=false;render()},
 msT(v){if(!S.ms)return;if(S.ms.has(v))S.ms.delete(v);else S.ms.add(v);msPaint()},
 msAll(){for(const x of list())S.ms.add(x.id);msPaint()},
 msNone(){S.ms.clear();msPaint()},
 msSet(){const n=msIds().length;if(!n)return;const d=$('#dlg'),ins=[...new Set(S.data.map(x=>m(x).instr).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));d.className='';
  d.innerHTML=`<h2>Angaben für ${pl(n,'Stück','Stücke')}</h2><p class="mu mb10">Was du hier leer lässt, bleibt bei allen, wie es ist.</p><label>Besetzung<input id="ms_i" list="ms_il" autocomplete="off"><datalist id="ms_il">${ins.map(i=>`<option value="${esc(i)}">`).join('')}</datalist></label><label>Schwierigkeit<select id="ms_d"><option value="">Nicht ändern</option>${DIF.filter(Boolean).map(v=>`<option>${v}</option>`).join('')}</select></label><label class="ck"><input type="checkbox" id="ms_o"> Vorhandene Angaben ersetzen</label><p class="mu">Ohne Häkchen füllt die App nur leere Felder aus.</p><div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="msSave">Speichern</button></div>`;
  d.showModal();$('#ms_i').focus()},
 msSave(){const f={instr:$('#ms_i').value.trim(),difficulty:$('#ms_d').value},over=$('#ms_o').checked;if(!f.instr&&!f.difficulty)return toast('Bitte Besetzung oder Schwierigkeit wählen',1);
  const ch=[];let keep=0;for(const x of msList()){const a=m(x),b={...a};let k=0;for(const q in f)if(f[q]&&a[q]!==f[q]){if(a[q]&&!over)k=1;else b[q]=f[q]}if(k)keep++;const t=prDiff(a,b);if(t.length){S.M.pieces[x.id]=b;ch.push([x,t])}}
  if(ch.length){const sv=saveM();for(const[x,t]of ch)lgS(sv,x,t.join('; '))}
  S.ms.clear();$('#dlg').close();render();toast((ch.length?`Angaben bei ${pl(ch.length,'Stück','Stücken')} gesetzt`:'Nichts geändert')+(keep?`. Bei ${pl(keep,'Stück','Stücken')} blieb Vorhandenes stehen.`:''))},
 msConc(){const n=msIds().length;if(!n)return;if(!S.C.length)return toast('Es gibt noch kein Konzert. Lege zuerst unter «Konzerte» eines an.',1);
  const t=new Date().toLocaleDateString('sv-SE'),o=c=>!c.date||c.date>=t?'0'+(c.date||'9999'):'1'+c.date,cs=[...S.C].sort((a,b)=>o(a).localeCompare(o(b))),d=$('#dlg');d.className='';
  d.innerHTML=`<h2>${pl(n,'Stück','Stücke')} ins Konzert</h2><label>Konzert oder Mappe<select id="ms_c">${cOpts(cs)}</select></label><p class="mu">Die Stücke kommen in der Reihenfolge der Liste ans Ende des Programms.</p><div class="row dlgb"><button class="b" data-a="dclose">Abbrechen</button><button class="b p" data-a="msAdd">Hinzufügen</button></div>`;d.showModal()},
 async msAdd(){const c=$('#ms_c').value,xs=msList();$('#dlg').close();await addToC(c,xs);if(S.ms){S.ms.clear();render()}},
});
['msOn','msT','msAll','msNone'].forEach(a=>SAFE.add(a));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.ms&&S.view==='pieces'&&!S.sel&&!S.pm&&!S.fopen&&!document.querySelector('dialog[open]')&&!e.target.matches('input'))A.msOn()});
