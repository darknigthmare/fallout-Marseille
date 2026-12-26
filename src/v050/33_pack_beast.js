/* Cabasse, bardote de bât. Bête originale de Mistral : elle suit, porte et n'attaque jamais.
   Elle ne prend pas la place d'un compagnon. */
const MistralCabasse=(()=>{
 const HOME='gemenos',CARRY=30,TOLL={food:2,cloth:1};
 const fresh=()=>({schema:1,owned:false,follow:false});
 function migrate(raw){const s=fresh();if(raw&&typeof raw==='object'&&!Array.isArray(raw)&&raw.owned===true){s.owned=true;s.follow=raw.follow===true;}return s;}
 const carry=s=>s?.owned&&s.follow?CARRY:0;
 return{HOME,CARRY,TOLL,fresh,migrate,carry};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralCabasse;

if(typeof window!=='undefined'&&typeof baseState==='function'){
 const M=MistralCabasse,K=MistralBibleKit,R={actor:null,world:null,owner:null};
 const base=baseState;baseState=function(...a){const s=base(...a);s.v084Cabasse=M.fresh();return s;};
 const migration=migrateState;migrateState=function(input={}){const s=migration(input);s.v084Cabasse=M.migrate(input.v084Cabasse);return s;};state=migrateState(state);if(world&&typeof v049Own==='function')v049Own(world);
 const capacity=v026Capacity;v026Capacity=function(){return capacity(...arguments)+M.carry(state.v084Cabasse);};
 const away=w=>!w||w.id==='vault'||w.isShelter||w.indoor||w.v020Interior||w.v050CityInterior||w.vehicleMode||V046?.lab;
 const free=(x,z,y)=>!collidesAt(x,z,.6,y+1.65);
 function beside(){const p=state.player.pos,y=p[1]-playerEyeHeight();for(const r of[3,4.5,6])for(let i=0;i<12;i++){const a=state.player.yaw+Math.PI+(i%2?1:-1)*Math.ceil(i/2)*.52,x=p[0]-Math.sin(a)*r,z=p[2]-Math.cos(a)*r,h=groundHeightAt(x,z,y);if(Math.abs(h-y)<1.2&&free(x,z,h))return[x,h,z];}return null;}
 const wants=()=>{const s=state.v084Cabasse;return s.owned?s.follow||world.id===M.HOME:world.id===M.HOME;};
 function actor(){if(R.world!==world||R.owner!==state){R.world=world;R.owner=state;R.actor=null;}
  if(away(world)||!wants()){if(R.actor){R.actor.talk.gone=true;R.actor=null;}return null;}
  if(R.actor)return R.actor;const s=state.v084Cabasse,pos=s.follow?beside():K.place(world,'v084:cabasse',null,12,3.2);if(!pos)return null;
  const a={id:'v084-cabasse',pos,yaw:0,moving:false,talk:null};a.talk=addInteract(world,'v084:cabasse',[pos[0],pos[1]+1.2,pos[2]],'Cabasse',()=>{if(K.ready())talk();},{radius:2.8,kind:'object',priority:.3,condition:()=>!a.talk.gone});return R.actor=a;}
 const leave=()=>({text:'S’éloigner.',onChoose:closeDialogue}),say=(text,list=[])=>openDialogue(speaker('Cabasse','Bardote de bât','CA'),text,[...list,leave()]);
 const set=(follow,line)=>{K.atomic(()=>{Object.assign(state.v084Cabasse,{owned:true,follow});});closeDialogue();toast(line,'good');};
 function talk(){const s=state.v084Cabasse;
  if(!s.owned)return say('Une bardote à longs poils, deux caisses de tram sur les flancs. Sa longe est prise dans la ferraille. Sur la plaque : « CABASSE. Mord les percepteurs. »',[{text:'La nourrir et bander sa patte ('+K.cost(M.TOLL)+').',condition:()=>K.has(M.TOLL),lockText:K.cost(M.TOLL)+' requis.',onChoose:()=>{const ok=K.atomic(()=>{if(state.v084Cabasse.owned||!K.pays(M.TOLL))return false;Object.assign(state.v084Cabasse,{owned:true,follow:true});gainXP(40,'Cabasse');});closeDialogue();if(ok)toast('Cabasse vous suit : +'+M.CARRY+' kg transportables.','good');}}]);
  if(s.follow)return say('Elle souffle, cale les caisses et attend. +'+M.CARRY+' kg tant qu’elle vous suit.',[{text:'« Rentre à la coopérative. »',onChoose:()=>{const kg=v026MassTotal();set(false,'Cabasse rentre à Gémenos.');if(state.v026?.carry&&kg>v026Capacity())toast('Vous êtes surchargé sans elle.','bad');}}]);
  say('Elle vous reconnaît avant vous. Les caisses sont vides et la longe est neuve.',[{text:'« On repart. »',onChoose:()=>set(true,'Cabasse vous suit : +'+M.CARRY+' kg transportables.')}]);}
 const update=updateCompanion;updateCompanion=function(dt){const r=update(...arguments);if(!(dt>0)||V018.qaFreeze||!world)return r;const a=actor();if(!a)return r;
  if(state.v084Cabasse.follow){const p=state.player.pos,d=dist2(a.pos,p);if(d>30){const b=beside();if(b)a.pos=b;a.moving=false;}else if(d>(a.moving?3.4:5))v020Move(a,[p[0],groundHeightAt(p[0],p[2],p[1]-playerEyeHeight()),p[2]],d>9?5.4:3.3,dt);else a.moving=false;}else a.moving=false;
  a.talk.pos[0]=a.pos[0];a.talk.pos[1]=a.pos[1]+1.2;a.talk.pos[2]=a.pos[2];return r;};
 const collect=collectDraws;collectDraws=function(t){const draws=collect(...arguments),a=mode==='MENU'?null:actor();if(!a)return draws;const at=draws.length,[x,y,z]=a.pos,c=Math.cos(a.yaw),n=Math.sin(a.yaw),put=(q,s,color)=>part(draws,'cube',[x+c*q[0]+n*q[2],y+q[1],z+c*q[2]-n*q[0]],s,color,a.yaw);
  put([0,1.08,0],[.66,.66,1.3],[.40,.33,.26]);put([0,1.4,-1.05],[.3,.34,.6],[.36,.29,.23]);for(const i of[-1,1]){put([i*.5,1.13,.08],[.27,.42,.62],[.46,.32,.18]);for(const k of[-1,1])put([i*.2,.4,k*.46],[.15,.8,.17],[.3,.24,.19]);}
  v084Pet(draws,at,'cabasse',{pos:a.pos,yaw:a.yaw,t,moving:a.moving});return draws;};
 const after=globalThis.v055OrdnanceAfterInit;globalThis.v055OrdnanceAfterInit=function(){after?.();Object.assign(window.__MISTRAL_DEBUG,{v084Info:()=>{const a=world?actor():null;return{state:JSON.parse(JSON.stringify(state.v084Cabasse)),pos:a?a.pos.slice():null,moving:!!a?.moving,capacity:v026Capacity()};},v084Talk:talk,v084Step:(dt,n=1)=>{const f=V018.qaFreeze;V018.qaFreeze=false;while(n--)updateCompanion(dt);V018.qaFreeze=f;}});};
}
