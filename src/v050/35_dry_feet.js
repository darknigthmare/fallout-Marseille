/* Personnages placés dans un bassin : ramenés au point sec et libre le plus proche ; arbres en pleine mer retirés.
   Appliqué à chaque construction du lieu, sans tirage : la place est la même à chaque visite. */
const MistralDryFeet=(()=>{
 const over=(d,x,z,m=0)=>Math.abs(x-d.pos[0])<d.scale[0]/2+m&&Math.abs(z-d.pos[2])<d.scale[2]/2+m,top=d=>d.pos[1]+d.scale[1]/2;
 /* Dans l'eau : aucun ponton ni quai entre la surface et les pieds. */
 const wet=(p,pools,solids)=>pools.some(d=>over(d,p[0],p[2])&&Math.abs(p[1]-top(d))<.6&&!solids.some(e=>over(e,p[0],p[2])&&top(e)>=top(d)-.02&&top(e)<p[1]+.5));
 function find(p,pools,free,reach=30){for(let r=.8;r<=reach;r+=.8)for(let i=0;i<24;i++){const a=i*Math.PI/12,x=p[0]+Math.cos(a)*r,z=p[2]+Math.sin(a)*r;if(!pools.some(d=>over(d,x,z,1.2))&&free(x,z))return[x,z];}return null;}
 return{wet,find};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralDryFeet;
if(typeof window!=='undefined'&&typeof buildWorld==='function'){
 const build=buildWorld;buildWorld=function(...a){const w=build.apply(this,a);if(!w?.npcs||w.v046||w.vehicleMode||w.isShelter)return w;
  const pools=w.staticDraws.filter(d=>v077Pool(d));if(!pools.length)return w;const solids=w.staticDraws.filter(d=>(d.mesh||'cube')==='cube'&&!pools.includes(d)&&d.scale),b=w.bounds;
  // Arbres d'habillage semés en pleine mer : retirés, ils n'ont pas de collision.
  const drowned=new Set(w.staticDraws.map(d=>d.v080).filter(t=>t&&!t.keep&&t.list.every(p=>p.asset.startsWith('tree_')&&MistralDryFeet.wet([p.pos[0],p.pos[1]+.05,p.pos[2]],pools,solids))));if(drowned.size)w.staticDraws=w.staticDraws.filter(d=>!drowned.has(d.v080));
  for(const n of w.npcs){if(!MistralDryFeet.wet(n.pos,pools,solids))continue;
   const at=MistralDryFeet.find(n.pos,pools,(x,z)=>(!b||x>b[0]+3&&x<b[1]-3&&z>b[2]+3&&z<b[3]-3)&&Math.abs(detailGround(w,x,z)-n.pos[1])<.7&&!(w.colliders||[]).some(c=>x>c.minX-.7&&x<c.maxX+.7&&z>c.minZ-.7&&z<c.maxZ+.7&&(c.maxY??9)>.3)&&!w.npcs.some(o=>o!==n&&Math.hypot(o.pos[0]-x,o.pos[2]-z)<1.6));
   if(at){const y=detailGround(w,at[0],at[1]);n.pos=[at[0],y,at[1]];n.home=n.pos.slice();}}
  return w;};
}
