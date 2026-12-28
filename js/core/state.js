// Zustand der App (S) und Zugriff auf Stücke, Konzerte, Genres
const S={root:null,data:[],M:{pieces:{},concerts:{}},C:[],G:[],gh:{},lit:null,orph:[],oo:false,view:'home',genre:'',q:'',fav:false,mode:'grid',sel:null,cid:null,edit:false,pending:null,fc:'',fa:'',fd:'',miss:false,nop:false,fopen:false,ns:'',sort:'',stale:false,gen:0,mut:0,quiet:false,rf:false};
const byId=id=>S.data.find(x=>x.id===id),byP=p=>S.data.find(x=>x.p===p),cur=()=>S.C.find(c=>c.name===S.cid),genres=()=>[...new Set([...S.G,...S.data.map(x=>x.g)])].sort(),bad=/[\\/:*?"<>|]/g;
const m=x=>({title:x.p,composer:'',arranger:'',difficulty:'',notes:'',instr:'',fav:false,...S.M.pieces[x.id]});
const base=n=>n.replace(/^\d{2} - /,'');
// Ordnername aus einem Titel: verbotene Zeichen ersetzen, keine Punkte/Leerzeichen am Ende
const fname=t=>String(t||'').replace(bad,'-').replace(/[. ]+$/,'').trim();
// Konzert-Einträge: c.src ordnet den Ordnernamen (ohne Nummer) der Stück-ID «Genre/Ordner» zu
const srcOf=(c,i)=>(c.src&&c.src[base(i)])||(byP(base(i))||{}).id||'',itemOf=(c,x)=>c.items.find(i=>srcOf(c,i)===x.id),inC=(c,x)=>!!itemOf(c,x);
// Mappe (z. B. Marschbuch): wie ein Konzert, aber ohne Datum; concerts[name].mb = 1. kt wählt den passenden Text für Konzert oder Mappe
const isMb=c=>!!(c&&(S.M.concerts[c.name]||{}).mb),kt=(c,k,p)=>isMb(c)?p:k;
// Auswahlliste mit Konzerten, darunter getrennt die Mappen
const cOpts=(l,sel)=>{const o=c=>`<option value="${esc(c.name)}"${c.name===sel?' selected':''}>${esc(c.name)}${c.date?' · '+fmt(c.date):''}</option>`,k=l.filter(c=>!isMb(c)),p=l.filter(isMb);return p.length?(k.length?`<optgroup label="Konzerte">${k.map(o).join('')}</optgroup>`:'')+`<optgroup label="Mappen">${p.map(o).join('')}</optgroup>`:k.map(o).join('')};
