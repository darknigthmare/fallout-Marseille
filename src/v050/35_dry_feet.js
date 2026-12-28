/* Camps bâtis dans un bassin : un terre-plein passe dessous. Personnage isolé dans l'eau : ramené au point sec et
   libre le plus proche. Arbres en pleine mer : retirés.
   Appliqué à chaque construction du lieu, sans tirage : la place est la même à chaque visite. */
const MistralDryFeet=(()=>{
 const over=(d,x,z,m=0)=>Math.abs(x-d.pos[0])<d.scale[0]/2+m&&Math.abs(z-d.pos[2])<d.scale[2]/2+m,top=d=>d.pos[1]+d.scale[1]/2;
 /* Dans l'eau : aucun ponton ni quai entre la surface et les pieds. */
 const wet=(p,pools,solids)=>pools.some(d=>over(d,p[0],p[2])&&Math.abs(p[1]-top(d))<.6&&!solids.some(e=>over(e,p[0],p[2])&&top(e)>=top(d)-.02&&top(e)<p[1]+.5));
 function find(p,pools,free,reach=30){for(let r=.8;r<=reach;r+=.8)for(let i=0;i<24;i++){const a=i*Math.PI/12,x=p[0]+Math.cos(a)*r,z=p[2]+Math.sin(a)*r;if(!pools.some(d=>over(d,x,z,1.2))&&free(x,z))return[x,z];}return null;}
 /* Dalles de 4 m sous les points donnés, regroupées en rectangles sans recouvrement, dans les limites du bassin. */
 function quays(points,pool,cell=4){const x0=pool.pos[0]-pool.scale[0]/2,z0=pool.pos[2]-pool.scale[2]/2,nx=Math.ceil(pool.scale[0]/cell),nz=Math.ceil(pool.scale[2]/cell),on=new Set(),out=[];
  for(const p of points){if(!over(pool,p[0],p[2]))continue;const i=Math.floor((p[0]-x0)/cell),j=Math.floor((p[2]-z0)/cell);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(i+a>=0&&j+b>=0&&i+a<nx&&j+b<nz)on.add((j+b)*nx+i+a);}
  for(const k of[...on].sort((a,b)=>a-b)){if(!on.has(k))continue;const i=k%nx,j=(k-i)/nx;let w=1,h=1;while(i+w<nx&&on.has(k+w))w++;
   for(;j+h<nz;h++){let full=true;for(let a=0;a<w;a++)full=full&&on.has(k+h*nx+a);if(!full)break;}
   for(let b=0;b<h;b++)for(let a=0;a<w;a++)on.delete(k+b*nx+a);
   const X=x0+i*cell,Z=z0+j*cell,W=Math.min(w*cell,pool.scale[0]-i*cell),H=Math.min(h*cell,pool.scale[2]-j*cell);out.push([X+W/2,Z+H/2,W,H]);}
  return out;}
 return{wet,find,quays};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralDryFeet;
if(typeof window!=='undefined'&&typeof buildWorld==='function'){
 const build=buildWorld;buildWorld=function(...a){const w=build.apply(this,a);if(!w?.npcs||w.v046||w.vehicleMode||w.isShelter)return w;
  const pools=w.staticDraws.filter(d=>v077Pool(d));if(!pools.length)return w;const solids=w.staticDraws.filter(d=>(d.mesh||'cube')==='cube'&&!pools.includes(d)&&d.scale),b=w.bounds;
  // Le bâti et le mobilier des camps ; bouées, barques, rochers et plantes restent à l'eau.
  const built=w.staticDraws.map(d=>d.v080).filter((t,i,l)=>t&&l.indexOf(t)===i).flatMap(t=>t.list).filter(p=>/^(z_mur|z_maison|z_immeuble|z_tour|z_lot|bench|sacks|palette|barrel|firepit|couchettes|shelf|compressor|kiosque|charrette|benne|b_socle|peche|casiers|crate|carton)/.test(p.asset)&&MistralDryFeet.wet([p.pos[0],p.pos[1]<1?0:9,p.pos[2]],pools,solids)).map(p=>p.pos);
  if(built.length)for(const q of pools){const top=q.pos[1]+q.scale[1]/2;for(const[x,z,a,c]of MistralDryFeet.quays(built,q)){addBox(w,[x,top-.12,z],[a,.34,c],COLORS.concrete);solids.push(w.staticDraws[w.staticDraws.length-1]);}}
  // Arbres d'habillage semés en pleine mer : retirés, ils n'ont pas de collision.
  // Le bout d'une jetée n'est pas un sol : seul un terrain de plus de 15 m de large les garde.
  const land=solids.filter(d=>Math.min(d.scale[0],d.scale[2])>15);
  const drowned=new Set(w.staticDraws.map(d=>d.v080).filter(t=>t&&!t.keep&&t.list.every(p=>p.asset.startsWith('tree_')&&MistralDryFeet.wet([p.pos[0],p.pos[1]+.05,p.pos[2]],pools,land))));if(drowned.size)w.staticDraws=w.staticDraws.filter(d=>!drowned.has(d.v080));
  for(const n of w.npcs){if(!MistralDryFeet.wet(n.pos,pools,solids))continue;
   const at=MistralDryFeet.find(n.pos,pools,(x,z)=>(!b||x>b[0]+3&&x<b[1]-3&&z>b[2]+3&&z<b[3]-3)&&Math.abs(detailGround(w,x,z)-n.pos[1])<.7&&!(w.colliders||[]).some(c=>x>c.minX-.7&&x<c.maxX+.7&&z>c.minZ-.7&&z<c.maxZ+.7&&(c.maxY??9)>.3)&&!w.npcs.some(o=>o!==n&&Math.hypot(o.pos[0]-x,o.pos[2]-z)<1.6));
   if(at){const y=detailGround(w,at[0],at[1]);n.pos=[at[0],y,at[1]];n.home=n.pos.slice();}}
  return w;};
}
