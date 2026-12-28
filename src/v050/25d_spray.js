/* Embruns : gouttes et brume soulevées par le vent le long des rivages réels et des bassins d'instance.
   Purement visuel ; le vent est celui de la météo, le rivage celui des données déjà chargées. */
const MistralSpray=(()=>{
 /* Bords d'un bassin rectangulaire. Un bord posé sur la limite du monde n'est pas un rivage. */
 function edges(pos,scale,bounds){const[x,y,z]=pos,a=scale[0]/2,b=scale[2]/2,h=y+scale[1]/2,[x0,x1,z0,z1]=bounds||[-1e9,1e9,-1e9,1e9],out=[],cut=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  for(const s of[-1,1]){const px=x+s*a,pz=z+s*b;
   if(px>x0+1&&px<x1-1){const p=cut(z-b,z0,z1),q=cut(z+b,z0,z1);if(q>p)out.push([px,p,px,q,h]);}
   if(pz>z0+1&&pz<z1-1){const p=cut(x-a,x0,x1),q=cut(x+a,x0,x1);if(q>p)out.push([p,pz,q,pz,h]);}}
  return out;}
 /* Partie d'un segment à moins de r du joueur, ou null. */
 function clip(e,x,z,r){const dx=e[2]-e[0],dz=e[3]-e[1],l=Math.hypot(dx,dz);if(l<.05)return null;const t=((x-e[0])*dx+(z-e[1])*dz)/l,d=Math.abs((x-e[0])*dz-(z-e[1])*dx)/l;if(d>=r)return null;const k=Math.sqrt(r*r-d*d),a=Math.max(0,t-k),b=Math.min(l,t+k);return b-a<.05?null:[e[0]+dx*a/l,e[1]+dz*a/l,e[0]+dx*b/l,e[1]+dz*b/l,e[4]];}
 /* Paquets d'eau par seconde et par mètre de rivage : rien par vent faible, borné par fort vent. */
 const rate=wind=>Math.min(.2,Math.max(0,wind-5)*.012);
 return{edges,clip,rate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralSpray;
if(typeof window!=='undefined'&&typeof V064Fx==='function'){
 const S={key:null,at:0,near:[],length:0,world:null,pools:[],bursts:0},R=36;
 function shores(p){
  if(S.world!==world){S.world=world;S.pools=world?.v046?[]:(world?.staticDraws||[]).filter(d=>v077Pool(d)&&Math.max(d.scale[0],d.scale[2])>30).flatMap(d=>MistralSpray.edges(d.pos,d.scale,world.bounds));}
  const all=world?.v046?[...world.v046Records.values()].flatMap(r=>(r.water||[]).flatMap(d=>d.v060Shore||[])):S.pools;
  S.near=[];S.length=0;for(const e of all){const c=MistralSpray.clip(e,p[0],p[2],R);if(c){S.near.push(c);S.length+=Math.hypot(c[2]-c[0],c[3]-c[1]);}}}
 function burst(X,wind,force){let q=X.rnd(0,S.length),e=S.near[0];for(const c of S.near){const l=Math.hypot(c[2]-c[0],c[3]-c[1]);if(q<=l){e=c;q/=l;break;}q-=l;}q=Math.min(1,q);const k=Math.min(1,force/20),at=[e[0]+(e[2]-e[0])*q,e[4]+.12,e[1]+(e[3]-e[1])*q],up=1.6+3.4*k,push=wind.map(v=>v*.22);
  for(let i=0;i<16;i++)X.add('drop',at.map((v,n)=>n===1?v:v+X.rnd(-.7,.7)),{vel:[push[0]+X.rnd(-.9,.9),up*X.rnd(.55,1.15),push[1]+X.rnd(-.9,.9)],s0:.022,s1:.009,trail:.030,life:X.rnd(.6,1.3),g:9.8,drag:.5,a:.8,color:[1.1,1.18,1.22],floor:e[4]});
  for(let i=0;i<4;i++)X.add('smoke',at.map((v,n)=>n===1?v+.15:v+X.rnd(-.6,.6)),{vel:[push[0]*1.2,up*X.rnd(.22,.42),push[1]*1.2],s0:.30,s1:X.rnd(.9,1.8),life:X.rnd(1.1,2.),g:.9,drag:1.1,a:.40+.25*k,color:[1.05,1.12,1.16]});
  S.bursts++;}
 const update=V064Fx.prototype.update;V064Fx.prototype.update=function(dt){update.call(this,dt);const w=V059.weather,p=state.player?.pos;S.live=false;
  if(!w||!p||!world||world.indoor||world.env?.indoor||settings.quality==='low'||V059.tier>1||!(dt>0))return;const force=Math.hypot(...w.wind),r=MistralSpray.rate(force);if(!r)return;
  S.at-=dt;if(S.at<=0||S.world!==world){S.at=.7;shores(p);}if(!S.length||this.list.length>320)return;S.live=true;
  let n=r*Math.min(S.length,110)*dt*(settings.reduceMotion?.35:1);while(n>0){if(this.rnd()<n)burst(this,w.wind,force);n--;}};
 const after=globalThis.v055OrdnanceAfterInit;globalThis.v055OrdnanceAfterInit=function(){after?.();Object.assign(window.__MISTRAL_DEBUG,{v094SprayInfo:()=>({live:!!S.live,shore:Math.round(S.length),bursts:S.bursts})});};
}
