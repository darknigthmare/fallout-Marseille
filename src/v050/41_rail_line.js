/* La Ceinture (bible §20, Aiguilleurs du Réseau) : une ligne de secours entre la gare d'instance d'Aubagne
   et le Quai Zéro, salle inventée. Aucun tracé, tunnel ni quai réel n'est décrit ici. */
const MistralRail=(()=>{
 const WORKS=[
  {name:'Dégager la voie',cost:null,done:'La voie est libre. Sous les caisses, quelqu’un avait posé un écriteau : « provisoire ». La date a disparu.'},
  {name:'Remettre l’aiguille en état',cost:{scrap:4},done:'Le contrepoids retombe dans l’axe, la lanterne tourne au blanc. Sur le levier, une main a gravé : « tirer, pas prier ».'},
  {name:'Réveiller l’autorail',cost:{scrap:2,circuitry:2},done:'Le moteur tousse, réfléchit, puis tourne. Les plafonniers s’allument l’un après l’autre.'}];
 const VOICES=[
  {who:'L’Horloge',role:'IA DE RÉGULATION',line:'« Retard constaté : deux cent treize ans. Je propose de le résorber. Portes fermées à la seconde, départ à la seconde. L’hésitation d’un voyageur coûte onze minutes à tous les autres. »',cede:'« J’accepte une poignée rouge sur le quai. Tirée, elle suspend l’heure. Je consignerai le motif. Motif accepté le plus long : “j’arrive”. »'},
  {who:'Odile Ferrand',role:'MÉCANICIENNE DE LIGNE',line:'« Un train vide à l’heure, c’est une horloge avec des roues. Moi j’attends les gens. Ma grand-mère a raté celui de l’évacuation à cause d’un lacet. »',cede:'« Bon. On affiche une heure, et on la tient quand personne ne court. Mais si quelqu’un court, on le regarde courir, et on attend. »'}];
 // attente : secondes à quai avant de repartir sans vous ; null, le train attend.
 const LAWS=[
  {id:'horloge',name:'L’horaire d’abord',wait:14,rep:['continuite',3],after:'L’autorail part à l’heure, avec ou sans vous. Des barrières tiennent le bord du quai et les horaires sont affichés.'},
  {id:'quai',name:'Les voyageurs d’abord',wait:null,rep:['rails',3],after:'L’autorail attend qu’on soit monté. Le quai s’est rempli de bancs, de bagages et de gens qui ont enfin le temps.'},
  {id:'commun',name:'L’heure et la poignée rouge',wait:45,rep:null,after:'L’heure est affichée, l’attente aussi : quarante-cinq secondes. Sur le quai, il y a des horaires et des bancs.'}];
 const FATES={arret:'Trois personnes sont montées en pleine voie. L’Horloge a noté : « arrêt non prévu, voyageurs non prévus, bruit de remerciement ».',passe:'L’autorail n’a pas ralenti. Trois personnes se sont écartées à temps. Elles attendent maintenant sur le quai d’Aubagne.'};
 const own=(o,k)=>Object.hasOwn(o,k),ENDS=['aubagnegare','quai_zero'],fresh=()=>({schema:1,works:[],fate:null,run:false,at:ENDS[0],heard:[],law:null}),pick=(v,n)=>Array.from({length:n},(_,i)=>i).filter(i=>Array.isArray(v)&&v.includes(i));
 function migrate(raw){const out=fresh(),r=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};out.works=pick(r.works,3);if(out.works.length<3)return out;out.fate=own(FATES,r.fate)?r.fate:null;if(!out.fate||r.run!==true)return out;out.run=true;out.at=ENDS.includes(r.at)?r.at:ENDS[1];out.heard=pick(r.heard,2);if([0,1].includes(r.law)||r.law===2&&out.heard.length===2)out.law=r.law;return out;}
 const ready=s=>s.works.length===3;
 const work=(s,i)=>[0,1,2].includes(i)&&!s.works.includes(i)&&(i<2||s.works.length===2)?{...s,works:[...s.works,i].sort()}:s;
 const meet=(s,f)=>ready(s)&&!s.fate&&own(FATES,f)?{...s,fate:f}:s;
 const arrive=(s,zone)=>ready(s)&&s.fate&&ENDS.includes(zone)&&(!s.run||s.at!==zone)?{...s,run:true,at:zone}:s;
 const hear=(s,i)=>s.run&&s.law===null&&[0,1].includes(i)&&!s.heard.includes(i)?{...s,heard:[...s.heard,i].sort()}:s;
 const settle=(s,i)=>s.run&&s.law===null&&([0,1].includes(i)||i===2&&s.heard.length===2)?{...s,law:i}:s;
 /* Freinage régulier : distance restante au bout de t secondes, et vitesse. */
 const glide=(D,a,t)=>{const T=Math.sqrt(2*D/a),k=Math.max(0,T-t);return{d:a*k*k/2,v:a*k,over:t>=T};};
 /* Service affiché : [distance à l'arrêt, vitesse, à quai ?] ; d est infinie quand le train est loin. */
 function service(wait,D,t,gone=26,a=1.1){const T=Math.sqrt(2*D/a);if(t<T){const g=glide(D,a,t);return{d:g.d,v:g.v,stop:false};}if(wait===null)return{d:0,v:0,stop:true};const u=(t-T)%(wait+gone+2*T);if(u<wait)return{d:0,v:0,stop:true,left:wait-u};const w=u-wait;if(w<T)return{d:a*w*w/2,v:a*w,stop:false};if(w<T+gone)return{d:Infinity,v:0,stop:false};const g=glide(D,a,w-T-gone);return{d:g.d,v:g.v,stop:false};}
 return{WORKS,VOICES,LAWS,FATES,ENDS,fresh,migrate,ready,work,meet,arrive,hear,settle,glide,service};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralRail;

/* Plafonniers de l'autorail quand on est à bord : le rendu les ajoute à ses lampes. */
const V103={cabin:null,lamps(cam,exposure){const c=this.cabin?.();return c?[-5.4,-1.75,.65,5.4].map(o=>({p:[c[0]-cam[0],c[1]+2.9-cam[1],c[2]+o-cam[2]],r:7,c:[1,.80,.52].map(v=>v*V103.power/exposure)})):[];},power:2.5};

if(typeof window!=='undefined'&&typeof baseState==='function'){
 const M=MistralRail,K=MistralBibleKit,S=()=>state.v103Rail,QUAI='quai_zero',GARE='aubagnegare',Q=Math.PI/2;
 // x : axe de la voie ; stop : arrêt ; dir : côté par où le train s'en va ; y : hauteur du rail ; way : distance roulée avant de disparaître.
 const LINE={[GARE]:{x:-11.9,y:.34,stop:36,dir:-1,way:142,edge:-14.4,off:[-15.2,.3,32.7]},[QUAI]:{x:6,y:-1.02,stop:0,dir:1,way:64,edge:3.7,off:[2.7,0,3.3]}};
 if(!ALL_ZONE_IDS.includes(QUAI))ALL_ZONE_IDS.push(QUAI);
 const base=baseState;baseState=function(...a){const s=base(...a);s.v103Rail=M.fresh();return s;};
 const migration=migrateState;migrateState=function(input={}){const s=migration(input);s.v103Rail=M.migrate(input.v103Rail);return s;};state=migrateState(state);if(world&&typeof v049Own==='function')v049Own(world);
 const name=v018ZoneName;v018ZoneName=function(id){return id===QUAI?'Quai Zéro':name(id);};
 const region=worldRegionLabel;worldRegionLabel=function(id){return id===QUAI?'SAINT-CHARLES · SOUS LES VOIES':region(id);};
 const unlocked=isZoneUnlocked;isZoneUnlocked=function(id){return id===QUAI?unlocked('saintcharles')||!!S()?.run:unlocked(id);};
 V103.cabin=()=>{const L=line();return riding()&&L?[L.x,L.y,L.stop+L.dir*R.ride.d]:null;};
 const act=next=>next!==S()&&(state.v103Rail=next,true),leave={text:'Descendre de la conversation.',onChoose:closeDialogue},line=()=>LINE[world?.id]||null,here=()=>world?.v103;
 const R={ride:null,world:null,t:0,d:Infinity,v:0,stop:false};
 const riding=()=>!!R.ride&&R.ride.owner===state;

 /* ---- Décor ---- */
 const rails=(w,x,y,z0,z1)=>{const n=Math.ceil((z1-z0)/6),k=(z1-z0)/n,at=w.staticDraws.length;for(let i=0;i<n;i++)addBox(w,[x,y+.09,z0+(i+.5)*k],[3.2,.18,k],COLORS.darkMetal);v080Tag(w,at,Array.from({length:n},(_,i)=>v080At(x,y,z0+(i+.5)*k,0,0,0,0,'r_voie',[1,1,k/6])));};
 const prop=(w,asset,x,y,z,turn,size,k=1,solid=true)=>{const at=w.staticDraws.length;addBox(w,[x,y+size[1]/2,z],size,COLORS.ochre,turn);v080Tag(w,at,[v080At(x,y,z,turn,0,0,0,asset,k,Math.PI)]);if(solid){const c=Math.abs(Math.cos(turn)),n=Math.abs(Math.sin(turn));addCollider(w,x,z,size[0]*c+size[2]*n,size[0]*n+size[2]*c,{minY:y,maxY:y+size[1]});}};
 const person=(w,id,who,role,at,color,yaw=0)=>addHumanNPC(w,'v103:'+id,who,role,at,color,{dialogue:'v103:'+id,yaw});
 const FAMILY=[['amar-a','Lucette Amar','VOYAGEUSE',[.56,.34,.28]],['amar-b','Kader Amar','VOYAGEUR',[.28,.36,.42]],['amar-c','Mamie Fernande','VOYAGEUSE',[.42,.38,.48]]];

 function gare(w){const L=LINE[GARE],X=L.x,W=2.2,low=d=>Math.abs(d.pos[0]-X)<W&&Math.max(...d.scale)<6&&d.pos[1]<3;
  const kept=[...w.interactables.map(i=>i.pos)];const cut=new Set();w.staticDraws=w.staticDraws.filter(d=>{if(!low(d)||kept.some(p=>Math.hypot(p[0]-d.pos[0],p[2]-d.pos[2])<2))return true;cut.add(d.v080);return false;}).filter(d=>!d.v080||!cut.has(d.v080));
  w.colliders=w.colliders.filter(c=>!((c.minX+c.maxX)/2>X-W&&(c.minX+c.maxX)/2<X+W&&c.maxX-c.minX<6&&c.maxZ-c.minZ<6));
  // La passerelle était un bloc plein : un tablier sur piles laisse passer les gens et le train.
  const deck=w.staticDraws.find(d=>d.scale[0]===72&&d.scale[2]===11&&d.scale[1]>4);if(deck){deck.scale=[72,.5,11];deck.pos=[0,4.71,-5];for(const x of[-34,-24,-7,7,24,34])for(const z of[-8.6,-1.4]){addBox(w,[x,2.25,z],[.55,4.5,.55],COLORS.concrete);addCollider(w,x,z,.6,.6,{minY:0,maxY:4.4});}for(const z of[-8.6,-1.4])addBox(w,[0,4.32,z],[70,.34,.4],COLORS.darkMetal);
   for(const[z,a,b]of[[-10.4,-36,26],[.4,-26,36]]){for(const y of[5.5,6])addBox(w,[(a+b)/2,y,z],[b-a,.06,.06],COLORS.darkMetal);for(let x=a;x<=b;x+=2.48)addBox(w,[x,5.5,z],[.06,1.05,.06],COLORS.darkMetal);}}
  // Sous le tablier, le sol redevient accessible ; sur les quais, on marche sur la dalle et non dedans.
  const span=w.floorZones.find(f=>f.id==='footbridge');if(span)span.priority=1;for(const[a,b]of[[-36,-22],[-14,14],[22,36]])addFloorZone(w,(a+b)/2,-5,b-a,11,0,{priority:1,id:'v103:sous-pont'});for(const x of[-18,18])addFloorZone(w,x,-8,8,205,.3,{priority:1,id:'v103:quai'});for(const n of w.npcs)if(!n.pos[1]&&Math.abs(Math.abs(n.pos[0])-18)<4&&Math.abs(n.pos[2]+8)<102)n.pos[1]=.3;
  rails(w,X,.06,-126,50);prop(w,'r_heurtoir',X,0,49.2,Math.PI,[2.8,1.5,1.4]);
  // Bouche de tunnel, décor d'instance.
  const stone=COLORS.limestone2;for(const e of[-1,1]){addBox(w,[X+e*3.7,2.7,-114],[2.6,5.4,20],stone);addBox(w,[X+e*2.45,2.5,-103.7],[.5,5,.7],COLORS.concrete);addCollider(w,X+e*3.7,-114,2.6,20,{minY:0,maxY:6});}addBox(w,[X,5.75,-114],[10,1.5,20],stone);addBox(w,[X,5.2,-103.7],[5.4,.6,.7],COLORS.concrete);addBox(w,[X,6.7,-104],[11,.4,1.4],COLORS.concrete);addBox(w,[X,2.5,-123.6],[5,5,.3],[.01,.01,.01]).matiere='smooth';addCollider(w,X,-107,5,1,{id:'v103:tunnel',minY:0,maxY:5});
  for(const[x,z,k]of[[-20,-109,5],[-4,-110,5.4],[-24,-104,3.4],[.5,-105,3.6]]){const at=w.staticDraws.length;addPart(w,'sphere',[x,k*.3,z],[k,k*.8,k],COLORS.limestone);v080Tag(w,at,[v080At(x,-.6,z,x,0,0,0,'boulder',k*.62)]);addCollider(w,x,z,k*1.1,k,{minY:0,maxY:k*.6});}
  prop(w,'r_levier',X-2.9,0,58-12.6,Q,[.9,1.7,.8]);addRailSignalProp(w,X+2.6,0,24,0,.7);addBenchProp(w,-18.6,.3,37,Q,1);addBenchProp(w,-18.6,.3,31,Q,1);
  const h=w.v103={wreck:[X,0,-24]};if(!S().works.includes(0))scrap(w);
  addInteract(w,'v103:work:0',[X-1.2,1,-24],'Dégager la voie',()=>repair(0),{radius:3.6,kind:'object',priority:.8,condition:()=>!S().works.includes(0)});
  addInteract(w,'v103:work:1',[X-2.9,1.1,45.4],'Remettre l’aiguille en état',()=>repair(1),{radius:2.6,kind:'object',priority:.8,condition:()=>!S().works.includes(1)});
  const fate=S().fate;h.family=FAMILY.map(([id,who,role,c],i)=>person(w,id,who,role,fate==='passe'?[-17.4,.3,34.4+i*1.3]:[X+(i-1)*.8,0,-88-i*.7],c,fate==='passe'?Q:0));if(fate==='arret')h.family.forEach(hide);
  boarding(w);}
 function scrap(w){const at=w.staticDraws.length,X=LINE[GARE].x;const put=(asset,dx,y,z,r,k,size)=>{const a=w.staticDraws.length;addBox(w,[X+dx,y+size[1]/2,z],size,COLORS.ochre,r);v080Tag(w,a,[v080At(X+dx,y,z,r,0,0,0,asset,k)]);};put('log',.2,.24,-24,.5,1.2,[3.4,.6,.6]);put('crate',-.7,.2,-25.4,.4,1.2,[1,.8,.8]);put('crate',.7,.2,-22.8,1.1,1.2,[1,.8,.8]);put('trashbag',.1,.2,-26.4,0,1.3,[.9,.7,.8]);put('tyre',-.2,.5,-22.4,.3,1.2,[.7,.7,.3]);w.v103.junk=w.staticDraws.slice(at);w.v103.jam=addCollider(w,X,-24.4,3,5,{id:'v103:jam',minY:0,maxY:1.6});}
 function quai(){const w=createWorld(QUAI,'Saint-Charles · Quai Zéro','SOUS LES VOIES',{indoor:true,daylight:.78,fog:[.30,.33,.32],wind:.05}),tile=[.52,.51,.46],wall=[.72,.70,.63],pit=-1.30;w.bounds=[-14.2,14.2,-39.5,39.5];w.spawn=[-9,1.65,31];w.spawnYaw=.5;w.v103={};
  // Quais, fosse et tunnel.
  addBox(w,[-5.4,-.8,0],[19.2,1.6,84],[.34,.34,.32]).matiere='concrete';addBox(w,[11.4,-.8,0],[7.2,1.6,84],[.34,.34,.32]).matiere='concrete';addBox(w,[6,pit-.1,16],[3.7,.2,116],[.16,.15,.14]).matiere='concrete';for(const[x,e]of[[4.02,1],[7.98,-1]]){addBox(w,[x+e*-.12,.012,0],[.46,.03,84],[.80,.78,.70]);addBox(w,[x-e*.62,.012,0],[.16,.02,84],[.74,.56,.14]);}
  rails(w,6,pit,-39,74);prop(w,'r_heurtoir',6,pit,-37.2,0,[2.8,1.5,1.4],1,false);
  for(const e of[-1,1]){addBox(w,[e*15.25,1.6,0],[.5,3.2,84],wall);addBox(w,[e*14.96,.62,0],[.08,1.24,84],[.13,.27,.28]).matiere='plaster';addBox(w,[e*14.94,1.28,0],[.1,.09,84],[.70,.44,.12]);addBox(w,[e*14.90,3.12,0],[.34,.22,84],[.42,.41,.38]);addCollider(w,e*15.2,0,.8,84,{minY:-2,maxY:9});}
  const V=w.staticDraws.length;for(let k=0;k<14;k++)addBox(w,[0,8.7,-39+k*6],[29,.2,6],[.6,.58,.52]);v080Tag(w,V,Array.from({length:14},(_,k)=>v080At(0,3.1,-39+k*6,0,0,0,0,'r_voute',1)));
  addBox(w,[0,3.6,-42.2],[31,10.4,.4],wall);addCollider(w,0,-42,31,1,{minY:-2,maxY:9});
  addBox(w,[-5.6,3.6,42.2],[19,10.4,.4],wall);addBox(w,[11.8,3.6,42.2],[7.4,10.4,.4],wall);addBox(w,[6,6.2,42.2],[4.4,5.2,.4],wall);for(const e of[-1,1]){addBox(w,[6+e*2.3,.9,42],[.6,5.6,1],[.42,.41,.38]);addBox(w,[6+e*2.35,1,59],[.4,5.4,33],[.10,.10,.10]);}addBox(w,[6,3.75,42],[5.2,.6,1],[.42,.41,.38]);addBox(w,[6,3.8,59],[4.6,.4,33],[.10,.10,.10]);addBox(w,[6,1,75.4],[4.6,5.4,.3],[.01,.01,.01]).matiere='smooth';addCollider(w,0,42,31,1,{minY:-2,maxY:9});
  addCollider(w,6,0,4.1,84,{id:'v103:fosse',minY:-2,maxY:3});
  // Garde-corps le long de la fosse, sauf devant les portes de l'autorail.
  for(let z=-36;z<=36;z+=4)if(Math.abs(z)>9){for(const x of[3.55,8.45]){addPart(w,'cylinder',[x,.5,z],[.09,1,.09],COLORS.darkMetal);if(Math.abs(z+4)>9&&z<36)for(const y of[.5,.92])addBox(w,[x,y,z+2],[.035,.035,4],[.62,.44,.14]);}}
  for(let k=0;k<7;k++)for(const x of[-5.2,5.2]){const z=-36+k*12;addPart(w,'cylinder',[x,7.5,z],[.03,1.1,.03],[.12,.11,.10]);addPart(w,'cylinder',[x,6.98,z],[.34,.12,.34],[.16,.24,.22]);addPart(w,'sphere',[x,6.76,z],[.42,.42,.42],[1,.86,.58],0,{emissive:1.7});}
  for(const e of[-1,1])for(let k=0;k<6;k++){const z=-33+k*13;addBox(w,[e*14.86,2.36,z],[.1,.12,1.5],[1,.88,.62],0,{emissive:1.1});addBox(w,[e*14.88,2.48,z],[.18,.08,1.7],COLORS.darkMetal);}
  // L'Horloge et sa salle.
  const at=w.staticDraws.length;addPart(w,'cylinder',[0,5.35,-41.7],[4.2,.4,4.2],COLORS.white);v080Tag(w,at,[v080At(0,5.35,-41.95,0,0,0,0,'r_horloge',1,Math.PI)]);
  prop(w,'n_pupitre',0,0,-38.4,0,[.8,1.3,.6]);prop(w,'r_guichet',-9.6,0,-21,Q,[3.2,2.9,1.5]);prop(w,'f_aiguilleurs',-14.7,.2,-8,Q,[1.2,3.8,.1],.8,false);prop(w,'f_aiguilleurs',-14.7,.2,8,Q,[1.2,3.8,.1],.8,false);prop(w,'f_aiguilleurs',14.7,.2,0,-Q,[1.2,3.8,.1],.8,false);
  prop(w,'bagages',-3.4,0,-27,.3,[3,1.6,1.1]);prop(w,'charrette',11.6,0,20,.2,[2.6,1.4,1.4]);prop(w,'kiosque',-8.4,0,14,Q,[2.6,2.8,2]);prop(w,'payphone',-14.2,0,-15,Q,[.9,2.1,.7]);prop(w,'cabinet',-14.3,0,-28,Q,[1.2,2.1,.6]);prop(w,'r_levier',11.4,0,-30,-Q,[.9,1.7,.8]);prop(w,'toolchest',13.4,0,-26,-Q,[.9,.9,.6],1.2);prop(w,'palette',11.8,0,-18,.1,[2.4,.2,1.2]);prop(w,'sacs',11.8,.18,-18,.3,[1.4,.6,.9],1,false);prop(w,'barrel',13.3,0,-13,0,[.6,.9,.6]);prop(w,'g_incendie',-14.75,0,22,Q,[1.5,1.9,.3],1,false);prop(w,'g_service',-14.75,1.15,1,Q,[2.8,1.6,.12],1,false);
  for(const z of[-10,-2,24])addBenchProp(w,-13.6,0,z,Q,1);for(const z of[-6,6,12])addBenchProp(w,13.6,0,z,-Q,1);
  person(w,'odile','Odile Ferrand','MÉCANICIENNE DE LIGNE',[-2.4,0,-9],[.24,.34,.40],Q);
  addInteract(w,'v103:horloge',[0,1.3,-37.6],'Parler à L’Horloge',()=>talk(0),{radius:3,kind:'object',priority:.8});
  addInteract(w,'v103:out',[-13.6,1.2,31],'Remonter dans la gare haute',()=>{if(!K.ready())return;if(!unlocked('saintcharles')){toast('L’escalier est barré : la gare haute n’est pas encore ouverte. Le train, lui, repart vers Aubagne.','bad');return;}pass('saintcharles','v103:door');},{radius:2.8,kind:'door',priority:.6});addBox(w,[-14.85,1.3,31],[.2,2.6,2.2],[.26,.20,.13]);addBox(w,[-14.8,2.72,31],[.3,.24,2.6],[.42,.41,.38]);
  if(S().fate==='arret')FAMILY.forEach(([id,who,role,c],i)=>person(w,id,who,role,[-11.6,0,-1.2+i*1.5],c,-Q));
  furnish(w);boarding(w);if(typeof v049Own==='function')v049Own(w);if(typeof v049BindBodies==='function')v049BindBodies(w,true);return w;}
 /* Le règlement choisi se voit sur le quai : barrières et horaires, bancs et voyageurs, ou les deux. */
 function furnish(w){const id=M.LAWS[S().law]?.id;if(!id||w.v103.law)return;w.v103.law=id;
  if(id!=='quai'){for(const z of[-11,11])prop(w,'panneau',.6,0,z,Q,[2.6,2.2,.6],.8);for(const z of[-14,-18,14,18])prop(w,'barrier',2.4,0,z,Q,[1.8,.9,.5],1.1);}
  if(id!=='horloge'){for(const z of[-5,5])addBenchProp(w,-6.4,0,z,Q,1);prop(w,'cafe_table',-7.6,0,0,.4,[.8,.6,.8],1.1);prop(w,'teaset',-7.6,.62,0,1,[.4,.2,.3],.8,false);prop(w,'bagages',-5.6,0,9,.8,[2.4,1.4,1],.8);[['Basile Orsini','VOYAGEUR',[-5,0,-4],[.46,.36,.26]],['Nour Escartefigue','VOYAGEUSE',[-4.8,0,4.4],[.34,.42,.34]],['Achille Pons','VOYAGEUR',[-6.4,0,1.6],[.38,.30,.40]]].forEach(([who,role,p,c],i)=>person(w,'quai-'+i,who,role,p,c,Q));}}
 function boarding(w){const L=LINE[w.id];addInteract(w,'v103:train',[L.edge,1.3,L.stop-3.3*(w.id===GARE?1:-1)],'Monter dans l’autorail',train,{radius:3.1,kind:'door',priority:.9,condition:()=>!riding()&&R.world===world&&R.stop});w.v103.solid=addCollider(w,L.x,L.stop,2.9,15.4,{id:'v103:autorail',minY:-2,maxY:4});(w.ambient??=[]).push({type:'v103',base:[L.x,0,L.stop]});}
 const hide=n=>{n.pos=[n.pos[0],-60,n.pos[2]];n.v103Away=true;};
 // La plateforme de fret tombait sous la passerelle, son escalier partait du tablier.
 const loop=cohesionVerticalLoop;cohesionVerticalLoop=function(w,anchor,...r){return loop(w,w.id===GARE?{...anchor,pos:[anchor.pos[0],anchor.pos[1],anchor.pos[2]-20]}:anchor,...r);};
 const builder=buildWorld;buildWorld=function(id){if(id===QUAI)return quai();const w=builder(...arguments);if(!w||w.geoMacro||w.isShelter||V046?.lab||w.v103)return w;if(id===GARE)gare(w);
  if(id==='saintcharles'){const pos=K.place(w,'v103:quai',null,9,3);if(pos){const[x,y,z]=pos;prop(w,'r_descente',x,y,z,0,[2.6,3.2,2.6]);addInteract(w,'v103:door',[x,y+1.2,z+1.6],'Descendre au Quai Zéro',()=>{if(K.ready())pass(QUAI);},{radius:2.6,kind:'door',priority:.6});}}return w;};
 const pass=(id,at)=>{closeDialogue();loadZone(id,{force:true,silent:true,noTravel:true});if(world?.id!==id)return;const it=at&&world.interactables.find(i=>i.id===at);if(it){state.player.pos=[it.pos[0],it.pos[1]-1.2+playerEyeHeight(),it.pos[2]+1.6];saveGame(false);}toast(v018ZoneName(id));};

 /* ---- Travaux ---- */
 function repair(i){if(!K.ready()||S().works.includes(i))return;const q=M.WORKS[i],who=speaker('La Ceinture','LIGNE DE SECOURS','LC');if(i===2&&S().works.length<2)return openDialogue(who,'L’autorail dort sur la voie 1. Rien ne sert de le réveiller tant que la voie est encombrée et l’aiguille bloquée. Restent : '+[0,1].filter(k=>!S().works.includes(k)).map(k=>M.WORKS[k].name.toLowerCase()).join(', ')+'.',[leave]);
  openDialogue(who,['Des caisses, un tronc, un pneu : on a barré la voie, puis oublié pourquoi. Rien de lourd à deux bras.','Le levier d’aiguille est grippé. Il faut refaire la tringle et graisser le contrepoids.','Rame 13, « La Ceinture ». Batteries mortes, tableau de bord pillé. Le reste a l’air d’attendre.'][i],[{text:q.name+(q.cost?' ('+K.cost(q.cost)+')':'')+'.',condition:()=>K.has(q.cost),lockText:'Il faut : '+K.cost(q.cost)+'.',onChoose:()=>{if(!K.atomic(()=>{if(!act(M.work(S(),i))||q.cost&&!K.pays(q.cost))return false;gainXP(60,q.name);}))return closeDialogue();effect(i);updateHUD();updateQuestUI(false);openDialogue(who,q.done,[leave]);}},{text:'Plus tard.',onChoose:closeDialogue}]);}
 function effect(i){const h=here();if(i===0&&h?.junk){const gone=new Set(h.junk);world.staticDraws=world.staticDraws.filter(d=>!gone.has(d));h.jam.disabled=true;h.junk=null;audio.noise(.4,.14,180);}else if(i===1)audio.tone(190,.3,'square',.05,0);else{audio.tone(70,1.2,'sawtooth',.07,0);audio.noise(.8,.10,90);}}
 function train(){if(!K.ready()||riding()||!R.stop)return;if(!M.ready(S()))return repair(2);mount();}

 /* ---- Service et trajet ---- */
 const law=()=>M.LAWS[S().law],a0=1.1;
 function mount(){R.ride={owner:state,from:world.id,zone:world.id,phase:'out',d:0,v:0,x:0,z:0,brake:false,view:state.player.cameraMode,said:0,clack:0};state.player.cameraMode='first';state.player.yaw=LINE[world.id].dir<0?0:Math.PI;state.player.crouched=false;audio.tone(330,.5,'triangle',.06,0);audio.noise(.3,.10,200);toast('Marcher dans le couloir : touches de déplacement. L’autorail s’arrête seul au terminus.');sync();}
 function off(){const r=R.ride;if(!r)return;R.ride=null;if(r.owner===state){state.player.cameraMode=r.view;const L=line();if(L){state.player.pos=[L.off[0],L.off[1]+playerEyeHeight(),L.off[2]];state.player.yaw=-Q;}}updateHUD();}
 const spot=()=>{const L=line(),r=R.ride;return[L.x+r.x,L.y+1.065+playerEyeHeight(),L.stop+L.dir*r.d+r.z];};
 function ride(dt){const r=R.ride,L=line(),p=state.player;if(!L||p.hp<=0||r.owner!==state)return off();
  if(r.phase==='out'){const event=world.id===GARE&&!S().fate,z=L.stop+L.dir*r.d;
   if(r.brake){r.v=Math.max(0,r.v-2.9*dt);if(!r.v&&!r.held){r.held=true;aboard();}if(r.held&&S().fate)r.brake=false;}
   else r.v=Math.min(event&&z<10?12:16,r.v+a0*dt);
   r.d+=r.v*dt;if(event&&!r.brake){if(z<6&&r.said<1){r.said=1;audio.tone(520,.6,'square',.05,0);subtitle('Odile Ferrand, à la radio','« Il y a du monde sur la voie ! La poignée rouge ! »',4200);}if(z<4&&z>-48)r.can=true;if(z<=-48){r.can=false;r.met=true;audio.tone(440,1.1,'square',.09,0);fate('passe');subtitle('L’Horloge','« Voie libérée. Retard évité : quarante secondes. »',3600);}}
   if(r.d>=L.way-8){r.phase='load';const to=world.id===GARE?QUAI:GARE,q=LINE[to];loadZone(to,{force:true,silent:true,spawn:[q.off[0],q.off[1]+1.65,q.off[2]],yaw:p.yaw});}}
  else if(r.phase==='load'){if(world.id!==r.from&&!zoneTransitioning){r.phase='in';r.zone=world.id;r.t=0;r.d=L.way;p.cameraMode='first';}else return;}
  if(r.phase==='in'){r.t+=dt;const g=M.glide(L.way,a0,r.t);r.d=g.d;r.v=g.v;if(g.over)return terminus();}
  Object.assign(R,{d:r.d,v:r.v,stop:false,world});p.pos=spot();if((r.clack-=r.v*dt)<=0){r.clack=6;audio.noise(.05,.05,240);}if((r.hum=(r.hum||0)-dt)<=0){r.hum=.4;audio.noise(.42,.020,60+r.v*9);}}
 function terminus(){const first=!S().run;K.atomic(()=>{if(!act(M.arrive(S(),world.id)))return false;if(first){gainXP(180,'La Ceinture roule');K.gives({caps:60});}});R.t=Math.sqrt(2*line().way/a0);R.d=0;R.v=0;R.stop=true;off();audio.noise(.5,.10,160);audio.tone(660,.4,'triangle',.05,0);toast(v018ZoneName(world.id)+(first?' : premier train depuis longtemps.':' : terminus.'),'good');if(first)achievement('v103-ceinture','La Ceinture roule');updateQuestUI(false);}
 function fate(f){if(!K.atomic(()=>act(M.meet(S(),f))))return;const h=here();if(f==='passe')h.family.forEach((n,i)=>{n.pos=[LINE[GARE].x-3.6,.3,-86-i*1.4];n.yaw=Q;});else h.family.forEach(hide);updateQuestUI(false);}
 function aboard(){const who=speaker('Lucette Amar','VOYAGEUSE NON PRÉVUE','LA');openDialogue(who,'« On marchait vers Marseille. Les rails, c’est ce qui va tout droit. On ne savait pas qu’il y avait encore un train dessus. Vous non plus, j’ai l’impression. »',[{text:'« Montez. »',onChoose:()=>{fate('arret');closeDialogue();}}]);}
 function sync(){if(R.world!==world){Object.assign(R,{world,t:0,d:Infinity,v:0,stop:false});}}
 function tick(dt){if(!line()||!here()){if(riding()&&R.ride.phase!=='load')off();return;}sync();if(R.ride&&(!riding()||R.ride.phase!=='load'&&R.ride.zone!==world.id))R.ride=null;if(riding()){ride(dt);if(riding())return body();}
  const s=S(),L=line(),l=law();if(!l){const at=s.run?s.at:GARE;Object.assign(R,at===world.id?{d:0,v:0,stop:true}:{d:Infinity,v:0,stop:false});}
  else{const old=R.stop;R.t+=dt;const q=M.service(l.wait,L.way,R.t);Object.assign(R,{d:q.d,v:q.v,stop:q.stop});if(old&&!q.stop){audio.tone(330,.5,'triangle',.05,0);if(dist2(state.player.pos,[L.x,0,L.stop])<16)toast('L’autorail part.');}if(q.v>1&&dist2(state.player.pos,[L.x,0,L.stop+L.dir*q.d])<34&&(R.hum=(R.hum||0)-dt)<=0){R.hum=.4;audio.noise(.42,.03,60+q.v*8);}}
  body();const c=here().solid,p=state.player.pos;if(!c.disabled&&p[0]>c.minX-.4&&p[0]<c.maxX+.4&&p[2]>c.minZ-.4&&p[2]<c.maxZ+.4&&p[1]<4){p[0]=p[0]<L.x?c.minX-.5:c.maxX+.5;}}
 const body=()=>{const L=line(),c=here().solid,z=L.stop+L.dir*R.d;c.disabled=riding()||!Number.isFinite(R.d);if(!c.disabled)Object.assign(c,{minX:L.x-1.45,maxX:L.x+1.45,minZ:z-7.7,maxZ:z+7.7});};
 const enemies=updateEnemies;updateEnemies=function(dt){const r=enemies(...arguments);if(dt>0&&world&&!V018.qaFreeze)tick(dt);return r;};
 const move=tryPlayerMove;tryPlayerMove=function(dx,dz){if(!riding())return move(...arguments);const r=R.ride;r.x=Math.max(-.30,Math.min(.30,r.x+dx*.6));r.z=Math.max(-5.7,Math.min(5.7,r.z+dz*.6));};
 const interact=doInteract;doInteract=function(){if(!riding())return interact(...arguments);const r=R.ride;if(mode==='PLAYING'&&r.can&&!r.brake&&!S().fate){r.can=false;r.brake=true;audio.noise(1.1,.16,900);subtitle('','Poignée rouge tirée.',1400);}};
 const select=updateSelectedInteractable;updateSelectedInteractable=function(){if(!riding())return select(...arguments);const r=R.ride,on=mode==='PLAYING'&&r.can&&!r.brake&&!S().fate;selectedInteractable=null;$('interactPrompt').classList.toggle('hidden',!on);if(on)$('interactLabel').textContent='Tirer la poignée rouge';};
 const flip=toggleCamera;toggleCamera=function(){if(!riding())return flip(...arguments);};
 const hop=jump;jump=function(){if(!riding())return hop(...arguments);};
 // Une sauvegarde prise à bord ramène sur le quai : aucun trajet ne se charge à moitié.
 const save=saveGame;saveGame=function(){const L=line();if(!riding()||!L)return save(...arguments);const p=state.player,at=p.pos,view=p.cameraMode;p.pos=[L.off[0],L.off[1]+playerEyeHeight(),L.off[2]];p.cameraMode=R.ride.view;try{return save(...arguments);}finally{p.pos=at;p.cameraMode=view;}};

 /* ---- Voix et règlement ---- */
 function talk(i){if(!K.ready(['PLAYING','DIALOGUE']))return;const v=M.VOICES[i],s=S(),who=speaker(v.who,v.role,i?'OF':'12'),say=(t,list=[leave])=>openDialogue(who,t,list);
  if(!M.ready(s))return say(i?'« La rame 13 dort à la gare d’Aubagne. Voie barrée, aiguille grippée, batteries mortes. Réveillez-la et je vous garde une place debout. »':'« Prochain train : dans moins deux cent treize ans. Veuillez reculer derrière la ligne jaune. »');
  if(!s.run)return say(i?'« Elle tourne ! Montez à Aubagne, elle connaît le chemin. »':'« Rame 13 détectée. Retard en cours de réduction. Je suis émue, à 0,02 seconde près. »');
  if(s.law!==null)return say(M.LAWS[s.law].after);const heard=s.heard.includes(i);
  return say(M.FATES[s.fate]+' '+(heard?v.cede:v.line),[...(heard?[]:[{text:'« Et vous, que céderiez-vous ? »',onChoose:()=>{K.atomic(()=>act(M.hear(S(),i)));talk(i);}}]),...M.LAWS.map((l,k)=>({text:'Afficher le règlement : '+l.name+'.',condition:()=>k<2||S().heard.length===2,lockText:'Demander d’abord à L’Horloge et à Odile ce qu’elles céderaient.',onChoose:()=>settle(k)})),leave]);}
 function settle(k){const l=M.LAWS[k];if(!K.atomic(()=>{if(!act(M.settle(S(),k)))return false;gainXP(k===2?260:220,'Règlement de la Ceinture');if(l.rep)repChange(...l.rep);else{repChange('continuite',1);repChange('rails',1);}}))return closeDialogue();furnish(world);R.t=Math.sqrt(2*line().way/a0);updateHUD();updateQuestUI(false);openDialogue(speaker('Règlement de la Ceinture','QUAI ZÉRO','QZ'),l.after,[{text:'Regarder le quai changer.',onChoose:closeDialogue}]);}
 const small={'amar-a':'« Trois places debout. C’est la première fois qu’on nous compte pour nous garder. »','amar-b':'« Je dormais sur les traverses. Une toutes les soixante centimètres : on s’y fait, sauf au genou. »','amar-c':'« J’ai gardé mon billet de 2077. On me dit qu’il est encore valable, sauf le dimanche. »','quai-0':'« Je ne vais nulle part. Mais maintenant, je pourrais. »','quai-1':'« Le train attend, alors je prends mon temps pour hésiter. C’est un luxe. »','quai-2':'« J’ai mis ma chemise de voyage. Elle n’avait jamais voyagé. »'},missed='« Il ne s’est pas arrêté. On attend le suivant. Il paraît que c’est possible, maintenant, un suivant. »';
 const talkBase=talkToNPC;talkToNPC=function(id){if(typeof id!=='string'||!id.startsWith('v103:'))return talkBase(...arguments);const k=id.slice(5);if(k==='odile')return talk(1);const n=world.npcs.find(q=>q.dialogue===id);if(!small[k]||!n)return;openDialogue(speaker(n.name,n.role,n.name.split(' ').map(v=>v[0]).join('').slice(0,2)),S().fate==='passe'&&k==='amar-a'?missed:small[k],[{text:'« Bon voyage. »',onChoose:closeDialogue}]);};

 /* ---- Dessin ---- */
 const draw=(out,asset,p,rot,size,color,k=1,pitch=0,flip=0)=>out.push({mesh:'cube',pos:[p[0],p[1]+size[1]/2,p[2]],scale:size,color,rotY:rot,emissive:0,alpha:1,v080:{list:[{...v080At(p[0],p[1],p[2],rot,0,0,0,asset,k,flip),pitch}],keep:false,frame:-1,ok:false}});
 const draws=collectDraws;collectDraws=function(t){const out=draws(...arguments),L=line(),h=here();if(!L||!h||mode==='MENU')return out;sync();if(R.ride===null&&R.d===Infinity&&!law()&&(S().run?S().at:GARE)===world.id){R.d=0;R.stop=true;}
  if(Number.isFinite(R.d)){const z=L.stop+L.dir*R.d,sway=settings.reduceMotion?0:Math.min(1,R.v/10)*.012*Math.sin((Number.isFinite(t)?t:0)*7),y=L.y+sway;draw(out,'r_autorail',[L.x,y,z],0,[2.8,3.6,15],[.13,.42,.42]);
   if(M.ready(S())){for(const e of[-1,1])for(const x of[-.86,.86])out.push({mesh:'sphere',pos:[L.x+x,y+1.42,z+e*7.70],scale:[.24,.24,.10],color:e===L.dir?[1,.90,.66]:[1,.12,.06],rotY:0,emissive:e===L.dir?2:1.1,alpha:1});for(const o of[-5.4,-1.75,.65,5.4])out.push({mesh:'sphere',pos:[L.x,y+3.30,z+o],scale:[.17,.07,.17],color:[1,.84,.56],rotY:0,emissive:1.7,alpha:1});}}
  if(world.id===QUAI){const m=(state.worldTime%1)*TAU,hr=(state.worldTime%12)/12*TAU,c=[0,5.35,-41.50];draw(out,'r_trotteuse',[c[0],c[1],c[2]-.02],Q,[.05,.9,.05],COLORS.darkMetal,1.05,hr);draw(out,'r_trotteuse',[c[0],c[1],c[2]+.03],Q,[.05,1.4,.05],COLORS.darkMetal,1.6,m);}
  return out;};

 const rows=v027QuestRows;v027QuestRows=function(){const s=S(),list=rows(...arguments);if(!s.works.length&&!(world&&LINE[world.id]))return list;const l=law(),n=s.works.length;return list.concat([{id:'v103:ceinture',name:'TOUT TERRITOIRE COMMENCE PAR UNE VOIE',stage:l?'done':'active',active:false,text:l?l.after:n<3?'Remettre la rame 13 en service à la gare d’Aubagne.':!s.run?'Monter dans l’autorail à la gare d’Aubagne.':'Au Quai Zéro, écouter L’Horloge et Odile Ferrand, puis choisir le règlement de la ligne.',zone:l?null:n<3||!s.run?GARE:QUAI,steps:[...M.WORKS.map((q,i)=>[q.name,s.works.includes(i)]),['Faire le premier trajet',s.run],['Choisir le règlement',!!l]],source:'Aiguilleurs du Réseau',badge:l?'✓':(n+(s.run?1:0))+'/5',hint:'Gare d’Aubagne · Quai Zéro'}]);};
 const after=globalThis.v055OrdnanceAfterInit;globalThis.v055OrdnanceAfterInit=function(){after?.();Object.assign(window.__MISTRAL_DEBUG,{v103Info:()=>({ledger:JSON.parse(JSON.stringify(S())),zone:world?.id,mode,train:{d:Number.isFinite(R.d)?R.d:null,v:R.v,stop:R.stop},ride:R.ride&&{phase:R.ride.phase,d:R.ride.d,v:R.ride.v,can:!!R.ride.can,brake:R.ride.brake},pos:state.player.pos.slice(),law:here()?.law||null,junk:!!here()?.junk,npcs:(world?.npcs||[]).filter(n=>String(n.id).startsWith('v103:')&&n.pos[1]>-10).map(n=>[n.id,...n.pos]),items:(world?.interactables||[]).filter(i=>i.id.startsWith('v103:')&&(!i.condition||i.condition())).map(i=>i.id)}),v103Tick:(dt,n=1)=>{for(let k=0;k<n;k++){if(mode!=='PLAYING'||zoneTransitioning)break;tick(dt);}},v103Use:id=>world.interactables.find(i=>i.id===id)?.onInteract?.(),v103E:()=>doInteract(),v103Talk:i=>talk(i),v103Walk:(x,z,dx,dz,n,from=0)=>{const p=state.player;p.pos=[x,from+playerEyeHeight(),z];for(let i=0;i<n;i++){const g=groundHeightAt(p.pos[0],p.pos[2],p.pos[1]-playerEyeHeight());tryPlayerMove(dx,dz);p.pos[1]=groundHeightAt(p.pos[0],p.pos[2],g)+playerEyeHeight();}return p.pos.slice();}});};
}
