// Modul Serienarbeit: viele Stücke nacheinander oder miteinander bearbeiten
//   «Speichern und nächstes» im Stück-Formular (saveNx) und im Stimmen-Editor (stSaveNx)
//   Stückliste: mehrere Stücke ankreuzen (S.ms), gemeinsam Besetzung und Schwierigkeit setzen oder ins Konzert legen
// S.seq: IDs in der Reihenfolge der Liste oder des Programms, woher man gekommen ist; gesetzt in A.sel und A.cRec (srSet).
// S.seqI: die Liste war nach «Stimmen unvollständig» gefiltert, dann gehören auch erkannte Stücke zur Reihe
function srSet(){const c=S.view==='concerts'&&cur();if(c)S.seq=c.items.map(i=>srcOf(c,i)).filter(Boolean);else if(S.view==='pieces'&&!S.sel)S.seq=sorted(list()).map(x=>x.id);else if(S.view!=='pieces')S.seq=null;else return;S.seqI=!c&&S.nst==='miss'}
// Stücke nach diesem in der Reihe, die noch etwas brauchen. Kein Sprung zurück an den Anfang: was man übersprungen hat, kommt nicht dauernd wieder
function srRest(id,ok){const l=S.seq&&S.seq.includes(id)?S.seq:sorted(S.data).map(x=>x.id);return l.slice(l.indexOf(id)+1).map(byId).filter(x=>x&&ok(x))}
const srAng=x=>miss(m(x));
const srSti=x=>x.pdfs.length>0&&(!stOf(x)||!!stOf(x).x||stChanged(x)||!!S.seqI&&vMissing(stOf(x).v).length>0);
// Knopf und Hinweis im Stück-Formular
const srNote=id=>{const r=srRest(id,srAng);return r.length?`<span class="mu f1">Danach «${esc(m(r[0]).title)}», noch ${pl(r.length,'Stück','Stücke')} mit fehlenden Angaben.</span>`:''};
const srBtn=id=>srRest(id,srAng).length?'<button class="b" data-a="saveNx">Speichern und nächstes</button>':'';
// Knopf im Stimmen-Editor; aus dem Druck und beim Einsortieren führt Speichern dorthin zurück
const srStBtn=()=>{if(!ED||ED.ret&&ED.ret!=='concerts')return'';const r=srRest(ED.id,srSti);return r.length?`<button class="b" data-a="stSaveNx" title="Danach öffnet sich «${esc(m(r[0]).title)}», noch ${pl(r.length,'Stück','Stücke')}">Speichern und nächstes</button>`:''};
// während man prüft, liest der Hintergrund schon die zwei nächsten Stücke
const srPre=x=>{if(typeof bgAdd==='function'&&(!ED.ret||ED.ret==='concerts'))bgAdd(srRest(x.id,srSti).filter(y=>!stOf(y)).slice(0,2))};

/* ---------- Mehrere Stücke ankreuzen ---------- */
const msIds=()=>[...S.ms||[]].filter(byId);
// in der Reihenfolge der Liste
const msList=()=>{const s=new Set(msIds());return sorted(S.data).filter(x=>s.has(x.id))};
function msBar(){const n=msIds().length,l=list(),on=l.filter(x=>S.ms.has(x.id)).length,d=n?'':' disabled';
 return`<b>${n} ausgewählt</b>${n>on?`<span class="mu">${n-on} davon nicht in dieser Liste</span>`:''}<span class="f1"></span>${on<l.length?`<button class="b sm" data-a="msAll">Alle ${l.length} auswählen</button>`:''}${n?'<button class="b sm" data-a="msNone">Auswahl leeren</button>':''}<button class="b sm" data-a="msSet"${d}>Angaben setzen</button><button class="b sm" data-a="msConc"${d}>Ins Konzert</button><button class="b sm p" data-a="msOn">Fertig</button>`}
const msPaint=()=>{const b=$('#msb');if(b)b.innerHTML=msBar();document.querySelectorAll('[data-a="msT"]').forEach(e=>{const on=S.ms.has(e.dataset.v);e.classList.toggle('mson',on);e.setAttribute('aria-pressed',on)})};
Object.assign(A,{
 async saveNx(){const id0=S.sel;if(!srRest(id0,srAng).length)return A.saveEdit();if(!await A.saveEdit())return;
  const n=srRest(S.sel,srAng)[0];if(!n)return toast('Gespeichert. Das war das letzte Stück mit fehlenden Angaben.');
  const top=S.lsTop;A.sel(n.id);S.lsTop=top;S.tab='angaben';await A.edit();
  // gleich ins erste leere Feld; auf Handy und Tablet nicht, sonst geht die Tastatur auf
  if(!matchMedia('(pointer:coarse)').matches){const e=['e_c','e_i','e_d'].map(i=>$('#'+i)).find(e=>e&&!e.value);if(e)e.focus({preventScroll:true})}},
 async stSaveNx(){const id=ED&&ED.id,ret=ED&&ED.ret;if(!id||!await A.stSave())return;const n=srRest(id,srSti)[0];if(!n)return;
  if(ret==='concerts')return A.cRec(n.id);S.view='pieces';S.sel=n.id;S.tab='noten';render();return stStart(n,!stOf(n))},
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
