/* Véhicules d'avant-guerre : corps modelés, conduite de la Dauphine et de la Phocéa, scooter.
   Un véhicule reste où on le laisse tant que la zone est chargée ; sa place d'origine revient ensuite. */
const MistralVehicles=(()=>{
 const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
 // wheels : [écart, avant, arrière, rayon] ; seconds : une cellule toutes les n secondes.
 const SPECS={
  dauphine:{wheels:[.62,1.10,-1.10,.34],drive:{top:12,push:5,seconds:10}},
  phocea:{wheels:[.69,1.32,-1.30,.34],drive:{top:14,push:5.5,seconds:8}},
  fourgon:{wheels:[.79,1.38,-1.35,.35]},
  draisine:{},
  betaillere:{wheels:[.84,1.72,-1.42,.39]},
  petittrain:{asset:'v_train',wheels:[.58,1.02,-1.02,.34]},
  scooter:{wheels:[0,.76,-.56,.27]}
 };
 /* Un pas de conduite : gaz, frein, braquage. Rien ne tourne à l'arrêt. */
 function step(c,spec,gas,wheel,dt){const d=spec.drive;c.steer+=(cl(wheel,-1,1)*.5-c.steer)*Math.min(1,dt*6);
  const brake=gas*c.speed<0,k=gas?gas*d.push*(brake?2.4:1):0;c.speed=cl(c.speed+k*dt,-d.top*.35,d.top);if(!gas)c.speed-=Math.sign(c.speed)*Math.min(Math.abs(c.speed),3.2*dt);
  c.h=turn(c.h+c.speed*Math.tan(c.steer)/2.6*dt/(1+Math.abs(c.speed)*.09));c.roll=(c.roll+c.speed*dt/.34)%(Math.PI*2);return c.speed*dt;}
 function pose(c){const spec=SPECS[c.id],C=Math.cos(-c.h),N=Math.sin(-c.h),at=(x,y,z)=>{const q=v080Hinge([x,y,z],c.tilt||0);return[c.pos[0]+C*q[0]+N*q[2],c.pos[1]+q[1],c.pos[2]-N*q[0]+C*q[2]];},out=[{asset:spec.asset||'v_'+c.id,pos:at(0,0,0),rotY:-c.h,pitch:c.tilt||0,scale:[1,1,1]}];
  if(spec.wheels){const[x,f,b,r]=spec.wheels,k=r/.32;for(const[z,front]of[[-f,1],[-b,0]])for(const e of x?[-1,1]:[0])out.push({asset:'v_roue',pos:at(e*x,r,z),rotY:-c.h-(front?c.steer:0),pitch:(c.tilt||0)-c.roll,scale:[x?k:k*.72,k,k]});}return out;}
 /* Emprise alignée sur les axes d'une caisse tournée. */
 const box=(c,W,L)=>{const a=Math.abs(Math.sin(c.h)),b=Math.abs(Math.cos(c.h)),x=(b*W+a*L)/2,z=(a*W+b*L)/2;return{minX:c.pos[0]-x,maxX:c.pos[0]+x,minZ:c.pos[2]-z,maxZ:c.pos[2]+z};};
 return{SPECS,step,pose,box,turn};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralVehicles;

if(typeof window!=='undefined'&&typeof baseState==='function'){
 const V=MistralVehicles,M=MistralBibleLife,K=MistralBibleKit,R={car:null,view:'first',cell:0,hum:0,gas:0,wheel:0},wh=[.1,.1,.11],fwd=h=>[Math.sin(h),0,-Math.cos(h)];
 const mine=()=>!!R.car&&R.owner===state&&R.world===world,driving=()=>mine()&&!!V.SPECS[R.car.id].drive;
 const leave=()=>({text:'S’éloigner.',onChoose:closeDialogue});
 function talk(c){const v=M.VEHICLES[c.id],s=state.b30,ride=v.ride||V.SPECS[c.id].drive;openDialogue(speaker(v.name,'Véhicule d’avant-guerre','AU'),v.note,[...(ride?[{text:v.ride?'Enfourcher.':'Prendre le volant.',condition:()=>(state.ammo.cells||0)>0,lockText:'Cellules énergétiques requises.',onChoose:()=>{closeDialogue();mount(c);}}]:[]),...(v.gives?[{text:'Récupérer ce qui sert encore.',condition:()=>!s.salvaged[c.id],lockText:'Déjà récupéré.',onChoose:()=>{K.atomic(()=>{s.salvaged[c.id]=true;K.gives(v.gives);});closeDialogue();}}]:[]),leave()]);return true;}
 function settle(c){c.item.pos=[c.pos[0]+(M.VEHICLES[c.id].ride?0:Math.cos(c.h)*(c.W/2+.3)),c.pos[1]+1,c.pos[2]+(M.VEHICLES[c.id].ride?0:Math.sin(c.h)*(c.W/2+.3))];if(c.col)Object.assign(c.col,V.box(c,c.W,c.L),{minY:c.pos[1],maxY:c.pos[1]+c.H+.4});}
 function follow(c){const p=state.player.pos,f=fwd(c.h),g=p[1]-playerEyeHeight(),push=V.SPECS[c.id].drive?0:.3;c.pos=[p[0]+f[0]*push,g,p[2]+f[2]*push];const b=c.L*.36,a=groundHeightAt(p[0]+f[0]*b,p[2]+f[2]*b,g),z=groundHeightAt(p[0]-f[0]*b,p[2]-f[2]*b,g),t=Math.atan2(a-z,b*2);c.tilt+=((Math.abs(t)<.4?t:0)-c.tilt)*.2;}
 function mount(c){const p=state.player;Object.assign(R,{car:c,from:p.pos.slice(),world,owner:state,cell:0,view:p.cameraMode,gas:0,wheel:0});c.speed=0;p.pos=[c.pos[0],c.pos[1]+playerEyeHeight(),c.pos[2]];p.yaw=c.h;if(c.col)c.col.disabled=true;if(driving())p.cameraMode='third';toast(M.VEHICLES[c.id].name+' : E ou tir pour descendre.');updateHUD();}
 /* Descendre : à gauche, à droite, derrière puis devant ; à défaut, plus loin, puis là où l'on était monté. */
 function dismount(){const c=R.car;if(!c)return;const here=mine();if(R.owner===state)state.player.cameraMode=R.view;if(c.col)c.col.disabled=false;if(here){const p=state.player,eye=playerEyeHeight(),side=c.W/2+.75,end=c.L/2+.75;follow(c);
   if(c.col){const C=Math.cos(c.h),N=Math.sin(c.h);let free=null;for(const[a,b]of[[-side,0],[side,0],[0,-end],[0,end],...[3,4.5,6].flatMap(q=>[0,1,2,3,4,5,6,7].map(k=>[Math.cos(k*.785)*q,Math.sin(k*.785)*q]))]){const x=c.pos[0]+C*a+N*b,z=c.pos[2]+N*a-C*b,g=groundHeightAt(x,z,c.pos[1]);if(Math.abs(g-c.pos[1])<.7&&!collidesAt(x,z,.38,g+eye)){free=[x,g+eye,z];break;}}
    p.pos=free||R.from.slice();}
   c.speed=c.steer=0;settle(c);toast(M.VEHICLES[c.id].name+' : garé ici.');}R.car=null;updateHUD();return true;}
 const move=tryPlayerMove;tryPlayerMove=function(dx,dz){if(!mine())return move(dx,dz);if(!driving())return move(dx*2.1,dz*2.1);const f=fwd(state.player.yaw),n=Math.hypot(dx,dz)||1;R.gas=(dx*f[0]+dz*f[2])/n;R.wheel=(-dx*f[2]+dz*f[0])/n;};
 const emit=v020Emit;v020Emit=function(){if(mine()){dismount();return false;}return emit(...arguments);};
 const interact=doInteract;doInteract=function(){if(mode==='PLAYING'&&mine()){dismount();return;}return interact(...arguments);};
 const flip=toggleCamera;toggleCamera=function(){if(!driving())return flip(...arguments);};
 const body=playerParts;playerParts=function(){if(!driving())return body(...arguments);};
 const save=saveGame;saveGame=function(){if(!driving())return save(...arguments);const p=state.player,view=p.cameraMode;p.cameraMode=R.view;try{return save(...arguments);}finally{p.cameraMode=view;}};
 /* Un mur ou un feuillage entre la voiture et la caméra la rapproche. */
 const trees=new WeakMap(),grove=w=>{let l=trees.get(w);if(!l)trees.set(w,l=w.staticDraws.map(d=>d.v080?.list?.[0]).filter((q,i,a)=>q&&/^tree_/.test(q.asset)&&a.indexOf(q)===i).map(q=>q.pos));return l;},hidden=(x,z,y)=>collidesAt(x,z,.2,y)||grove(world).some(q=>Math.abs(q[0]-x)<2.2&&Math.abs(q[2]-z)<2.2);
 const camera=getCamera;getCamera=function(){if(!driving()||!['PLAYING','DIALOGUE','PAUSE'].includes(mode))return camera(...arguments);const p=state.player.pos,f=fwd(state.player.yaw),g=p[1]-playerEyeHeight();let d=2;for(;d<6.4&&!hidden(p[0]-f[0]*(d+.5),p[2]-f[2]*(d+.5),p[1]+.9);)d+=.4;const pos=[p[0]-f[0]*d,g+1.5+d*.2,p[2]-f[2]*d];return{pos,dir:vNorm(vSub([p[0]+f[0]*2,g+1.05+Math.sin(state.player.pitch)*4,p[2]+f[2]*2],pos)),fov:66+Math.abs(R.car.speed)*.35};};
 function advance(c,dt){const spec=V.SPECS[c.id],p=state.player,h=c.h,run=V.step(c,spec,R.gas,R.wheel,dt);R.gas=R.wheel=0;p.yaw+=c.h-h>Math.PI?c.h-h-2*Math.PI:c.h-h<-Math.PI?c.h-h+2*Math.PI:c.h-h;if(Math.abs(c.speed)>1)p.yaw+=V.turn(c.h-p.yaw)*Math.min(1,dt*1.1);
  const f=fwd(c.h),s=Math.sign(run),n=Math.ceil(Math.abs(run)/.3);for(let i=0;i<n;i++){const from=[p.pos[0],p.pos[2]];if([-1,0,1].some(e=>collidesAt(from[0]+f[0]*s*c.L*.5-f[2]*e*c.W*.36,from[1]+f[2]*s*c.L*.5+f[0]*e*c.W*.36,.2,p.pos[1]))){if(Math.abs(c.speed)>4)audio.noise(.14,.09,180);c.speed=0;break;}move(f[0]*run/n,f[2]*run/n);if(Math.hypot(p.pos[0]-from[0],p.pos[2]-from[1])<Math.abs(run/n)*.3){c.speed=0;break;}}}
 const enemies=updateEnemies;updateEnemies=function(dt){const r=enemies(...arguments);if(!(dt>0)||V018.qaFreeze||!world||!R.car)return r;if(!mine()||world.vehicleMode||state.player.hp<=0){dismount();R.car=null;return r;}
  const c=R.car,rate=V.SPECS[c.id].drive;if(rate){advance(c,dt);if((R.hum-=dt)<=0){R.hum=.3;audio.noise(.32,.018,70+Math.abs(c.speed)*16);}}else{c.h=state.player.yaw;c.roll+=dt*(keys.size?12:0);}follow(c);
  if((R.cell+=dt)>=(rate?.seconds||12)){R.cell=0;if((state.ammo.cells||0)<1)dismount();else{state.ammo.cells--;if(ammoIdFor()==='cells')state.player.ammoReserve=state.ammo.cells;v029Noise(state.player.pos,rate?16:11,'scooter');}}return r;};
 /* Une voiture qui roule attend dans une voie libre : 12 m devant le capot, sur toute sa largeur. */
 function lane(w,id,L){const g=K.grid(w);let best=null;for(let k=0;k<10;k++){const pos=K.place(w,'b30-v:'+id+(k||''),null,14+k*4,4);if(!pos)continue;for(let q=0;q<8;q++){const h=q*Math.PI/4,f=fwd(h);let run=0;for(let d=-L/2-.6;d<=L/2+12;d+=.6){if([-1.4,-.7,0,.7,1.4].some(e=>!g.at(pos[0]+f[0]*d-f[2]*e,pos[2]+f[2]*d+f[0]*e)))break;run=d;}if(!best||run>best.run+.1)best={pos,h,run};}if(best?.run>L/2+11)break;}return best;}
 const build=buildWorld;buildWorld=function(zone){const w=build(...arguments);if(!w||w.geoMacro||w.isShelter||V046?.lab||w.b30cars)return w;w.b30cars=[];
  for(const[id,v]of Object.entries(M.VEHICLES))if(v.zone===zone){const[c,W,H,L]=v.car,spot=V.SPECS[id].drive?lane(w,id,L):{pos:K.place(w,'b30-v:'+id,null,14,4),h:0},pos=spot?.pos;if(!pos)continue;const dk=c.map(x=>x*.6),at=w.staticDraws.length,put=list=>{for(const[m,x,y,z,a,b,d,col,em]of list)addPart(w,m,[pos[0]+x,pos[1]+y,pos[2]+z],[a,b,d],col,0,{emissive:em||0});};
   if(v.ride)put([['sphere',0,.3,-.6,.16,.6,.6,wh],['sphere',0,.3,.6,.16,.6,.6,wh],['cube',0,.62,.3,.34,.34,.9,c],['cube',0,.86,.35,.32,.12,.7,[.16,.12,.1]],['cube',0,.7,-.5,.3,.8,.14,c],['cylinder',0,1.14,-.55,.7,.05,.05,[.6,.6,.6]],['sphere',0,.98,-.66,.2,.2,.1,[1,.94,.7],.5]]);
   else put([['cube',0,.62,0,W,H*.42,L,c],['cube',0,H*.42+.62,L*.06,W*.88,H*.46,L*(H>1.6?.78:.5),c.map(x=>Math.min(1,x*1.12))],['cube',0,H*.44+.62,L*.06,W*.9,H*.26,L*(H>1.6?.3:.42),[.2,.28,.31]],['cube',0,.5,-L*.5,W*.94,.16,.1,[.66,.66,.62]],['cube',0,.5,L*.5,W*.94,.16,.1,[.66,.66,.62]],...[-1,1].flatMap(s=>[['sphere',s*W*.34,.74,-L*.5,.2,.2,.1,[.95,.9,.7]],['sphere',s*W*.48,.32,-L*.32,.2,.62,.62,wh],['sphere',s*W*.48,.32,L*.32,.2,.62,.62,wh],['cube',s*W*.4,.68,L*.51,.14,.12,.03,[.7,.16,.12]]]),['cube',W*.2,.86,-L*.3,W*.4,.03,.5,dk]]);
   const car={id,W,H,L,pos:pos.slice(),h:spot.h,speed:0,steer:0,roll:0,tilt:0,parts:w.staticDraws.splice(at).map(d=>({...d,pos:d.pos.map((q,i)=>q-pos[i])}))};
   if(!v.ride){car.col={};w.colliders.push(car.col);}addInteract(w,'b30-v:'+id,pos,v.name,()=>talk(car),{radius:2.8,kind:'archive',priority:.25});car.item=w.interactables.find(i=>i.id==='b30-v:'+id);settle(car);w.b30cars.push(car);}
  return w;};
 const draws=collectDraws;collectDraws=function(){const out=draws(...arguments);for(const c of world?.b30cars||[]){const p=state.player.pos;if(Math.hypot(c.pos[0]-p[0],c.pos[2]-p[2])>240)continue;const C=Math.cos(-c.h),N=Math.sin(-c.h),tag={list:V.pose(c),keep:false,frame:-1,ok:false};for(const d of c.parts)out.push({...d,pos:[c.pos[0]+C*d.pos[0]+N*d.pos[2],c.pos[1]+d.pos[1],c.pos[2]-N*d.pos[0]+C*d.pos[2]],rotY:-c.h,v080:tag});}return out;};
 const after=globalThis.v055OrdnanceAfterInit;globalThis.v055OrdnanceAfterInit=function(){after?.();Object.assign(window.__MISTRAL_DEBUG,{v088Info:()=>({ride:mine()?R.car.id:null,camera:state.player.cameraMode,player:state.player.pos.slice(),cells:state.ammo.cells,wet:[...world.npcs,...world.interactables].filter(i=>waterBasin(world,i.pos[0],i.pos[2])).map(i=>i.id),cars:(world?.b30cars||[]).map(c=>({id:c.id,pos:c.pos.slice(),h:c.h,speed:c.speed,solid:c.col?!c.col.disabled:null,item:c.item.pos.slice()}))}),v088Mount:id=>{const c=world.b30cars.find(c=>c.id===id);if(c)mount(c);return!!c;},v088Drive:(gas,wheel,seconds)=>{const y=()=>state.player.yaw;for(let k=0;k<seconds*30;k++){const f=fwd(y());tryPlayerMove((f[0]*gas-f[2]*wheel)*.1,(f[2]*gas+f[0]*wheel)*.1);updateEnemies(1/30);}},v088Leave:dismount,v088Reopen:pos=>{const stuck=()=>collidesAt(state.player.pos[0],state.player.pos[2]),from=state.player.pos;state.player.pos=pos;const before=stuck();state.player.pos=from;loadZone(world.id,{spawn:pos,silent:true,force:true,noTravel:true});return{before,after:stuck(),pos:state.player.pos.slice()};},b30Mount:on=>{if(on){const c=(world.b30cars||[]).find(c=>M.VEHICLES[c.id].ride);if(c)mount(c);}else dismount();}});const info=window.__MISTRAL_DEBUG.b30Info;window.__MISTRAL_DEBUG.b30Info=()=>({...info(),ride:mine()?1:0});};
}
