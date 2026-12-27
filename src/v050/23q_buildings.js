/* Bâti réel vu de loin : teintes d'enduits et de tuiles provençales, fenêtres
   dessinées par le shader là où la menuiserie modelée n'est pas chargée. Le
   volume, l'emprise et les hauteurs relevées ne changent pas ; ces détails sont
   inventés, comme ceux de 07_facades.js. */
const V104_LOOK={wear:1,lit:0};
const V104_BUILDINGS=(()=>{
 const WALLS=[[.78,.70,.56],[.74,.60,.43],[.76,.63,.53],[.80,.77,.70],[.67,.62,.54],[.79,.69,.50],[.72,.66,.58],[.77,.66,.57]],HALLS=[[.62,.63,.61],[.70,.69,.64],[.58,.60,.60],[.72,.68,.60]],
  TILES=[[.62,.42,.31],[.65,.46,.345],[.55,.36,.27],[.58,.405,.30],[.60,.40,.285]],FLATS=[[.52,.51,.48],[.58,.56,.52],[.47,.46,.44]];
 const pick=(list,h)=>list[Math.floor(h*list.length*.99999)],hash=(s,k)=>MistralFacades.hash(k+s)%4096/4096;
 function paint(d,cap,p={}){
  const id=String(p.cleabs||d.geoFeatureId||d.id),style=MistralFacades.style(p),b=v017PolyBounds(d.rings),span=Math.min(b.maxX-b.minX,b.maxZ-b.minZ);
  d.v104Hall=style==='industrial'||style==='religious'||style==='commercial'&&span>24;
  const shade=.93+.14*hash(id,'t');d.color=pick(d.v104Hall&&style!=='religious'?HALLS:WALLS,hash(id,'m')).map(v=>v*shade);
  // Couverture foncière 1x : tuiles. Sans pente mesurée, seule la teinte le dit.
  const tile=pick(TILES,hash(id,'u')).map(v=>v*(.92+.16*hash(id,'v')));d.v104Top=/^1/.test(String(p.materiaux_de_la_toiture||''))?tile:pick(FLATS,hash(id,'u'));
  // Même calcul que le shader : les volets gardent leur teinte de loin comme de près.
  const k=Math.sin(Math.floor(d.height*50+.5)*.713)*437.5,q=k-Math.floor(k);d.v104Shutter=q<.4?[.35,.42,.38]:q<.6?[.42,.47,.49]:q<.8?[.45,.35,.28]:[.53,.52,.47];
  if(cap){cap.color=tile;cap.v104Side=d.color;}
 }
 /* Par sommet de mur : abscisse, longueur, hauteur au-dessus du pied, hauteur
    totale (négative pour une halle), en unités de 2 cm. */
 function walls(d,data){
  const n=data.positions.length/3,out=new Int16Array(n*4),u=v=>Math.max(-32000,Math.min(32000,Math.round(v*50))),edges=d.rings.reduce((k,r)=>k+r.length-1,0),at=n-edges*6;if(at<0)return null;let k=at*4;
  for(const r of d.rings)for(let i=0;i<r.length-1;i++){const l=Math.hypot(r[i+1][0]-r[i][0],r[i+1][1]-r[i][1]),h=d.v104Hall?-d.height:d.height;for(const[x,y]of[[0,0],[l,0],[l,d.height],[0,0],[l,d.height],[0,d.height]]){out[k++]=u(x);out[k++]=u(l);out[k++]=u(y);out[k++]=u(h);}}
  return out;
 }
 /* Panneau de façade modelée : mêmes repères, longueur négative (ses fenêtres existent déjà). */
 function panel(d){const out=[],u=v=>Math.max(-32000,Math.min(32000,Math.round(v*50)));for(const f of d.faces)for(const i of f){const k=i-i%4,a=d.vertices[k],b=d.vertices[k+1],e=d.vertices[k+3],l=Math.hypot(b[0]-a[0],b[2]-a[2]),h=e[1]-a[1];out.push(u(i%4===1||i%4===2?l:0),u(-l),u(i%4>1?h:0),u(h));}return out;}
 return{paint,walls,panel,WALLS,TILES};
})();
{const base=v046SourceBuilding;v046SourceBuilding=function(w,rings,f,key){const at=w.staticDraws.length,d=base(w,rings,f,key);if(d?.mesh==='prism')V104_BUILDINGS.paint(d,w.staticDraws.slice(at).find(x=>x.geoLayer==='roof'),f.props);return d;};}
{const base=v018MeshData;v018MeshData=function(d){const chunks=base(d);if(d.v104Top&&d.mesh==='prism'&&chunks.length===1)chunks[0].walls=V104_BUILDINGS.walls(d,chunks[0]);if(d.v104Panel&&chunks.length===1&&d.vertices.length%4===0)chunks[0].walls=V104_BUILDINGS.panel(d);return chunks;};}
{const base=GLRenderer.prototype.createMesh;GLRenderer.prototype.createMesh=function(data){const m=base.call(this,data);if(data.walls){const gl=this.gl;m.w=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.w);gl.bufferData(gl.ARRAY_BUFFER,data.walls instanceof Int16Array?data.walls:new Int16Array(data.walls),gl.STATIC_DRAW);}return m;};}
{const base=v018DeleteGLMesh;v018DeleteGLMesh=function(gl,m){if(m.w)gl.deleteBuffer(m.w);return base(gl,m);};}
if(typeof module!=='undefined'&&module.exports)module.exports=V104_BUILDINGS;
