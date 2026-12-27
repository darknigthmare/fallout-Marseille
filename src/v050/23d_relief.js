/* Relief des lieux d'instance : une falaise posée dans le terrain garde son emprise et devient solide ;
   un massif de fond recule jusqu'à ne plus déborder sur le terrain. Aucun relief relevé n'est concerné. */
const MistralRelief=(()=>{
 const inner=(d,b)=>{const cx=(b[0]+b[1])/2,cz=(b[2]+b[3])/2;return Math.max(Math.abs(d.pos[0]-cx)/((b[1]-b[0])/2),Math.abs(d.pos[2]-cz)/((b[3]-b[2])/2))<.8;};
 function covers(x,z,r,rot,b){const c=Math.cos(rot),t=Math.sin(rot);for(let X=b[0];X<=b[1];X+=3)for(let Z=b[2];Z<=b[3];Z+=3){const dx=X-x,dz=Z-z;if(Math.abs((dx*c-dz*t)/r.sx)<.47&&Math.abs((dx*t+dz*c)/r.sz)<.47)return true;}return false;}
 function fit(d,b){const q=d.scale,r={x:d.pos[0],z:d.pos[2],sx:q[0]*3.1,sz:q[2]*1.15};if(!b)return r;
  if(inner(d,b)){r.sx=q[0];r.sz=q[2];r.inner=true;return r;}
  const x=r.x-(b[0]+b[1])/2,z=r.z-(b[2]+b[3])/2,l=Math.hypot(x,z)||1;for(let k=0;k<40&&covers(r.x,r.z,r,d.rotY||0,b);k++){r.x+=x/l*3;r.z+=z/l*3;}return r;}
 /* Emprise solide d'une falaise en cellules de 2 m fusionnées par rangée ; les abords des points d'intérêt restent ouverts. */
 function solid(d,keep,cell=2,clear=3){const out=[],a=d.scale[0]*.36,c=d.scale[2]*.36,[x0,,z0]=d.pos;
  // Point enfermé dans la falaise : un passage droit le relie au bord le plus proche.
  keep=keep.flatMap(p=>{const u=p[0]-x0,v=p[2]-z0,l=Math.hypot(u,v),k=[p];if((u/a)**2+(v/c)**2>=1)return k;const i=l>.1?u/l:0,j=l>.1?v/l:1;for(let s=2;s<=2*Math.max(a,c);s+=2)k.push([p[0]+i*s,0,p[2]+j*s]);return k;});
  for(let z=-c;z<c;z+=cell){let from=null;for(let x=-a;x<=a+cell;x+=cell){const u=x+cell/2,v=z+cell/2,X=x0+u,Z=z0+v,on=x<a&&(u/a)**2+(v/c)**2<1&&!keep.some(p=>Math.abs(p[0]-X)<clear+cell/2&&Math.abs(p[2]-Z)<clear+cell/2);if(on&&from===null)from=x;if(!on&&from!==null){out.push([x0+(from+x)/2,z0+v,x-from,cell]);from=null;}}}return out;}
 return{fit,solid,inner};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralRelief;
