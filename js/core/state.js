// Zustand der App (S) und Zugriff auf Stücke, Konzerte, Genres
const S={root:null,data:[],M:{pieces:{},concerts:{}},C:[],G:[],gh:{},lit:null,orph:[],oo:false,view:'home',genre:'',q:'',fav:false,mode:'grid',sel:null,cid:null,edit:false,pending:null,fc:'',fa:'',fd:'',miss:false,cx:new Set(),stale:false,gen:0,quiet:false,rf:false,sg:[],sl:[],ct:''};
const byId=id=>S.data.find(x=>x.id===id),byP=p=>S.data.find(x=>x.p===p),cur=()=>S.C.find(c=>c.name===S.cid),genres=()=>[...new Set([...S.G,...S.data.map(x=>x.g)])].sort(),bad=/[\\/:*?"<>|]/g;
const m=x=>({title:x.p,composer:'',arranger:'',difficulty:'',notes:'',instr:'',fav:false,...S.M.pieces[x.id]});
const base=n=>n.replace(/^\d{2} - /,''),inC=(c,p)=>c.items.some(i=>base(i)===p);
