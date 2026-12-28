/* Deux époques sur la même géographie. « Après » : la campagne, en 2297, avec ses
   épaves. « Avant » : un souvenir du 22 octobre 2077, veille du Jour des Six
   Sirènes. Relief, bâtiments et voies sont les mêmes relevés actuels, non un état
   historique de 2077 ; voitures, passants, usure et suie sont inventés et ne
   touchent aucune source. Le souvenir se joue sur une copie de la partie : rien
   n'en est sauvegardé, la vraie partie est reprise telle quelle au retour. */
const MistralEras=(()=>{
 const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,1540483477);return((h^h>>>15)>>>0)/4294967296;};
 const BODIES=[['dauphine',1.55,1.45,4],['phocea',1.7,1.45,4.4],['fourgon',1.9,2.2,4.6]],PAINT=[[1.25,1.2,1.05],[.75,1.05,1.2],[1.25,.72,.6],[.85,1.15,.9],[1.3,1.1,.62],[1,1,1.05]],RUST=[[.24,.17,.12],[.20,.16,.13],[.30,.20,.13]];
 /* Voie carrossable relevée, au sol, assez large pour se garer sans la barrer. */
 function drivable(d){const p=d.geoProperties||{},w=+d.roadWidth;return d.geoLayer==='transportation'&&Array.isArray(d.roadPath)&&d.roadPath.length>1&&/chauss|rond-point/i.test(p.nature||'')&&w>=4.5&&!/^(Physiquement impossible|Restreint)/.test(p.acces_vehicule_leger||'')&&!Number(p.position_par_rapport_au_sol);}
 function measure(path){const at=[0];for(let i=1;i<path.length;i++)at.push(at[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));return at;}
 /* Point à l'abscisse s, décalé de off à droite du sens de tracé ; cap h : [sin h, -cos h]. */
 function along(path,at,s,off=0){s=Math.max(0,Math.min(at.at(-1),s));let i=1;while(i<path.length-1&&at[i]<s)i++;const a=path[i-1],b=path[i],l=at[i]-at[i-1]||1,t=(s-at[i-1])/l,x=(b[0]-a[0])/l,z=(b[1]-a[1])/l;return{x:a[0]+(b[0]-a[0])*t-z*off,z:a[1]+(b[1]-a[1])*t+x*off,h:Math.atan2(x,-z)};}
 /* Sous 8 m, un seul côté se gare ; les files se partagent la largeur restante. */
 const passes=road=>road.width>=5.5||!!road.oneway&&road.width>=5; // deux files ne se croisent pas à côté d'une voiture garée sous 5,5 m.
 const parked=road=>road.width<8?(hash(road.key+'c')<.5?-1:1):0;
 function lane(road,dir){const side=parked(road),band=road.width-(side?1.9:3.8),shift=-side*.95;return shift+(road.oneway?0:dir*Math.max(.9,band/4));}
 /* Places de stationnement : fonction de la seule voie, donc identiques aux deux
    époques et quel que soit le sens d'arrivée. */
 function spots(road){const at=measure(road.path),L=at.at(-1),out=[];if(road.width<5)return out;for(let s=5,k=0;s<L-5;s+=6.5,k++){const key=road.key+':'+k,r=hash(key);if(r>.5)continue;const side=parked(road)||(hash(key+'c')<.5?-1:1),b=BODIES[Math.floor(hash(key+'b')*BODIES.length)],p=along(road.path,at,s,side*(road.width/2-b[1]/2-.12));out.push({key,x:p.x,z:p.z,h:p.h+(side<0?Math.PI:0),id:b[0],W:b[1],H:b[2],L:b[3],r:hash(key+'e')});}return out;}
 /* Gravats du présent : petits tas au bord de la chaussée, sans obstacle. */
 function rubble(road){const at=measure(road.path),L=at.at(-1),out=[];for(let s=3,k=0;s<L-3;s+=5,k++){const key=road.key+':g'+k,r=hash(key);if(r>.55)continue;const side=hash(key+'c')<.5?-1:1,p=along(road.path,at,s,side*(road.width/2-.1+hash(key+'o')*.7));out.push({key,x:p.x,z:p.z,r,n:5+Math.floor(hash(key+'n')*6)});}return out;}
 const node=q=>Math.round(q[0]*2)+':'+Math.round(q[1]*2);
 function graph(roads){const g=new Map();for(const r of roads)for(const dir of r.oneway?[r.oneway]:[1,-1]){const k=node(dir>0?r.path[0]:r.path.at(-1));if(!g.has(k))g.set(k,[]);g.get(k).push({road:r,dir});}return g;}
 /* Voie suivante au carrefour ; demi-tour seulement au fond d'une impasse. */
 function next(g,c,seed){const end=c.dir>0?c.road.path.at(-1):c.road.path[0],all=g.get(node(end))||[],on=all.filter(q=>q.road!==c.road),list=on.length?on:all;return list[Math.floor(hash(seed)*list.length)]||null;}
 return{passes,lane,hash,BODIES,PAINT,RUST,drivable,measure,along,spots,rubble,graph,next};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralEras;

