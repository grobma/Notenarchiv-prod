// Modul Motto: Programm für ein Konzert aus dem eigenen Archiv vorschlagen («Programm vorschlagen» in der Konzertansicht)
// Ohne KI und ohne Internet: Das Motto wird mit den Themen in motto-themen.js verglichen (moThemes). Die Themen und die Wörter des Mottos
// werden in Titel, Komponist, Genre und Bemerkungen der Stücke gesucht (moHit). Daraus stellt moPick ein Programm in der gewünschten Länge zusammen.
// Das Motto steht in _notenarchiv.json unter concerts[name].mo. Alles andere (MO) gilt nur, solange die App offen ist.
const MOD=240;   // Annahme für Stücke ohne Dauer (Sekunden)

/* ---------- Texte vergleichen ---------- */
// « wort wort » ohne Akzente und Satzzeichen; Umlaute als a/o/u, die Wörter aus den Themen passen auch auf ae/oe/ue (moRx)
const moTx=s=>' '+fold(s).replace(/'/g,'').replace(/[^a-z0-9]+/g,' ').trim()+' ';
const moEs=w=>[...w.toLowerCase()].map(c=>UML[c]?`(?:${UML[c][0]}|${UML[c]})`:fold(c).replace(/[^a-z0-9]/g,' ')).join('');
const moRx=l=>l?new RegExp(l.split('|').map(w=>w[0]==='='?` ${moEs(w.slice(1))} `:w[0]==='~'?moEs(w.slice(1)):' '+moEs(w)).join('|')):null;
// Suchmuster eines Themas, erst bei Bedarf gebaut
const moT=e=>e.r||(e.r={m:moRx([e.m,e.k].filter(Boolean).join('|')),t:moRx([e.m,e.t,...e.c.split('|').filter(w=>w.includes(' '))].filter(Boolean).join('|')),c:moRx(e.c),g:moRx(e.g),o:e.o?new RegExp(moRx(e.o).source,'g'):null});
const moThemes=q=>{const t=moTx(q);return MOTTO.filter(e=>moT(e).m.test(t)).map(e=>e.n)};
// Wörter, die in einem Motto nichts über die Stücke sagen
const MOSW=new Set('und oder der die das den dem des ein eine einer eines einem einen mit von vom zum zur fur auf aus bei im in am an um uber unter durch nach vor ohne wir uns unser unsere unserer ihr sie ist sind war bis ins the and of for with from our motto konzert konzerte abend abends jahreskonzert unterhaltung unterhaltungsabend unterhaltungskonzert musik musikalisch musikalische musikalischer klang klange klangvoll klingt melodie melodien lieder reise welt voll voller ganz alles rund mal gala jahr jahre brass band verein musikverein musikgesellschaft night nights concert show party tribute best hits meets goes'.split(' '));
// Suchmuster für die eigenen Wörter des Mottos: ohne Endung, ab 5 Buchstaben auch innerhalb zusammengesetzter Wörter
function moWords(q){const o=[];for(const w0 of String(q).split(/[^\p{L}\p{N}]+/u)){const w=fold(w0);if(w.length<3||MOSW.has(w)||/^\d+$/.test(w))continue;const s=w.length>=6?w.replace(/(en|er|es|e|n|s)$/,''):w,k=w0.toLowerCase().slice(0,s.length);
  if(!o.some(e=>e.w===w0))o.push({w:w0,r:new RegExp(s.length>=5?moEs(k):` ${moEs(k)} `),gr:new RegExp(' '+moEs(k))})}return o}

/* ---------- Stücke bewerten ---------- */
// Wie gut passt ein Stück? {p: Punkte, why: [Gründe]}; ws: Wörter des Mottos, th: Themen. WO: wo der Treffer steht (nach Punkten), beim Titel sieht man es selbst
const WO={7:'',6:'',5:' (Name)',4.1:' (Genre)',4:' (Bemerkungen)',3:' (Komponist)'};
function moHit(x,ws,th){const d=m(x),t=moTx(d.title),n=moTx(d.notes),c=moTx(`${d.composer} ; ${d.arranger}`),cc=moTx(d.composer),g=moTx(nice(x.g)),why=[];let p=0;
 for(const{w,r,gr}of ws){const k=r.test(t)?7:r.test(c)?5:gr.test(g)?4.1:r.test(n)?4:0;if(k){p=Math.max(p,k)+(p?1:0);why.push(`«${w}»`+WO[k])}}
 for(const e of th){const r=moT(e),k=r.t.test(r.o?t.replace(r.o,' '):t)?6:r.t.test(n)?4:r.g&&r.g.test(g)?4.1:r.c&&r.c.test(cc)?3:0;if(k){p=Math.max(p,k)+(p?1:0);why.push(e.n+WO[k])}}
 return{p,why}}
// Zuletzt gespielt oder in einem anderen Konzert mit Datum eingeplant
const moLast=(x,c)=>[lastPlay(x),...S.C.filter(k=>k!==c&&k.date&&inC(k,x)).map(k=>k.date)].sort().pop()||'';
const moDur=x=>m(x).dur||MOD;
// Alle Stücke mit Bewertung. l: passend und erlaubt, f: erlaubt, aber ohne Bezug zum Motto, out: passend, aber wegen eines Wunsches ausgelassen
function moRate(){const c=moC(),th=MOTTO.filter(e=>MO.th.has(e.n)),ws=moWords(MO.q+' '+MO.kw),free=!th.length&&!ws.length,l=[],f=[],out={neu:0,dif:0,gen:0,pdf:0,sai:0},
  y=new Date((c.date||today())+'T12:00');y.setFullYear(y.getFullYear()-+MO.ns);const lim=+MO.ns?y.toLocaleDateString('sv-SE'):'9999',sx=(c.date||'').slice(5,7)==='12'||MO.gen.size?[]:MOTTO.filter(e=>e.x&&!MO.th.has(e.n)),sai=(x,d)=>sx.some(e=>{const r=moT(e);return r.t.test(moTx(d.title))||r.g.test(moTx(nice(x.g)))});
 for(const x of S.data){if(inC(c,x))continue;const d=m(x),h=free?{p:0,why:[]}:moHit(x,ws,th),la=moLast(x,c),
   no=la&&la>lim?'neu':MO.dif&&d.difficulty&&DIF.indexOf(d.difficulty)>DIF.indexOf(MO.dif)?'dif':MO.gen.size&&!MO.gen.has(x.g)?'gen':!x.pdfs.length?'pdf':sai(x,d)?'sai':'';
  if(no){if(h.p)out[no]++;continue}
  // lange nicht gespielt, Favorit, Stimmen erkannt: kleine Vorteile bei gleich gutem Bezug
  const yr=la?Math.min(10,Math.max(0,(Date.now()-Date.parse(la))/315576e5)):4,r={x,...h,la,s:h.p+yr*.08+(d.fav?.6:0)+(typeof stOf==='function'&&stOf(x)?.3:0)+(d.dur?.2:0)+(MO.jit.get(x.id)||0)};
  (h.p||free?l:f).push(r)}
 const by=(a,b)=>b.s-a.s||deC.compare(m(a.x).title,m(b.x).title);return{l:l.sort(by),f:f.sort(by),out,free}}

/* ---------- Programm zusammenstellen ---------- */
const moZiel=()=>{const n=parseInt(MO.min,10);return n>0?n*60:0};
const moSum=l=>l.reduce((a,x)=>a+moDur(x),0);
const moHat=c=>moSum(c.items.map(i=>byId(srcOf(c,i))).filter(Boolean));
// Bestes passendes Stück nach dem anderen, bis die Dauer erreicht ist; Abwechslung bei Genre und Komponist, nie zweimal derselbe Titel
function moPick(R){const c=moC(),ziel=moZiel()||3600,o=[],n=k=>o.filter(k).length,tn=x=>moTx(bareTitle(m(x).title));let sum=moHat(c),rest=R.l.filter(r=>!MO.no.has(r.x.id));const da=new Set(c.items.map(i=>byId(srcOf(c,i))).filter(Boolean).map(tn));
 while(rest.length&&sum<ziel*.95&&o.length<40){rest=rest.filter(r=>sum+moDur(r.x)<=ziel*1.05+30&&!da.has(tn(r.x)));if(!rest.length)break;
  const val=r=>{const d=m(r.x);return r.s-.5*n(q=>q.x.g===r.x.g)-(d.composer?1.2*n(q=>m(q.x).composer===d.composer):0)},b=rest.reduce((a,r)=>val(r)>val(a)?r:a);
  o.push(b);da.add(tn(b.x));sum+=moDur(b.x);rest=rest.filter(r=>r!==b)}
 return moOrder(o.map(r=>r.x)).map(x=>x.id)}
// Reihenfolge: schwungvoller Anfang und Schluss, Ruhiges dazwischen und nicht zweimal hintereinander, Genres abwechseln
const MOAUF=moRx('~marsch|~märsche|=march|=marches|fanfar|ouvert|overture|intrada|prelude|präludium|flourish|=opening|festmusik'),MORUH=moRx('~choral|=hymn|=hymne|hymnen|ballad|=ave|=largo|adagio|=air|lullaby|wiegenlied|abendlied|nocturne|serenade|=prayer|gebet|=aria|=arie|gabriels oboe|cavatina|=love|romanz|romance|=lied|kirch|besinnlich');
const moArt=x=>{const t=moTx(m(x).title+' ; '+nice(x.g));return MORUH.test(t)?'r':MOAUF.test(t)?'a':''};
function moOrder(l){if(l.length<3)return l;const r=[...l],nimm=f=>{const i=r.findIndex(f);return i<0?null:r.splice(i,1)[0]},a=nimm(x=>moArt(x)==='a')||nimm(x=>moArt(x)!=='r'),z=nimm(x=>moArt(x)==='a')||nimm(x=>moArt(x)!=='r'),o=a?[a]:[];
 while(r.length){const v=o[o.length-1],ruhig=v&&moArt(v)==='r',nr=r.filter(x=>moArt(x)==='r').length,
   // ruhige Stücke gleichmässig verteilen
   will=!ruhig&&o.length&&nr&&nr*2>=r.length-1,w=x=>(moArt(x)==='r'?(ruhig?-4:will?3:-1):0)-(v&&x.g===v.g?1:0)-(v&&m(x).composer&&m(x).composer===m(v).composer?1:0);
  o.push(nimm((b=>x=>x===b)(r.reduce((p,x)=>w(x)>w(p)?x:p))))}
 return z?[...o,z]:o}

/* ---------- Dialog ---------- */
// MO: {c: Konzert, q: Motto, kw: weitere Stichwörter, min, dif, ns, gen: gewählte Genres, th: Themen, thA: davon selbst erkannt, thN: von Hand entfernt,
//      pick: vorgeschlagene Stück-IDs (null = noch nicht gesucht), no: abgelehnte IDs, jit: Zufallszuschlag für «Anderer Vorschlag», cp: werden gerade einzeln kopiert, all: ganze Trefferliste, opt: weitere Wünsche offen}
let MO=null;
const moC=()=>S.C.find(c=>c.name===MO.c);
const MONS=[['0','Egal'],['1','1 Jahr'],['2','2 Jahre'],['3','3 Jahre'],['5','5 Jahre'],['10','10 Jahre']];
const moSel=(id,l,v)=>`<select id="${id}">${l.map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${t}</option>`).join('')}</select>`;
const moKeep=()=>{for(const[k,i]of[['q','mo_q'],['kw','mo_kw'],['min','mo_min'],['dif','mo_dif'],['ns','mo_ns']]){const e=$('#'+i);if(e)MO[k]=e.value}const o=$('#mo_opt');if(o)MO.opt=o.open};
// Themen neu erkennen; was von Hand dazugenommen oder entfernt wurde, bleibt
function moErk(){const n=moThemes(MO.q+' '+MO.kw);for(const t of MO.thA)if(!n.includes(t))MO.th.delete(t);for(const t of n)if(!MO.thN.has(t))MO.th.add(t);MO.thA=new Set(n)}
const moInfo=r=>{const x=r.x,d=m(x);return[d.composer||nice(x.g),d.dur?fmtDur(d.dur):'ohne Dauer',d.difficulty,r.la?'zuletzt '+r.la.slice(0,4):'nie gespielt'].filter(Boolean).map(esc).join(' · ')};
const moRow=r=>`${esc(m(r.x).title)}<small>${moInfo(r)}</small>${r.why.length?`<small class="mowhy">Passt zu ${esc(r.why.join(', '))}</small>`:''}`;
const moB1=r=>`<button class="b sm" data-a="moPut" data-v="${esc(r.x.id)}" title="Nur dieses Stück sofort kopieren"${MO.cp.has(r.x.id)?' disabled>Wird kopiert …':'>'+kt(moC(),'Ins Konzert','In die Mappe')}</button>`;
const moLi=r=>`<div class="it moli"><span>${moRow(r)}</span><button class="b sm" data-a="moAdd" data-v="${esc(r.x.id)}">In den Vorschlag</button>${moB1(r)}</div>`;
function moRes(R){const c=moC(),all=new Map([...R.l,...R.f].map(r=>[r.x.id,r]));MO.pick=MO.pick.filter(id=>all.has(id));
 const ps=MO.pick.map(id=>all.get(id)),xs=ps.map(r=>r.x),hat=moHat(c),sum=moSum(xs)+hat,ziel=moZiel(),ohne=xs.filter(x=>!m(x).dur).length,
  more=R.l.filter(r=>!MO.pick.includes(r.x.id)),kurz=ziel&&sum<ziel*.9,o=R.out,
  aus=[[o.neu,'erst kürzlich gespielt oder schon eingeplant'],[o.dif,'zu schwierig'],[o.gen,'anderes Genre'],[o.pdf,'keine PDFs'],[o.sai,'Weihnachten']].filter(e=>e[0]).map(([n,t])=>`${n} (${t})`),
  sm=[...R.l,...R.f].length;
 return`<div class="row sp mt mohd"><h3>Vorschlag</h3>${xs.length?'<button class="b sm" data-a="moMix">Anderer Vorschlag</button>':''}</div>
 ${xs.length?`<p class="mu">${pl(xs.length,'Stück','Stücke')} · ${ohne||hat?'etwa ':''}${fmtTotal(sum)}${ziel?` von ${ziel/60} Min.`:''}${c.items.length?`, mit den ${pl(c.items.length,'Stück','Stücken')} im Programm`:''}${ohne?` (${ohne} ohne Dauer, mit 4 Min. gerechnet)`:''}</p>${pliHtml('m',ps.map(r=>({h:moRow(r),b:moB1(r)+'<button class="mini" data-a="moSw" data-v="'+esc(r.x.id)+'" title="Durch ein anderes Stück ersetzen" aria-label="Durch ein anderes Stück ersetzen">⇄</button>',t:'Aus dem Vorschlag entfernen'})))}`
  :`<p class="mu">${!sm?'Kein Stück im Archiv erfüllt deine Wünsche.':R.l.length?'Der Vorschlag ist leer.':'Kein Stück im Archiv passt erkennbar zu diesem Motto.'}</p>`}
 ${kurz&&!R.free&&xs.length?`<div class="warn"><b>Zu wenig passende Stücke für die gewünschte Dauer.</b> Nimm weitere Themen oder Stichwörter dazu, oder fülle mit den Stücken unten auf.</div>`:''}
 ${aus.length?`<p class="mu">Passend, aber ausgelassen: ${aus.join(', ')}.</p>`:''}
 ${more.length?`<h6>${R.free?'Weitere Stücke':'Passt auch'}</h6>${more.slice(0,MO.all?60:6).map(moLi).join('')}${more.length>6&&!MO.all?`<div class="mt"><button class="b sm" data-a="moAll">Mehr anzeigen (${more.length})</button></div>`:''}`:''}
 ${kurz&&!R.free&&R.f.length?`<h6>Zum Auffüllen, ohne Bezug zum Motto</h6>${R.f.filter(r=>!MO.pick.includes(r.x.id)).slice(0,6).map(moLi).join('')}`:''}`}
function moDraw(){const d=$('#dlg'),c=moC(),top=d.open?d.scrollTop:0,done=!!MO.pick,R=done?moRate():null,res=done?moRes(R):'',n=done?MO.pick.length:0,rest=MOTTO.filter(e=>!MO.th.has(e.n)).map(e=>e.n).sort(deC.compare);
 const oben=[...d.children].filter(e=>e.id==='busy'||e.id==='toast');d.className='modlg';d.innerHTML=`<h2>Programm vorschlagen</h2><label>Motto<input id="mo_q" value="${esc(MO.q)}" placeholder="z. B. Eine Nacht im Weltall" autocomplete="off"></label>
 <div class="row al"><label class="f1">Dauer in Minuten<input id="mo_min" type="number" min="1" max="300" inputmode="numeric" value="${esc(MO.min)}"></label><label class="f1">Schwierigkeit${moSel('mo_dif',[['','Alle'],['Leicht','Nur leicht'],['Mittel','Höchstens mittel']],MO.dif)}</label><label class="f1">Nicht gespielt seit${moSel('mo_ns',MONS,MO.ns)}</label></div>
 <details id="mo_opt"${MO.opt?' open':''}><summary>Weitere Wünsche${MO.gen.size||MO.kw?' (aktiv)':''}</summary><label class="mt">Weitere Stichwörter<input id="mo_kw" value="${esc(MO.kw)}" placeholder="z. B. Rakete, Holst" autocomplete="off"></label><span class="mu">Nur diese Genres (nichts gewählt = alle)</span><div class="row fch mt8">${genres().map(g=>`<button type="button" class="chip ${MO.gen.has(g)?'on':''}" aria-pressed="${MO.gen.has(g)}" data-a="moGen" data-v="${esc(g)}">${esc(nice(g))}</button>`).join('')}</div></details>
 ${done?`<div class="moth"><span class="mu">${MO.th.size?'Themen, nach denen gesucht wird:':MO.q.trim()||MO.kw.trim()?'Zu diesem Motto kennt die App kein Thema. Wähle passende dazu:':'Ohne Motto. Du kannst auch nur Themen wählen:'}</span><div class="row fch mt8">${[...MO.th].map(t=>`<button type="button" class="chip on" data-a="moTh" data-v="${esc(t)}" title="Thema entfernen">${esc(t)} <span aria-hidden="true">✕</span></button>`).join('')}<select id="mo_th" class="wa" aria-label="Thema hinzufügen"><option value="">Thema hinzufügen …</option>${rest.map(t=>`<option>${esc(t)}</option>`).join('')}</select></div></div>${res}`:''}
 <div class="row dlgb"><button class="b" data-a="dclose">${done?'Schliessen':'Abbrechen'}</button><button class="b${n?'':' p'}" data-a="moGo">${done?'Neu suchen':'Vorschlagen'}</button>${n?`<button class="b p" data-a="moTake">${n>1?`Alle ${n} Stücke`:'1 Stück'} ${kt(c,'ins Konzert','in die Mappe')}</button>`:''}</div>`;
 d.append(...oben);if(!d.open)d.showModal();d.scrollTop=top;
 // Der Vorschlag bleibt in MO, beim nächsten Öffnen ist er wieder da: Schliessen muss nicht nachfragen
 d.v0=null}
const moNeu=()=>{MO.pick=moPick(moRate());MO.all=false};
PLI.m={mv:'moMv',rm:'moRm',set(o){moKeep();MO.pick=o.map(i=>MO.pick[i]);moDraw()}};
// Kopien ins Konzert nacheinander, sonst bekämen zwei Stücke dieselbe Nummer
const moQ=f=>{const p=(moQ.p||Promise.resolve()).then(f);moQ.p=p.catch(()=>{});return p};
// Motto beim Konzert merken, sobald etwas daraus übernommen wird
function moMerk(c){const q=MO.q.trim(),o=S.M.concerts[c.name]||(S.M.concerts[c.name]={});if((o.mo||'')===q)return;if(q)o.mo=q;else delete o.mo;c.mo=q;lgK(saveM(),c,q?`Motto: «${q}»`:'Motto entfernt')}
// Enter sucht, statt den Vorschlag ins Konzert zu übernehmen
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&/^mo_(q|kw|min)$/.test(e.target.id||'')){e.preventDefault();e.stopPropagation();run('moGo')}},true);
document.addEventListener('input',e=>{if(MO&&/^mo_/.test(e.target.id||''))moKeep()});
document.addEventListener('change',e=>{if(e.target.id==='mo_th'&&e.target.value){const t=e.target.value;moKeep();MO.th.add(t);MO.thN.delete(t);moNeu();moDraw()}});
Object.assign(A,{
 moDlg(){const c=cur();if(!c)return;if(!MO||MO.c!==c.name){const ds=c.items.length?Math.ceil(moHat(c)/60):0;MO={c:c.name,q:(S.M.concerts[c.name]||{}).mo||'',kw:'',min:String(Math.max(60,ds)),dif:'',ns:'2',gen:new Set(),th:new Set(),thA:new Set(),thN:new Set(),pick:null,no:new Set(),jit:new Map(),cp:new Set(),all:false,opt:false}}moDraw();$('#mo_q').focus()},
 moGo(){moKeep();if(MO.min.trim()&&!moZiel())return toast('Bitte die Dauer in ganzen Minuten eingeben, z. B. 60',1);MO.thN=new Set([...MO.thN].filter(t=>MO.thA.has(t)));MO.no=new Set();MO.jit=new Map();moErk();moNeu();moDraw();if(matchMedia('(max-width:900px)').matches){document.activeElement.blur();$('.moth').scrollIntoView()}},
 moTh(t){moKeep();MO.th.delete(t);MO.thN.add(t);moNeu();moDraw()},
 moGen(g){moKeep();if(!MO.gen.delete(g))MO.gen.add(g);if(MO.pick)moNeu();moDraw()},
 moMix(){moKeep();MO.jit=new Map(S.data.map(x=>[x.id,Math.random()*3]));moNeu();moDraw()},
 moAll(){moKeep();MO.all=true;moDraw()},
 moAdd(id){moKeep();MO.no.delete(id);MO.pick.push(id);moDraw()},
 moRm(i){moKeep();MO.no.add(MO.pick.splice(+i,1)[0]);moDraw()},
 moMv(v){moKeep();if(pliSwap(MO.pick,v))moDraw()},
 // nächstbestes passendes Stück mit ähnlicher Dauer an dieselbe Stelle
 moSw(id){moKeep();const R=moRate(),i=MO.pick.indexOf(id),d=moDur(byId(id)),l=R.l.filter(r=>!MO.pick.includes(r.x.id)&&!MO.no.has(r.x.id));if(!l.length)return toast('Es gibt kein weiteres passendes Stück. Nimm Themen oder Stichwörter dazu.',1);
  const v=r=>r.s-Math.abs(moDur(r.x)-d)/90;MO.no.add(id);MO.pick[i]=l.reduce((a,r)=>v(r)>v(a)?r:a).x.id;moDraw()},
 // Nur ein Stück kopieren; der Dialog bleibt offen, damit man weiter auswählen kann
 moPut(id){moKeep();const M=MO,c=moC(),x=byId(id);if(!c||!x||M.cp.has(id))return;moMerk(c);M.cp.add(id);moDraw();
  return moQ(async()=>{const d=$('#dlg'),b=$('#busy'),p=b.parentElement,zu=()=>p.append(b),da=()=>d.open&&d.className==='modlg'&&MO===M;
   // Die Fortschrittsanzeige liegt so lange im Dialog, sonst wäre sie verdeckt
   if(da()){d.append(b);d.addEventListener('close',zu,{once:true})}
   try{await addToC(c.name,x);M.pick=(M.pick||[]).filter(i=>i!==id)}
   finally{M.cp.delete(id);d.removeEventListener('close',zu);zu();if(da()){moKeep();moDraw()}}})},
 async moTake(){moKeep();const c=moC(),xs=MO.pick.map(byId).filter(Boolean);if(!xs.length)return;moMerk(c);
  $('#dlg').close();
  // bricht das Kopieren ab, bleibt MO stehen: beim nächsten Öffnen fehlen nur noch die übrigen Stücke
  const M=MO;await moQ(()=>addToC(c.name,xs));if(MO===M)MO=null}
});
HELP.push({id:'konzert.motto',g:'Konzerte',v:['concerts'],t:'Wie schlägt die App ein Programm vor?',k:'motto thema programm vorschlagen vorschlag zusammenstellen ideen stücke finden passend planen konzertprogramm konzertmotto stichwörter',at:['dialog h2','Programm vorschlagen'],sel:'[data-a="moDlg"]',
 tip:'Motto und Dauer eingeben. Die App sucht im Archiv passende Stücke.',
 txt:`<p>Im Konzert auf <b>Programm vorschlagen</b> tippen, <b>Motto</b> und <b>Dauer</b> eingeben und <b>Vorschlagen</b> wählen. Die App sucht nur im eigenen Archiv.</p><p>Sie erkennt im Motto <b>Themen</b> (z. B. Weltraum, Italien, Film) und sucht sie in Titel, Komponist, Genre und Bemerkungen der Stücke. Unter jedem Stück steht, weshalb es passt. Themen kannst du antippen, um sie zu entfernen, oder weitere hinzufügen.</p><ul><li><b>⇄</b> ersetzt ein Stück, <b>Anderer Vorschlag</b> stellt alles neu zusammen.</li><li>Was in der gewählten Zeit gespielt wurde oder in einem anderen Konzert eingeplant ist, lässt die App weg.</li><li><b>Ins Konzert</b> bei einem Stück kopiert nur dieses Stück ins Programm. Der Vorschlag bleibt offen, und du kannst weitere auswählen.</li><li><b>Alle … Stücke ins Konzert</b> kopiert den ganzen Vorschlag.</li></ul><p><b>Ein Stück wird nicht gefunden?</b> Schreib beim Stück ein Stichwort in die <b>Bemerkungen</b>, z. B. «Weltraum». Dann passt es künftig zu diesem Thema.</p>`});
