/* Atlas OpenStreetMap local (ODbL), couche de présentation : arbres, éclairage,
   mobilier, murs, rails, pontons, occupation du sol et noms de quartier.
   Positions et contours : source. Formes et dimensions non renseignées :
   représentations génériques. Aucune collision ni altitude n'est ajoutée. */
const MistralOsm=(()=>{
 const CELL=128,finite=Number.isFinite;
 // sol : couleur, végétation, dallage, brillance, priorité de peinture
 const Z=(color,veg=0,pave=0,gloss=0,order=1)=>({color,veg,pave,gloss,order});
 const ZONES={residential:Z([.45,.43,.39],0,0,0,0),commercial:Z([.47,.45,.42],0,.4,0,1),retail:Z([.47,.45,.42],0,.4,0,1),industrial:Z([.39,.37,.34],0,0,0,1),military:Z([.43,.41,.33],.2,0,0,1),railway:Z([.35,.32,.29],0,0,0,2),
  farmland:Z([.49,.41,.26],.4,0,0,2),vineyard:Z([.40,.37,.21],.6,0,0,2),orchard:Z([.38,.37,.20],.7,0,0,2),allotments:Z([.36,.36,.20],.7,0,0,2),meadow:Z([.42,.42,.22],1,0,0,2),grassland:Z([.44,.42,.23],1,0,0,2),heath:Z([.41,.38,.24],.7,0,0,2),scrub:Z([.35,.35,.21],.8,0,0,2),wood:Z([.24,.26,.14],.9,0,0,2),forest:Z([.24,.26,.14],.9,0,0,2),
  bare_rock:Z([.64,.61,.54],0,0,0,3),scree:Z([.61,.57,.50],0,0,0,3),beach:Z([.74,.66,.49],0,0,0,3),sand:Z([.75,.67,.50],0,0,0,3),shingle:Z([.58,.55,.49],0,0,0,3),quarry:Z([.60,.54,.44],0,0,0,3),brownfield:Z([.46,.40,.31],.2,0,0,3),construction:Z([.52,.44,.33],0,0,0,3),
  school:Z([.44,.42,.39],0,0,0,3),cemetery:Z([.50,.47,.40],.15,0,0,3),grave_yard:Z([.50,.47,.40],.15,0,0,3),recreation_ground:Z([.38,.40,.21],.9,0,0,3),golf_course:Z([.32,.39,.19],1,0,0,3),park:Z([.38,.38,.24],.9,0,0,4),garden:Z([.36,.37,.23],1,0,0,5),grass:Z([.40,.40,.25],1,0,0,6),flowerbed:Z([.36,.29,.20],1,0,0,7),
  parking:Z([.27,.27,.27],0,0,0,5),square:Z([.57,.53,.46],0,1,0,5),pedestrian:Z([.55,.51,.45],0,1,0,6),platform:Z([.50,.48,.45],0,.6,0,7),track:Z([.47,.24,.18],0,0,0,7),playground:Z([.52,.38,.27],0,0,0,8),pitch:Z([.37,.41,.21],.8,0,0,8),pool:Z([.13,.33,.32],0,0,1,9)};
 const PITCH={tennis:Z([.45,.25,.18],0,0,0,8),basketball:Z([.33,.36,.38],0,0,0,8),boules:Z([.62,.53,.39],0,0,0,8),petanque:Z([.62,.53,.39],0,0,0,8),skateboard:Z([.48,.47,.45],0,0,0,8),multi:Z([.36,.38,.37],0,0,0,8)};
 function zone(kind,props={}){if(kind==='pitch'){const s=String(props.sport||'').split(';')[0];if(PITCH[s])return PITCH[s];if(/asphalt|concrete|acrylic|tartan/.test(props.surface||''))return PITCH.multi;}return ZONES[kind]||null;}
 function box(b){return Array.isArray(b)&&b.length===4&&b.every(finite)&&b[0]<b[2]&&b[1]<b[3];}
 function descriptor(d,stem='tile-\\d+-\\d+'){if(!d||!new RegExp('^data/osm/'+stem+'-[0-9a-f]{16}\\.json$').test(d.path)||!/^[0-9a-f]{64}$/.test(d.sha256)||!d.path.endsWith(d.sha256.slice(0,16)+'.json')||!Number.isInteger(d.bytes)||d.bytes<2||d.bytes>4*1024*1024)throw Error('Descripteur OSM incompatible');return d;}
 function index(raw){
  if(raw?.schemaVersion!==1||raw.kind!=='osm-zones'||raw.crs!=='EPSG:4326'||raw.zoom!==14||!box(raw.bbox)||!/OpenStreetMap/.test(raw.source?.attribution||'')||!/ODbL/.test(raw.source?.license||'')||!Array.isArray(raw.extracts)||!raw.extracts.length||!raw.extracts.every(e=>/^[0-9a-f]{64}$/.test(e.sha256)&&e.url&&e.snapshot)||!Array.isArray(raw.tiles)||!raw.tiles.length||raw.tiles.length>2048)throw Error('Atlas OSM incompatible');
  const seen=new Set();for(const d of raw.tiles){descriptor(d);const k=d.x+':'+d.y;if(!Number.isInteger(d.x)||!Number.isInteger(d.y)||seen.has(k)||!d.path.includes(`tile-${d.x}-${d.y}-`))throw Error('Tuile OSM dupliquée ou invalide');seen.add(k);}
  descriptor(raw.places,'places');return raw;}
 function path(a){if(!Array.isArray(a)||a.length<2||a.length%2||!a.every(Number.isInteger))throw Error('Géométrie OSM invalide');const out=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];if(Math.abs(x)>18e8||Math.abs(y)>9e8)throw Error('Coordonnée OSM invalide');out.push([x/1e7,y/1e7]);}return out;}
 function tile(raw,d){if(raw?.schemaVersion!==1||raw.role!=='osm-tile'||raw.tile?.z!==14||raw.tile.x!==d.x||raw.tile.y!==d.y||!['points','lines','areas'].every(k=>Array.isArray(raw[k])&&raw[k].length<60000))throw Error('Tuile OSM incompatible');return raw;}
 const cellKey=(x,z)=>Math.floor(x/CELL)+':'+Math.floor(z/CELL);
 function hash(id){let h=2166136261;for(const c of String(id)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>13;h=Math.imul(h,1540483477);return(h^h>>>15)>>>0;}
 function metres(v){const m=/^\s*(\d+(?:[.,]\d+)?)\s*m?\s*$/.exec(v??'');return m?+m[1].replace(',','.'):null;}
 /* Découpe une ligne en tronçons courts ; chaque tronçon appartient à une seule cellule. */
 function pieces(points,step=12){const out=[];let along=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.02)continue;const n=Math.ceil(l/step);for(let k=0;k<n;k++){const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];out.push({a:p(k/n),b:p((k+1)/n),at:along+l*k/n});}along+=l;}return out;}
 /* Arbre : silhouette par genre ; hauteur source sinon supposée. */
 function tree(props,h){const s=[props.genus,props.species,props.taxon,props['species:fr'],props.name].join(' ').toLowerCase(),r=(h%1000)/1000,own=(v=>v>1&&v<45?v:null)(metres(props.height));
  const T=(form,height,width)=>({form,height:own||height*(.82+r*.36),width:(metres(props.diameter_crown)||width*(.85+(h>>>10)%100/330))*(own?Math.max(.5,Math.min(1.5,own/height)):1),assumed:!own});
  if(/phoenix|washington|palm|trachycarpus|chamaerops/.test(s))return T('palm',9,4.6);if(/cupress|cypr/.test(s))return T('column',10,1.9);if(/pinus|pin /.test(s))return T('pine',11,7.5);if(/olea|olivier/.test(s))return T('olive',4.6,4.2);if(/platan/.test(s))return T('broad',14,9.5);if(/celtis|micocoul|tilia|tilleul|fraxinus|quercus|populus/.test(s))return T('broad',10.5,7.2);
  return props.leaf_type==='needleleaved'?T('pine',10,6.5):T('broad',7.6,5.4);}

 /* Assemblage de pièces convexes : sommets absolus, une liste par matière. */
 class Kit{
  constructor(){this.parts=new Map();}
  part(name){let p=this.parts.get(name);if(!p)this.parts.set(name,p={vertices:[],faces:[]});return p;}
  hull(name,points,faces){const p=this.part(name),n=p.vertices.length,c=[0,1,2].map(k=>points.reduce((s,q)=>s+q[k],0)/points.length);p.vertices.push(...points);
   for(const f of faces)for(let i=2;i<f.length;i++){const a=points[f[0]],b=points[f[i-1]],d=points[f[i]],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],out=m[0]*(a[0]-c[0])+m[1]*(a[1]-c[1])+m[2]*(a[2]-c[2]);p.faces.push(out>=0?[n+f[0],n+f[i-1],n+f[i]]:[n+f[0],n+f[i],n+f[i-1]]);}}
  /* frame : {x,y,z,c,s} ; u à droite, v devant (azimut géographique). */
  static frame(x,y,z,azimuth=0){const a=azimuth*Math.PI/180;return{x,y,z,c:Math.cos(a),s:Math.sin(a)};}
  at(f,u,h,v){return[f.x+u*f.c+v*f.s,f.y+h,f.z+u*f.s-v*f.c];}
  box(name,f,u,h,v,w,t,d){const p=[];for(const y of[0,1])for(const[i,j]of[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]])p.push(this.at(f,u+i*w,h+y*t,v+j*d));this.hull(name,p,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]);}
  tube(name,a,b,r0,r1=r0,sides=6){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,n=d.map(v=>v/l),h=Math.abs(n[1])>.9?[1,0,0]:[0,1,0];let e=[n[1]*h[2]-n[2]*h[1],n[2]*h[0]-n[0]*h[2],n[0]*h[1]-n[1]*h[0]];const q=Math.hypot(...e);e=e.map(v=>v/q);const g=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]],p=[],F=[];
   for(const[o,r]of[[a,r0],[b,r1]])for(let i=0;i<sides;i++){const t=i/sides*Math.PI*2,c=Math.cos(t)*r,s=Math.sin(t)*r;p.push([0,1,2].map(k=>o[k]+e[k]*c+g[k]*s));}
   for(let i=0;i<sides;i++){const j=(i+1)%sides;F.push([i,j,sides+j,sides+i]);}F.push([...Array(sides).keys()].map(i=>sides+i));this.hull(name,p,F);}
  /* Feuillage : sphère irrégulière et déterministe. */
  blob(name,x,y,z,rx,ry,seed,rows=5,cols=8){const p=[[x,y-ry,z]],F=[];for(let j=1;j<rows;j++)for(let i=0;i<cols;i++){const t=j/rows*Math.PI,a=(i+(j&1)*.5)/cols*Math.PI*2,k=.82+(hash(seed+':'+j+':'+i)%100)/280;p.push([x+Math.sin(t)*Math.cos(a)*rx*k,y-Math.cos(t)*ry*k,z+Math.sin(t)*Math.sin(a)*rx*k]);}
   p.push([x,y+ry,z]);const top=p.length-1,id=(j,i)=>1+(j-1)*cols+i%cols;for(let i=0;i<cols;i++){F.push([0,id(1,i),id(1,i+1)],[top,id(rows-1,i),id(rows-1,i+1)]);for(let j=1;j<rows-1;j++){const o=j&1;F.push([id(j,i),id(j,i+1),id(j+1,o?i+1:i)],[id(j+1,i),id(j+1,i+1),id(j,o?i:i+1)]);}}this.hull(name,p,F);}
 }
 function plant(k,id,x,y,z,props,near){const h=hash(id),t=tree(props,h),H=t.height,W=t.width,leaf='leaf:'+t.form+(h>>>4)%3,rows=near?5:4,cols=near?8:5,lean=((h>>>7)%100/100-.5)*.05*H,top=[x+lean,y+H*.62,z+lean*.6];
  if(t.form==='palm'){k.tube('bark',[x,y-.5,z],[x+lean,y+H,z],.24,.17,near?7:4);const n=near?13:7;for(let i=0;i<n;i++){const a=i/n*6.2832+h%7,up=i%3===0?.9:.25,m=[x+lean+Math.cos(a)*W*.32,y+H+up,z+Math.sin(a)*W*.32],e=[x+lean+Math.cos(a)*W*.56,y+H-1.1+up,z+Math.sin(a)*W*.56],s=[-Math.sin(a)*.3,Math.cos(a)*.3];k.hull('frond',[[x+lean,y+H,z],[m[0]+s[0],m[1],m[2]+s[1]],[m[0]-s[0],m[1]+.03,m[2]-s[1]],e],[[0,1,2],[1,3,2]]);}return t;}
  if(t.form==='column'){k.tube('bark',[x,y-.5,z],[x,y+1.2,z],.16,.14,5);k.blob(leaf,x,y+H*.54,z,W*.5,H*.47,id,near?7:4,near?7:5);return t;}
  k.tube('bark',[x,y-.6,z],top,.05+H*.014,.03+H*.008,near?7:4);
  if(t.form==='pine'){if(near)for(let i=0;i<3;i++){const a=i*2.1+h%6;k.tube('bark',[x+lean*.8,y+H*.5,z],[x+lean+Math.cos(a)*W*.26,y+H*.8,z+Math.sin(a)*W*.26],.09,.04,4);}const n=near?5:2;for(let i=0;i<n;i++){const a=i*2.4+h%6,q=i?W*.27:0;k.blob(leaf,x+lean+Math.cos(a)*q,y+H*(i?.80:.90),z+Math.sin(a)*q,W*(near?.31:.42),H*.12,id+i,rows,cols);}return t;}
  const n=near?6:2,crown=H*(t.form==='olive'?.62:.66);if(near)for(let i=0;i<3;i++){const a=i*2.1+h%6;k.tube('bark',[x+lean*.6,y+H*.34,z],[x+lean+Math.cos(a)*W*.24,y+crown,z+Math.sin(a)*W*.24],.05+H*.008,.04,4);}
  for(let i=0;i<n;i++){const a=i*2.4+h%6,q=i?W*.25:0,r=W*(near?.29:.42)*(.9+(h>>>i+3)%10/45);k.blob(leaf,x+lean+Math.cos(a)*q,y+(i?crown+((i%3)-1)*H*.09:H*.84-r*.3),z+Math.sin(a)*q,r,r*.82,id+i,rows,cols);}return t;}
 const azimuth=p=>{const d=Number(p.direction);return finite(d)&&p.direction!==''&&p.direction!=null?d:finite(p._face)?p._face:null;};
 const HEIGHTS={wall:1.8,retaining_wall:1.5,city_wall:6,fence:1.6,hedge:1.5,guard_rail:.8};
 /* Mobilier d'un point. Renvoie la tête lumineuse éventuelle. */
 function prop(k,kind,id,x,y,z,p,near){const h=hash(id),a=azimuth(p)??h%360,f=Kit.frame(x,y,z,a),up=(u,t,v)=>k.at(f,u,t,v);
  switch(kind){
   case'tree':plant(k,id,x,y,z,p,near);return null;
   case'lamp':{const wall=/wall/.test(p.lamp_mount||'')||p.support==='wall',H=metres(p.height)||(wall?5:7.2),arm=wall?.7:1.5;if(!wall)k.tube('metal',[x,y-.3,z],[x,y+H,z],.09,.055,near?6:4);k.tube('metal',up(0,H-.05,0),up(0,H+.12,arm),.045,.035,4);k.box('metal',f,0,H+.06,arm+.18,.26,.11,.6);return up(0,H+.03,arm+.18);}
   case'signals':k.tube('metal',[x,y-.3,z],[x,y+3.1,z],.06,.05,5);k.box('dark',f,0,2.25,.16,.26,.8,.2);if(near){k.box('red',f,0,2.80,.27,.15,.15,.03);k.box('amber',f,0,2.57,.27,.15,.15,.03);k.box('green',f,0,2.34,.27,.15,.15,.03);}return null;
   case'bus':if(p.shelter==='yes'){for(const u of[-1.7,1.7])for(const v of[-.6,.55])k.box('metal',f,u,-.1,v,.07,2.5,.07);k.box('dark',f,0,2.38,0,3.8,.1,1.5);k.box('glass',f,0,.35,-.6,3.3,1.8,.04);k.box('wood',f,0,.45,-.35,2,.06,.35);}else{k.tube('metal',[x,y-.2,z],[x,y+2.7,z],.04,.04,4);k.box('blue',f,0,2.15,.02,.5,.55,.05);}return null;
   case'bench':k.box('wood',f,0,.42,0,1.7,.07,.44);if(near){k.box('wood',f,0,.62,-.22,1.7,.32,.05);for(const u of[-.7,.7])k.box('metal',f,u,-.1,0,.07,.54,.42);}return null;
   case'basket':k.tube('green',[x,y+.12,z],[x,y+.9,z],.22,.25,7);return null;
   case'recycling':k.box('green',f,0,-.05,0,1.7,1.5,1.35);if(near)k.box('dark',f,0,1.05,.69,.5,.24,.03);return null;
   case'postbox':k.box('yellow',f,0,.35,0,.5,.95,.42);k.box('metal',f,0,-.1,0,.12,.5,.12);return null;
   case'hydrant':k.tube('red',[x,y-.1,z],[x,y+.72,z],.15,.12,7);if(near)k.tube('red',up(-.22,.5,0),up(.22,.5,0),.07,.07,5);return null;
   case'bollard':k.tube('metal',[x,y-.1,z],[x,y+.85,z],.075,.065,6);return null;
   case'water_tap':k.box('green',f,0,-.1,0,.34,1.15,.34);return null;
   case'fountain':k.tube('stone',[x,y-.2,z],[x,y+.5,z],1.7,1.6,12);k.tube('stone',[x,y+.4,z],[x,y+1.7,z],.32,.2,8);return null;
   case'picnic':k.box('wood',f,0,.72,0,1.8,.07,.8);for(const v of[-.7,.7])k.box('wood',f,0,.42,v,1.8,.06,.28);k.box('wood',f,0,-.1,0,1.3,.85,.1);return null;
   case'cross':k.box('stone',f,0,-.2,0,.8,1.1,.8);k.box('stone',f,0,.8,0,.18,2.4,.18);k.box('stone',f,0,2.4,0,1.1,.18,.18);return null;
   case'pole':k.tube('wood',[x,y-.5,z],[x,y+(metres(p.height)||9),z],.14,.09,5);return null;
   case'mast':{const H=Math.min(metres(p.height)||18,120);k.tube('metal',[x,y-.5,z],[x,y+H,z],.28,.12,6);return null;}
   case'tower':{const H=Math.min(metres(p.height)||32,90),b=H*.09;for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]])k.tube('metal',up(i*b,-.5,j*b),up(i*.5,H*.82,j*.5),.13,.09,4);k.tube('metal',up(0,H*.8,0),up(0,H,0),.35,.08,4);for(const[t,w]of[[.68,.17],[.8,.13],[.9,.09]])k.tube('metal',up(-H*w,H*t,0),up(H*w,H*t,0),.12,.12,4);if(near)for(let q=.12;q<.75;q+=.16){const r=b+(.5-b)*q/.82;for(const[i,j,m,n]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])k.tube('metal',up(i*r,H*q,j*r),up(m*r*.9,H*(q+.14),n*r*.9),.05,.05,3);}return null;}
   case'crane':{const H=metres(p.height)||38;for(const u of[-5,5])for(const v of[-4,4])k.tube('rust',up(u,-.5,v),up(u*.6,H*.5,v*.6),.5,.35,4);k.box('rust',f,0,H*.5,0,7,2.2,6);k.tube('rust',up(0,H*.5,0),up(0,H,0),.8,.4,4);k.tube('rust',up(0,H*.62,-7),up(0,H*.95,26),.5,.25,4);k.tube('dark',up(0,H,0),up(0,H*.95,26),.07,.07,3);return null;}
   case'lighthouse':{const H=metres(p.height)||16;k.tube('stone',[x,y-1,z],[x,y+H*.86,z],H*.095,H*.07,12);k.tube('metal',[x,y+H*.86,z],[x,y+H*.88,z],H*.1,H*.1,12);k.tube('glass',[x,y+H*.88,z],[x,y+H*.96,z],H*.05,H*.05,8);k.tube('red',[x,y+H*.96,z],[x,y+H*1.03,z],H*.06,.05,8);return[x,y+H*.92,z];}
  }return null;}
 /* Tronçon de mur, haie, rail ou ponton, posé sur le relief à ses deux bouts. */
 function run(k,kind,id,s,y0,y1,p,near){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;
  const slab=(name,off,w,lo,hi)=>{const q=[];for(const h of[lo,hi])for(const[e,y]of[[s.a,y0],[s.b,y1]])for(const i of[-.5,.5])q.push([e[0]+nx*(off+i*w),y+h,e[1]+nz*(off+i*w)]);k.hull(name,q,[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]]);};
  if(kind==='rail'||kind==='tram'){const half=(Number(p.gauge)||1435)/2000+.035;for(const o of[-half,half])slab('steel',o,.075,.10,kind==='tram'?.125:.23);return;}
  if(kind==='pier'){const w=Math.max(1.2,Math.min(metres(p.width)||2.4,12));slab('deck',0,w,.62,.8);if(near)for(const o of[-w*.42,w*.42])k.tube('wood',[s.a[0]+nx*o,y0-1.5,s.a[1]+nz*o],[s.a[0]+nx*o,y0+1,s.a[1]+nz*o],.13,.12,5);return;}
  const H=Math.min(metres(p.height)||HEIGHTS[kind]||1.6,15);
  if(kind==='hedge'){slab('leaf:hedge',0,.85,-.2,H);return;}
  if(kind==='fence'){const n=Math.max(1,Math.round(l/2.5));if(near)for(let i=0;i<n;i++){const t=i/n,x=s.a[0]+dx*t,z=s.a[1]+dz*t,y=y0+(y1-y0)*t;k.tube('metal',[x,y-.2,z],[x,y+H,z],.035,.035,4);}for(const h of[.35,H*.55,H-.08])slab('metal',0,.03,h,h+.045);return;}
  if(kind==='guard_rail'){slab('metal',0,.06,H-.32,H);return;}
  slab(kind==='city_wall'?'stone':'wall',0,metres(p.width)||(kind==='city_wall'?1.2:.28),-.6,H);}
 /* Quartier : polygone le plus petit contenant le point, sinon lieu ponctuel proche. */
 function quarter(places,x,z,inside,radius=650){let best=null,size=Infinity;for(const p of places)if(p.rings&&x>=p.box[0]&&x<=p.box[1]&&z>=p.box[2]&&z<=p.box[3]){const a=(p.box[1]-p.box[0])*(p.box[3]-p.box[2]);if(a<size&&p.rings.some(r=>inside(r,x,z))){best=p;size=a;}}if(best)return best;let near=radius;for(const p of places)if(p.point){const d=Math.hypot(p.point[0]-x,p.point[1]-z)*(p.place==='town'||p.place==='village'?.8:1);if(d<near){near=d;best=p;}}return best;}
 return{CELL,ZONES,zone,descriptor,index,path,tile,cellKey,hash,metres,pieces,tree,Kit,plant,prop,run,quarter};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralOsm;

