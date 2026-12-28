/* Toitures en pente : la BD TOPO mesure l'altitude basse (gouttière) et haute
   (faîtage) de chaque toit, mais pas sa forme. Les deux hauteurs sont donc
   respectées et seul le sens du faîtage est déduit de l'emprise. Une emprise
   trop découpée, une pente invraisemblable ou un toit plat reste une enveloppe. */
const MistralMeasuredRoofs=(()=>{
 const BASIS='altitudes de gouttière et de faîtage mesurées ; sens du faîtage déduit de l’emprise';
 /* Rectangle d'aire minimale porté par un côté du contour. */
 function frame(ring){
  let best=null,area=0;for(let i=1;i<ring.length;i++)area+=ring[i-1][0]*ring[i][1]-ring[i][0]*ring[i-1][1];area=Math.abs(area)/2;
  for(let i=1;i<ring.length;i++){const dx=ring[i][0]-ring[i-1][0],dz=ring[i][1]-ring[i-1][1],l=Math.hypot(dx,dz);if(l<.5)continue;
   const u=[dx/l,dz/l];let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;
   for(const p of ring){const s=p[0]*u[0]+p[1]*u[1],t=-p[0]*u[1]+p[1]*u[0];a=Math.min(a,s);b=Math.max(b,s);c=Math.min(c,t);d=Math.max(d,t);}
   const size=(b-a)*(d-c);if(!best||size<best.size-1e-6)best={size,axis:u,length:b-a,width:d-c};}
  return best&&{...best,fill:best.size?area/best.size:0};
 }
 function apply(profile,rings,props={}){
  if(profile.estimated||profile.roofHeight>0||props['roof:shape']||profile.minHeight>0||rings.length!==1||rings[0].length>64)return profile;
  const low=profile.roofMinimum,high=profile.roofElevation,ground=profile.groundElevation;
  if(low===null||high===null||ground===null)return profile;
  // Codes fonciers 1x : tuiles, 2x : ardoises, 3x : zinc. Terrasses et béton restent plats.
  if(/^[4-9]/.test(String(props.materiaux_de_la_toiture||'')))return profile;
  const rise=high-low,eaves=low-ground;if(rise<.5||rise>9||eaves<2)return profile;
  const f=frame(rings[0]);if(!f||f.fill<.72||Math.min(f.length,f.width)<3.5)return profile;
  const across=f.length>=f.width?[-f.axis[1],f.axis[0]]:f.axis,span=Math.min(f.length,f.width),slope=rise/(span/2);
  if(slope<.07||slope>.95)return profile;
  const direction=(Math.atan2(across[0],-across[1])*180/Math.PI+360)%360;
  return{...profile,roofShape:'gabled',roofDirection:direction,roofHeight:rise,eavesHeight:profile.totalHeight-profile.minHeight-rise,roofEstimated:true,roofMeasuredHeights:true,roofRepresentation:BASIS};
 }
 return{BASIS,frame,apply};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralMeasuredRoofs;
