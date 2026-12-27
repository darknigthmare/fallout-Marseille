/* Goélands en vol au-dessus des lieux maritimes : planent, puis battent des ailes par séries. Décor seul, sans collision. */
const MistralGulls=(()=>{
 const TAU=Math.PI*2,BEAT=['goeland_b','goeland_a','goeland_b','goeland_c'];
 /* Position, cap et pose du goéland i au temps t. Le cap suit la trajectoire. */
 function at(a,i,t,calm=false){const b=a.base||[0,8,0],ph=a.phase||0,dir=i%2?-1:1,g=dir*t*(.20-.014*i)+ph+i*TAU/5,r=19+i*6.5,vx=Math.cos(g)*dir,vz=-Math.sin(g)*dir,k=(t*.9+ph*3+i*1.7)%7;
  return{pos:[b[0]+Math.sin(g)*r,b[1]+i*1.1+Math.sin(g*2+i)*2.3,b[2]+Math.cos(g)*r],yaw:Math.atan2(-vx,-vz),asset:!calm&&k<2?BEAT[Math.floor(k*10)%4]:'goeland_b'};}
 return{at,COUNT:5};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralGulls;
if(typeof window!=='undefined'&&typeof ambientDetailParts==='function'){
 const base=ambientDetailParts;ambientDetailParts=function(draws,a,t){const at=draws.length;base(draws,a,t);if(a.type!=='gulls'||draws.length===at)return;
  const list=[];for(let i=0;i<MistralGulls.COUNT;i++){const g=MistralGulls.at(a,i,t,!!settings.reduceMotion);list.push(v080At(...g.pos,g.yaw,0,0,0,g.asset,1.05));}
  const tag={list,keep:false,frame:-1,ok:false};for(let i=at;i<draws.length;i++)draws[i].v080=tag;};
}