if(typeof window!=='undefined'&&typeof v046Ensure==='function'&&typeof MistralVehicles!=='undefined'){
 const M=MistralEras,V=MistralVehicles,E={back:null,busy:false,world:null,past:null,at:null,records:null,roads:[],graph:null,wrecks:[],debris:[],traffic:[],walkers:[],blocked:new Map(),clock:0,seed:0};
 const past=()=>!!E.back&&state?.v104Memory===true,real=()=>!!world?.v046&&world.geoMacro&&!V046.lab&&world.v046Records?.size>0;
 const PEOPLE=[['Josette Aillaud','Boulangère','Demain, je fais des navettes. Si la farine rationnée arrive avant six heures.'],['Marcel Guidi','Conducteur de tramway','CONCORDE a encore changé les horaires. Il paraît que c’est plus juste. Pour qui, ça, il ne le dit pas.'],['Nour Benali','Étudiante','On a essayé les sirènes ce matin. Tout le monde a regardé sa montre, et puis tout le monde a repris son café.'],['Paul Estève','Employé de SÉCURA','L’abri ? Bien sûr que votre place est réservée. Enfin… votre dossier est en cours.'],['Lucette Roman','Retraitée','J’ai gardé le bon service pour dimanche. On sera quatorze.'],['Karim Vasseur','Mécanicien','La Phocéa, ça se répare avec une clé et de la patience. Revenez demain.'],['Inès Caparros','Infirmière','On nous a livré des cartons marqués « Marianne ». Interdiction de les ouvrir avant l’ordre.'],['Fernand Olive','Pêcheur','Il y a six navires gris au large depuis lundi. Les poissons, eux, sont déjà partis.'],['Solange Meyer','Institutrice','Les petits ont dessiné l’an 2100. Il y avait des arbres partout.'],['Tonin Ricci','Livreur','Je n’ai pas le temps ! J’ai toute la rue à finir avant ce soir.']];
 const roads=()=>{const R=world.v046Records;if(E.records===R)return E.roads;E.records=R;const seen=new Set();E.roads=[];for(const r of R.values())for(const d of r.draws)if(M.drivable(d)){const key=d.id+'@'+d.roadPath[0].slice(0,2).map(v=>v.toFixed(1));if(seen.has(key))continue;seen.add(key);const s=d.geoProperties.sens_de_circulation;E.roads.push({key,path:d.roadPath,width:+d.roadWidth,oneway:s==='Sens direct'?1:s==='Sens inverse'?-1:0,x:(d.v046Bounds.minX+d.v046Bounds.maxX)/2,z:(d.v046Bounds.minZ+d.v046Bounds.maxZ)/2,r:Math.hypot(d.v046Bounds.maxX-d.v046Bounds.minX,d.v046Bounds.maxZ-d.v046Bounds.minZ)/2});}E.graph=M.graph(E.roads.filter(M.passes));return E.roads;};
 const near=(p,R)=>roads().filter(r=>Math.hypot(r.x-p[0],r.z-p[2])<R+r.r),ground=(x,z)=>v017TerrainHeight(world,x,z);
 const box=(c,pad=0)=>{const b=V.box({h:c.h,pos:[c.x,0,c.z]},c.W+pad,c.L+pad);return{...b,minY:c.y,maxY:c.y+c.H,v104:true};};
 function clear(){if(E.world){E.world.colliders=E.world.colliders.filter(c=>!c.v104);E.world.npcs=E.world.npcs.filter(n=>!n.v104);}Object.assign(E,{at:null,records:null,wrecks:[],debris:[],traffic:[],walkers:[]});}
 /* Une place n'est prise que si le passage reste libre entre la caisse et le bâti. */
 function free(c){let v=E.blocked.get(c.key);if(v===undefined){if(E.blocked.size>4000)E.blocked.clear();const f=[Math.sin(c.h),-Math.cos(c.h)];v=[-1,0,1].every(k=>!collidesAt(c.x+f[0]*k*c.L*.4,c.z+f[1]*k*c.L*.4,c.W/2+.75,c.y+1.65));E.blocked.set(c.key,v);}return v;}
 function settle(p){
  world.colliders=world.colliders.filter(c=>!c.v104);const kept=new Map(E.wrecks.map(c=>[c.key,c])),out=[];
  for(const r of near(p,200))for(const s of M.spots(r)){const d=Math.hypot(s.x-p[0],s.z-p[2]);if(d>200)continue;
   // Au présent, une place sur deux garde son épave ; jamais posée sur le joueur.
   if(!past()&&s.r>.5)continue;const c=kept.get(s.key)||{...s,y:ground(s.x,s.z)};if(!kept.has(s.key)&&d<4||!free(c))continue;c.d=d;out.push(c);}
  out.sort((a,b)=>a.d-b.d);E.wrecks=out.slice(0,70);
  for(const c of E.wrecks){if(!c.tag){const h=M.hash(c.key+'p'),dead=!past(),f=[Math.sin(c.h),-Math.cos(c.h)],a=ground(c.x+f[0]*1.4,c.z+f[1]*1.4),b=ground(c.x-f[0]*1.4,c.z-f[1]*1.4),tilt=Math.max(-.35,Math.min(.35,Math.atan2(a-b,2.8)));c.y=(a+b)/2;
    const list=V.pose({id:c.id,pos:[c.x,c.y-(dead?.10+.10*h:0),c.z],h:c.h+(dead?(h-.5)*.35:0),tilt:tilt+(dead?(h-.5)*.07:0),roll:0,steer:dead?h-.5:0}),tint=dead?M.RUST[Math.floor(h*3)]:M.PAINT[Math.floor(h*6)];list[0].tint=tint;
    c.tag={list:dead?list.filter((q,i)=>!i||M.hash(c.key+'r'+i)<.45):list,keep:false,frame:-1,ok:false};}
   world.colliders.push(box(c));}
  if(past()){E.debris=[];return;}const old=new Map(E.debris.map(c=>[c.key,c]));
  E.debris=near(p,110).flatMap(M.rubble).filter(c=>Math.hypot(c.x-p[0],c.z-p[2])<110).slice(0,160).map(c=>{if(old.has(c.key))return old.get(c.key);const list=[];for(let i=0;i<c.n;i++){const h=k=>M.hash(c.key+i+k),x=c.x+(h('x')-.5)*1.5,z=c.z+(h('z')-.5)*1.5,s=.06+.17*h('s')**3;list.push({asset:h('a')<.6?'boulder_flat':'boulder',pos:[x,ground(x,z)-.03,z],rotY:h('r')*6.283,scale:[s,s*(.6+.5*h('y')),s],tint:h('t')<.3?[.72,.56,.48]:[.80,.86,.92]});}return{...c,y:list[0].pos[1],tag:{list,keep:false,frame:-1,ok:false}};});}
 /* Circulation du souvenir : file de droite, sens réels, arrêt devant le joueur ou la voiture qui précède. */
 function drive(dt,p){const g=E.graph;for(const c of E.traffic.slice()){const at=c.road.at||=M.measure(c.road.path),L=at.at(-1),s=c.dir>0?c.s:L-c.s,q=M.along(c.road.path,at,s,M.lane(c.road,c.dir)),h=q.h+(c.dir>0?0:Math.PI),f=[Math.sin(h),-Math.cos(h)];
   const ahead=(x,z,l)=>{const u=(x-c.x)*f[0]+(z-c.z)*f[1],v=Math.abs((x-c.x)*f[1]-(z-c.z)*f[0]);return u>0&&u<l&&v<1.7;};
   const stop=ahead(p[0],p[2],9)||E.walkers.some(n=>ahead(n.pos[0],n.pos[2],6))||E.traffic.some(o=>o!==c&&ahead(o.x,o.z,8.5)&&Math.cos(o.h-h)>.2);
   c.v+=((stop?0:7.5)-c.v)*Math.min(1,dt*(stop?4.5:.8));if(stop&&c.v<.3)c.v=0;c.wait=c.v?0:(c.wait||0)+dt;c.s+=c.v*dt;c.x=q.x;c.z=q.z;c.h=c.h===undefined?h:c.h+V.turn(h-c.h)*Math.min(1,dt*5);c.roll-=c.v*dt/.34;
   const a=ground(c.x+f[0]*1.4,c.z+f[1]*1.4),b=ground(c.x-f[0]*1.4,c.z-f[1]*1.4);c.y=(a+b)/2;c.tilt=Math.max(-.35,Math.min(.35,Math.atan2(a-b,2.8)));
   if(c.s>=L){const n=M.next(g,c,c.key+':'+(c.turns=(c.turns||0)+1));if(n){c.s-=L;c.road=n.road;c.dir=n.dir;}else c.gone=true;}
   if(c.gone||c.wait>25&&Math.hypot(c.x-p[0],c.z-p[2])>40||Math.hypot(c.x-p[0],c.z-p[2])>230){E.traffic.splice(E.traffic.indexOf(c),1);if(c.col)c.col.disabled=true;continue;}
   if(!c.col||!world.colliders.includes(c.col))world.colliders.push(c.col=box(c));else Object.assign(c.col,box(c));}
  if(E.traffic.length<9&&(E.spawn=(E.spawn||0)-dt)<=0){E.spawn=.4;const list=near(p,170).filter(r=>M.passes(r)&&(r.at||=M.measure(r.path)).at(-1)>20),key='auto:'+E.seed++,r=list[Math.floor(M.hash(key)*list.length)];
   if(r){const dir=r.oneway||(M.hash(key+'d')<.5?1:-1),L=r.at.at(-1),s=L*(.15+.6*M.hash(key+'s')),q=M.along(r.path,r.at,dir>0?s:L-s,0),d=Math.hypot(q.x-p[0],q.z-p[2]);if(d>45&&d<190&&!E.traffic.some(o=>Math.hypot(o.x-q.x,o.z-q.z)<14)){const b=M.BODIES[Math.floor(M.hash(key+'b')*2)];E.traffic.push({key,road:r,dir,s,x:q.x,z:q.z,v:5,roll:0,id:b[0],W:b[1],H:b[2],L:b[3],tint:M.PAINT[Math.floor(M.hash(key+'p')*6)]});}}}}
 /* Passants : ils longent la voie, hors de la chaussée, et font demi-tour devant un mur. */
 function walk(dt,p){for(const n of E.walkers.slice()){const d=Math.hypot(n.pos[0]-p[0],n.pos[2]-p[2]),r=n.v104;if(d>110){E.walkers.splice(E.walkers.indexOf(n),1);world.npcs=world.npcs.filter(o=>o!==n);continue;}
   if(d<2.4||mode==='DIALOGUE'){n.moving=false;n.yaw=Math.atan2(p[0]-n.pos[0],-(p[2]-n.pos[2]));continue;}
   const s=r.s+r.dir*1.25*dt,L=r.road.at.at(-1),q=M.along(r.road.path,r.road.at,s,r.off);if(s<=0||s>=L||collidesAt(q.x,q.z,.3,ground(q.x,q.z)+1.65)){r.dir*=-1;r.turns=(r.turns||0)+1;n.moving=false;if(r.turns>6&&d>30)r.road=null;if(!r.road){E.walkers.splice(E.walkers.indexOf(n),1);world.npcs=world.npcs.filter(o=>o!==n);}continue;}
   r.s=s;const x=q.x-n.pos[0],z=q.z-n.pos[2];n.pos=[q.x,ground(q.x,q.z),q.z];if(Math.hypot(x,z)>1e-4)n.yaw=Math.atan2(x,-z);n.moving=true;n.anim=(n.anim||0)+dt;}
  if(E.walkers.length<14&&(E.enter=(E.enter||0)-dt)<=0){E.enter=.25;const list=near(p,75).filter(r=>(r.at||=M.measure(r.path)).at(-1)>12),k=E.seed++,key='pas:'+k,r=list[Math.floor(M.hash(key)*list.length)];
   if(r){const s=r.at.at(-1)*(.1+.8*M.hash(key+'s')),side=M.hash(key+'o')<.5?-1:1,wide=side*(r.width/2+.7),w=M.along(r.path,r.at,s,wide),off=collidesAt(w.x,w.z,.35,ground(w.x,w.z)+1.65)?side*(r.width/2-.55):wide,q=M.along(r.path,r.at,s,off),d=Math.hypot(q.x-p[0],q.z-p[2]),y=ground(q.x,q.z);if(d>9&&d<85&&!collidesAt(q.x,q.z,.35,y+1.65)){const i=PEOPLE.findIndex((_,j)=>!E.walkers.some(n=>n.v104.who===(k+j)%PEOPLE.length)),who=(k+Math.max(0,i))%PEOPLE.length,o=PEOPLE[who],n=addHumanNPC(world,'v104:'+k,o[0],o[1],[q.x,y,q.z],[COLORS.clothBlue,COLORS.clothTan,[.52,.24,.2],[.3,.42,.32]][k%4]);n.v020Static=true;n.v104={who,road:r,s,off,dir:M.hash(key+'d')<.5?-1:1};E.walkers.push(n);}}}}
 function tick(dt){
  if(E.back&&!past())E.back=null; // une autre partie a été chargée : le souvenir est clos.
  const now=past();if(E.world!==world||E.past!==now){clear();E.world=world;E.past=now;if(V060_OSM.before!==now){V060_OSM.before=now;V060_OSM.cells.clear();V060_OSM.at=null;V060_OSM.dirty=true;}}
  Object.assign(V104_LOOK,now?{wear:0,lit:.62}:{wear:1,lit:0});if(!real()||V046.busy)return;const p=state.player.pos;
  if(!E.at||E.records!==world.v046Records||Math.hypot(p[0]-E.at[0],p[2]-E.at[2])>24){E.at=p.slice();settle(p);}
  if(now&&dt>0){dt=Math.min(dt,.1);drive(dt,p);walk(dt,p);}}
 /* Souvenir : aucun adversaire, butin, danger ni porte ; rien ne blesse, rien n'est écrit. */
 function hush(){for(const k of['enemies','loot','hazards','interactables'])if(world[k].length)world[k]=[];inCombat=false;state.player.hp=state.player.maxHp;state.player.rad=0;state.weather.type='clear';state.weather.timer=999;}
 const note=t=>{toast(t);return false;};
 async function enter(){
  if(E.busy||past()||!real()||V046.busy||inCombat||zoneTransitioning||state.player.hp<=0||state.v042?.activeInterior||world.vehicleMode)return note('CONCORDE : souvenir indisponible ici. Il s’ouvre dehors, à pied et au calme.');
  if(saveGame(false)===false)return note('Partie non sauvegardée : le souvenir reste fermé.');
  E.busy=true;const p=state.player.pos.slice(),[lat,lon]=v015GeoUnproject(world.id,p[0],p[2]),R=V042_RUNTIME;
  E.back={state,world,pos:p,yaw:state.player.yaw,lat,lon,active:new Map(R.active),npcs:new Map(R.npcData),site:R.worldId};
  try{const w=v046World(world.id);state=deepClone(state);state.v104Memory=true;state.player.activeCompanion=null;state.worldTime=16.4;state.player.cameraMode='first';R.active.clear();R.npcData.clear();R.nearest=null;hushState();
   if(!await v046Ensure(lat,lon,w,true,{})||!past())throw Error('secteur non chargé');
   state.player.yaw=E.back.yaw;tick(0);updateHUD();updateQuestUI(true);toast('22 octobre 2077. La veille.','good');return true;}
  catch(e){if(E.back&&past())await leave();return note('Souvenir interrompu : '+e.message);}finally{E.busy=false;}}
 const hushState=()=>{state.weather={...(state.weather||{}),type:'clear',timer:999};};
 async function leave(){const b=E.back;if(!b||!past())return false;V046.gate.cancel();
  state=b.state;world=b.world;E.back=null;const R=V042_RUNTIME;R.active.clear();for(const[k,v]of b.active)R.active.set(k,v);R.npcData.clear();for(const[k,v]of b.npcs)R.npcData.set(k,v);R.worldId=b.site;R.nearest=null;
  const ok=await v046Ensure(b.lat,b.lon,world,false,{v046Reposition:true,yaw:b.yaw});if(ok&&state===b.state)state.player.pos=b.pos.slice();tick(0);updateHUD();updateQuestUI(true);if(ok)toast('2297. La rue est la même.');return ok;}

 const draws=collectDraws;collectDraws=function(t){const out=draws(...arguments);if(!real())return out;const p=state.player.pos,put=(c,tag,tint)=>out.push({mesh:'cube',pos:[c.x,c.y+c.H*.45,c.z],scale:[c.W*.9,c.H*.8,c.L*.95],color:tint.map(v=>v*.35),rotY:-c.h,v080:tag});
  for(const c of E.wrecks)if(c.tag)put(c,c.tag,c.tag.list[0].tint);
  for(const c of E.debris)out.push({mesh:'cube',pos:[c.x,c.y+.05,c.z],scale:[.5,.12,.4],color:[.5,.46,.38],rotY:c.r*6,v080:c.tag});
  for(const c of E.traffic){if(c.y===undefined)continue;const list=V.pose({id:c.id,pos:[c.x,c.y,c.z],h:c.h,tilt:c.tilt,roll:-c.roll,steer:0});list[0].tint=c.tint;put(c,{list,keep:false,frame:-1,ok:false},c.tint);}return out;};
 const enemies=updateEnemies;updateEnemies=function(dt){const r=enemies(...arguments);if(!V018.qaFreeze)tick(dt);return r;};
 const select=updateSelectedInteractable;updateSelectedInteractable=function(){if(past()&&!world?.isShelter)hush();return select(...arguments);};
 for(const[get,set]of[[()=>saveGame,f=>saveGame=f],[()=>v035Autosave,f=>v035Autosave=f],[()=>v035WriteEnvelope,f=>v035WriteEnvelope=f],[()=>updateRoux,f=>updateRoux=f],[()=>updateWeather,f=>updateWeather=f],[()=>v042UpdateLayer,f=>v042UpdateLayer=f],[()=>hurtPlayer,f=>hurtPlayer=f],[()=>v020Emit,f=>v020Emit=f]]){const base=get();set(function(){return past()?false:base(...arguments);});}
 const exports_=exportSave;exportSave=function(){return past()?note('Revenez en 2297 pour exporter la partie.'):exports_(...arguments);};
 const load=loadZone;loadZone=function(id){if(past()&&!V015_GEO_MACROS[id])return note('Le souvenir ne garde que les rues.');return load(...arguments);};
 const talk=talkToNPC;talkToNPC=function(id){const n=typeof id==='string'&&id.startsWith('v104:')&&world.npcs.find(o=>o.id===id);if(!n)return talk(...arguments);const o=PEOPLE[n.v104.who];openDialogue(speaker(o[0],o[1].toUpperCase(),o[0].split(' ').map(s=>s[0]).join('')),o[2],[{text:'« Bonne soirée. »',onChoose:closeDialogue}]);};
 const marker=getObjectiveMarker;getObjectiveMarker=function(){return past()?null:marker(...arguments);};
 const quest=updateQuestUI;updateQuestUI=function(){if(!past())return quest(...arguments);$('questTitle').textContent='MÉMOIRE CONCORDE';$('questObjective').textContent='22 octobre 2077, la veille. Retour : Pip-Boy › Carte › Époques.';};
 const hud=updateHUD;updateHUD=function(){const r=hud(...arguments),el=$('weaponHud');if(el&&(past()||el.dataset.v104)){el.style.visibility=past()?'hidden':'';el.dataset.v104=past()?'1':'';}return r;};
 V027_SUBS.map.epoques='ÉPOQUES';
 const map=v027Map;v027Map=function(c){if(V027.sub!=='epoques')return map(...arguments);const on=past(),ok=on||real();c.innerHTML='<div class="p27-long"><p class="p27-kicker">MÉMOIRE CONCORDE</p><h2>'+(on?'22 octobre 2077 — avant':'2297 — après')+'</h2><p>Le réseau CONCORDE a gardé la dernière soirée du pays : mêmes rues, mêmes murs, mais la circulation, les vitrines et les voisins. On n’y prend rien, on n’y change rien.</p>'+(on?v027Button('Revenir en 2297','v104:back'):v027Button('Revoir cette rue avant les sirènes','v104:go','',!ok))+(ok?'':'<p>À ouvrir dehors, sur le territoire.</p>')+'<p><small>Votre partie est sauvegardée à l’entrée et reprise au même endroit. Plans, relief et bâtiments : relevés actuels IGN et OpenStreetMap ; voitures, passants et dégâts sont inventés.</small></p></div>';};
 const dispatch=v027Dispatch;v027Dispatch=function(a){if(a!=='v104:go'&&a!=='v104:back'){if(past()&&a==='save')return note('Un souvenir ne se sauvegarde pas : la partie attend en 2297.');return dispatch(...arguments);}if(!v027CanAct())return false;closePipboy();mode='PLAYING';(a==='v104:go'?enter:leave)();return true;};
 const after=globalThis.v055OrdnanceAfterInit;globalThis.v055OrdnanceAfterInit=function(){after?.();Object.assign(window.__MISTRAL_DEBUG,{v104Info:()=>({past:past(),busy:E.busy,look:{...V104_LOOK},parked:E.wrecks.map(c=>[c.key,+c.x.toFixed(2),+c.z.toFixed(2)]),traffic:E.traffic.map(c=>[c.key,c.x,c.z,c.v]),walkers:E.walkers.map(n=>[n.name,...n.pos]),roads:E.roads.length}),v104Enter:enter,v104Leave:leave,v104Tick:tick});};
}