let v060OsmAfterInit=()=>{};
const V060_OSM={index:null,promise:null,epoch:0,tiles:new Map(),cells:new Map(),places:null,errors:[],owner:null,draws:null,queue:[],stats:{requests:0,built:0,dropped:0,aborted:0},revision:0,quarter:'',off:false};
if(typeof window!=='undefined'&&typeof v050LocalSourceJSON==='function'){
 const S=V060_OSM,LOAD=820,CELL=MistralOsm.CELL;
 const MATERIAL={metal:[.36,.37,.35],dark:[.13,.14,.14],steel:[.45,.42,.38],glass:[.35,.45,.45],wood:[.36,.26,.17],deck:[.42,.34,.24],stone:[.60,.56,.47],wall:[.55,.51,.43],rust:[.42,.24,.15],red:[.47,.14,.10],amber:[.55,.36,.10],green:[.19,.31,.22],blue:[.16,.27,.40],yellow:[.62,.47,.13],bark:[.42,.37,.30],frond:[.31,.36,.17],'leaf:hedge':[.22,.29,.14]};
 const LEAVES={broad:[[.33,.38,.21],[.37,.40,.23],[.44,.41,.23]],pine:[[.24,.31,.19],[.27,.33,.20],[.30,.33,.19]],olive:[[.38,.42,.29],[.36,.40,.27],[.40,.42,.30]],column:[[.15,.22,.12],[.17,.24,.13],[.16,.23,.12]]};
 // S.before : souvenir de 2077 (42_two_eras.js), feuillages arrosés et métal entretenu.
 const color=name=>{const m=/^leaf:([a-z]+)(\d)$/.exec(name),c=m?LEAVES[m[1]][+m[2]]:MATERIAL[name];return!S.before?c:m||name==='frond'||name==='leaf:hedge'?[c[0]*.74,c[1]*1.04,c[2]*.70]:name==='rust'?[.62,.40,.16]:c;};
 const enabled=()=>!S.off&&!V046.lab&&['http:','https:'].includes(location.protocol);
 const fail=e=>{if(e?.name==='AbortError')return;S.errors.push(String(e?.message||e));S.errors=S.errors.slice(-10);};
 const project=(lon,lat)=>{const p=v018Lambert93(lat,lon);return[p[0]-V046_ORIGIN[0],V046_ORIGIN[1]-p[1]];};
 /* L'absence de l'atlas ne bloque jamais le territoire : la couche reste vide. */
 function ready(){return S.promise||=(async()=>{const epoch=S.epoch,raw=await v050LocalSourceJSON('data/osm/index.json',null,true);if(!raw||epoch!==S.epoch)return null;S.index=MistralOsm.index(raw);
   const list=await v050LocalSourceJSON(raw.places.path,raw.places);if(epoch!==S.epoch)return null;S.places=list.map(p=>{if(p.at){const q=MistralOsm.path(p.at)[0];return{name:p.name,place:p.place,point:project(...q)};}const rings=p.rings.map(g=>g.map(r=>MistralOsm.path(r).map(q=>project(...q)))),b=v017PolyBounds(rings.map(r=>r[0]));return{name:p.name,place:p.place,rings,box:[b.minX,b.maxX,b.minZ,b.maxZ]};});return S.index;})().catch(e=>{fail(e);return null;});}
 async function load(d,slot){const epoch=S.epoch,signal=slot.abort.signal,work=new MistralWork.Budget({signal,budgetMs:4});
  try{S.stats.requests++;const raw=MistralOsm.tile(await v050LocalSourceJSON(d.path,d),d);MistralWork.check(signal);if(epoch!==S.epoch)return;
   const cells=new Map(),put=(x,z,item)=>{const k=MistralOsm.cellKey(x,z);let c=cells.get(k);if(!c)cells.set(k,c=[]);c.push(item);},areas=[],marks=[];
   for(const[kind,id,lon,lat,props]of raw.points){const[x,z]=project(lon/1e7,lat/1e7);if(kind==='crossing'){if(Number.isFinite(props._axis)&&props['crossing:markings']!=='no')marks.push(...zebra(x,z,props));}else if(kind!=='gate')put(x,z,{kind,id:kind+':'+id,x,z,props});await work.checkpoint(2);}
   for(const[kind,id,path,props]of raw.lines){if(props.tunnel&&props.tunnel!=='no'||Number(props.layer)<0)continue;const line=MistralOsm.path(path).map(q=>project(...q));if(kind==='tree_row'){for(const s of MistralOsm.pieces(line,8))put(...s.a,{kind:'tree',id:'row:'+id+':'+s.at.toFixed(1),x:s.a[0],z:s.a[1],props,derived:true});}
    else for(const s of MistralOsm.pieces(line))put((s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2,{kind,id:kind+':'+id+':'+s.at.toFixed(1),run:s,props});await work.checkpoint(4);}
   for(const[kind,id,rings,props]of raw.areas){const zone=MistralOsm.zone(kind,props);if(!zone&&kind!=='pier'||Number(props.layer)<0)continue;const g=rings.map(r=>MistralOsm.path(r).map(q=>project(...q))),b=v017PolyBounds([g[0]]);if(kind==='pier')put(b.cx,b.cz,{kind:'quay',id:'quay:'+id+':'+b.cx.toFixed(0)+':'+b.cz.toFixed(0),rings:g,x:b.cx,z:b.cz,props});else areas.push({id,kind,zone,rings:g,box:b,size:(b.maxX-b.minX)*(b.maxZ-b.minZ)});await work.checkpoint(4);}
   areas.sort((a,b)=>a.zone.order-b.zone.order||b.size-a.size);slot.data={cells,areas,marks};S.revision++;
  }catch(e){if(signal.aborted)S.stats.aborted++;else fail(e);if(S.tiles.get(slot.key)===slot&&!slot.data){if(signal.aborted)S.tiles.delete(slot.key);else slot.failed=true;}}}
 /* Bandes blanches : axe et largeur de la voie OSM porteuse. */
 function zebra(x,z,p){const f=MistralOsm.Kit.frame(x,0,z,p._axis),k=MistralOsm.Kit.prototype,w=Math.min(p._width||5.5,16),n=Math.max(3,Math.round(w/1.05)),out=[];for(let i=0;i<n;i++){const u=(i-(n-1)/2)*w/n;out.push([[-.25,-1.5],[.25,-1.5],[.25,1.5],[-.25,1.5]].map(([a,b])=>{const q=k.at(f,u+a,0,b);return[q[0],q[2]];}));}return out;}
 function build(key,items,near){const w=world,kit=new MistralOsm.Kit(),lamps=[],ground=(x,z)=>v017TerrainHeight(w,x,z),wet=(x,z)=>MistralCityWaterPhysics.waterAt({x,z,records:w.v046Records,inside:MistralIntegrity.inside,inExtent:()=>true});
  for(const it of items){
   if(it.kind==='quay'){if(!wet(it.x,it.z))continue;const p=kit.part('deck');for(const t of v018Triangulate(it.rings)){const n=p.vertices.length;p.vertices.push(...t.map(q=>[q[0],.8,q[1]]));const a=(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0]);p.faces.push(a<0?[n,n+1,n+2]:[n,n+2,n+1]);}for(const r of it.rings)for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],n=p.vertices.length;p.vertices.push([a[0],.35,a[1]],[b[0],.35,b[1]],[b[0],.8,b[1]],[a[0],.8,a[1]]);p.faces.push([n,n+1,n+2],[n,n+2,n+3]);}continue;}
   if(it.run){if(!near&&['fence','guard_rail','tram','rail'].includes(it.kind))continue;const s=it.run,over=it.kind==='pier';if(over&&!wet((s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2))continue;MistralOsm.run(kit,it.kind,it.id,s,over?0:ground(...s.a),over?0:ground(...s.b),it.props,near);continue;}
   if(!near&&!['tree','lamp','tower','crane','mast','lighthouse','pole'].includes(it.kind))continue;
   const head=MistralOsm.prop(kit,it.kind,it.id,it.x,ground(it.x,it.z),it.z,it.props,near);
   // Fiction assumée : un lampadaire sur trois reçoit encore du courant.
   if(head&&near&&(it.kind==='lighthouse'||S.before||MistralOsm.hash(it.id)%3===0))lamps.push(head);}
  const[cx,cz]=key.split(':').map(Number),b={minX:cx*CELL,maxX:(cx+1)*CELL,minZ:cz*CELL,maxZ:(cz+1)*CELL},tag=(S.before?':2077':'')+(near?':near':':far'),cell=layer=>({key:'osm:'+key+tag+layer,...b}),leaf=cell(':leaf'),solid=cell(':solid'),pos=[(cx+.5)*CELL,ground((cx+.5)*CELL,(cz+.5)*CELL),(cz+.5)*CELL];
  const draws=[...kit.parts].sort((a,b)=>/^leaf|frond/.test(a[0])-/^leaf|frond/.test(b[0])).map(([name,p])=>({mesh:'geoSurface',pos,scale:[1,1,1],color:color(name),vertices:p.vertices,faces:p.faces,revision:0,alpha:1,v060Osm:true,v046Tile:'osm:'+key,v059Cell:/^leaf|frond/.test(name)?leaf:solid,geoLayer:/^leaf|frond/.test(name)?'leaf':'osm-prop',v046GeometryId:'osm:'+key+tag+':'+name}));
  for(const p of lamps)draws.push({mesh:'cube',pos:p,scale:[.22,.05,.5],color:[1,.74,.42],rotY:0,emissive:.6,alpha:1,v060Osm:true});
  S.stats.built++;return draws;}
 function publish(){if(!world)return;const own=[...S.cells.values()].flatMap(c=>c.draws);world.staticDraws=world.staticDraws.filter(d=>!d.v060Osm).concat(own);S.draws=world.staticDraws;S.owner=world;}
 function clear(){for(const t of S.tiles.values())t.abort.abort();S.tiles.clear();S.cells.clear();S.revision++;if(world?.staticDraws.some(d=>d.v060Osm))publish();}
 function tick(){
  const low=settings.quality==='low',NEAR=low?80:190,FAR=low?260:610;
  if(!enabled()||!world?.v046||!world.v046Records?.size||V046.busy)return;if(!S.index){ready();return;}
  if(S.owner&&S.owner!==world)S.cells.clear();
  const p=state.player.pos,[lat,lon]=v015GeoUnproject(world.id,p[0],p[2]);
  if(!S.at||Math.hypot(p[0]-S.at[0],p[2]-S.at[1])>24||S.owner!==world||S.seen!==S.revision||S.low!==low){S.low=low;S.at=[p[0],p[2]];S.seen=S.revision;
   const d=LOAD/111000,a=v017LonLatToTile(lat+d,lon-d*1.4,14),b=v017LonLatToTile(lat-d,lon+d*1.4,14),want=new Set();
   for(let x=Math.floor(a.x);x<=Math.floor(b.x);x++)for(let y=Math.floor(a.y);y<=Math.floor(b.y);y++)want.add(x+':'+y);
   for(const[k,t]of S.tiles)if(!want.has(k)){t.abort.abort();S.tiles.delete(k);S.revision++;}
   for(const k of want)if(!S.tiles.has(k)){const q=S.index.tiles.find(t=>t.x+':'+t.y===k);if(q){const slot={key:k,abort:new AbortController(),data:null};S.tiles.set(k,slot);load(q,slot);}}
   const live=new Map();for(const t of S.tiles.values())for(const[k,items]of t.data?.cells||[]){let c=live.get(k);if(!c)live.set(k,c=[]);c.push(items);}
   S.queue=[];let drop=false;const gap=k=>{const[x,z]=k.split(':').map(Number);return Math.hypot(p[0]-Math.max(x*CELL,Math.min((x+1)*CELL,p[0])),p[2]-Math.max(z*CELL,Math.min((z+1)*CELL,p[2])));};
   for(const k of[...S.cells.keys()])if(!live.has(k)||gap(k)>FAR+60){S.cells.delete(k);S.stats.dropped++;drop=true;}
   for(const[k,lists]of live){const g=gap(k),old=S.cells.get(k);if(g>FAR)continue;const near=old?.near?g<NEAR+40:g<NEAR,parts=lists.reduce((n,l)=>n+l.length,0);if(!old||old.near!==near||old.parts!==parts)S.queue.push({k,lists,near,parts,g});}
   S.queue.sort((a,b)=>a.g-b.g);if(drop)S.dirty=true;}
  const start=performance.now();while(S.queue.length&&performance.now()-start<5){const q=S.queue.shift(),t=performance.now();S.cells.set(q.k,{near:q.near,parts:q.parts,draws:build(q.k,dedupe(q.lists),q.near)});S.stats.maxBuildMs=Math.max(S.stats.maxBuildMs||0,Math.round(performance.now()-t));S.dirty=true;}
  // Une publication du territoire remplace la liste : la couche s'y rattache.
  if(S.draws!==world.staticDraws&&!world.staticDraws.some(d=>d.v060Osm)&&S.cells.size||S.dirty){S.dirty=false;publish();}
  if((S.clock=(S.clock||0)+1)%20===1&&S.places){const q=MistralOsm.quarter(S.places,p[0],p[2],(r,x,z)=>MistralIntegrity.inside(r,x,z)),name=q?.name||'',label=name&&name!==world.name?world.name+' · '+name:world.name,el=$('locationName');S.quarter=name;if(el&&el.textContent!==label)el.textContent=label;}
 }
 const dedupe=lists=>{const seen=new Set(),out=[];for(const l of lists)for(const i of l)if(!seen.has(i.id)){seen.add(i.id);out.push(i);}return out;};
 const collect=collectDraws;collectDraws=function(t){try{tick();}catch(e){fail(e);S.off=true;}return collect(t);};
 // Un sol d'altitude révisée (LiDAR publié) impose de reposer les objets.
 const republish=v046Publish;v046Publish=function(w,...a){const r=republish(w,...a),stamp=JSON.stringify([...(w.v047TerrainBank?.grids.keys()||[])]);if(S.stamp!==stamp){S.stamp=stamp;S.cells.clear();}S.at=null;return r;};
 v060OsmAfterInit=()=>Object.assign(window.__MISTRAL_DEBUG,{v060OsmInfo:()=>({present:!!S.index,source:S.index?.source||null,extracts:S.index?.extracts||[],tiles:[...S.tiles].map(([k,t])=>[k,!!t.data,!!t.failed]),cells:[...S.cells].map(([k,c])=>[k,c.near,c.draws.length]),queue:S.queue.length,ids:world?.staticDraws.filter(d=>d.v060Osm&&d.v046GeometryId).map(d=>d.v046GeometryId)||[],faces:world?.staticDraws.filter(d=>d.v060Osm&&d.faces).reduce((n,d)=>n+d.faces.length,0)||0,quarter:S.quarter,errors:S.errors.slice(),stats:{...S.stats}}),v060OsmClear:()=>{S.epoch++;S.index=null;S.promise=null;S.places=null;clear();},v060OsmTick:tick});
}
