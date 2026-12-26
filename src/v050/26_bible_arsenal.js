/* Matériel de la bible (§38–46) : armes, tenues, vivres. Règles de jeu fictives.
   Chaque objet porte sa provenance ; aucune arme n'est donnée au joueur. */
const MistralBibleArsenal=(()=>{
 const AMMO={
  b26Boule:{name:'Boules d’acier n°13',lot:3,value:9},b26Magnet:{name:'Boules magnétiques',lot:2,value:16},b26Repulse:{name:'Boules répulsives',lot:2,value:18},b26Hollow:{name:'Boules creuses',lot:2,value:24},b26Jack:{name:'Cochonnets chercheurs',lot:1,value:22},
  b26Paving:{name:'Pavés',lot:4,value:2},b26Tricolor:{name:'Grenades tricolores',lot:1,value:38},b26Barricade:{name:'Bombes de barricade',lot:1,value:46},b26Hail:{name:'Grêlons d’argile',lot:12,value:2},b26Staples:{name:'Agrafes de 26',lot:30,value:1}
 };
 const W=(name,damage,clip,range,spread,reload,ammoId,value,source,desc,extra={})=>({name,damage,clip,range,spread,reload,conditionLoss:.4,ammoId,desc,value,source,...extra});
 const WEAPONS={
  b26HailGun:W('Canon à grêle',7,6,30,.075,2.4,'b26Hail',520,{merchant:'ceramics'},'Canon paragrêle des collines rechargé en grêlons d’argile gelés. La volée ralentit ce qu’elle touche.',{pellets:9,heavy:true,status:'slow'}),
  b26Brushcutter:W('Débroussailleuse de combat',34,1,3.1,0,1,null,310,{merchant:'aubagne'},'Lame de restanque montée sur harnais. Elle taille les végétaux deux fois plus vite que les plastrons.',{melee:true,plantBonus:1.1,conditionLoss:.7}),
  b26VoltFork:W('Fourche voltaïque',40,1,3.5,0,1,null,360,{boss:'midiZero'},'Fourche à foin reliée à une batterie de clôture. La décharge ralentit chair et servomoteurs.',{melee:true,status:'slow',robotBonus:.6}),
  b26Stapler:W('Agrafeuse pneumatique',11,30,34,.03,1.7,'b26Staples',330,{merchant:'belsunce'},'Agrafeuse de liasses CONCORDE : trois agrafes par pression, la cible reste épinglée au pavé.',{burst:3,status:'slow'}),
  b26Guillotine:W('Massicot de préfecture',58,1,2.9,0,1,null,420,{boss:'controleurReseau'},'Le bras du massicot de la préfecture, contrepoids compris. Il tranche les blindages comme les dossiers.',{melee:true,armorPierce:.55,conditionLoss:.8}),
  b26VoltMusket:W('Mousquet voltaïque de l’An 220',135,1,70,.004,2.7,'electronCharge',640,{quest:'quatorze-juillet'},'Un coup, une longue recharge, un arc en fin de course : le mousquet de la Convention des Cendres.',{energy:true,splash:1.6}),
  b26Pike:W('Pique de la République',38,1,4.2,0,1,null,180,{merchant:'noailles'},'Fer forgé sur hampe de micocoulier. La plus longue allonge de la mêlée régionale.',{melee:true}),
  b26Briquet:W('Sabre-briquet du Fédéré',33,1,3,0,1,null,260,{merchant:'noailles'},'Sabre court dont la garde contient un briquet à essence. La lame allume les vêtements.',{melee:true,status:'burning'}),
  b26Valmy:W('Carabine de Valmy',54,6,92,.004,2,'ammo308',430,{merchant:'belsunce'},'Carabine de cérémonie remise en service par les Fédérés. Précise tant que l’on tient la ligne.',{armorPierce:.15}),
  b26Citizen:W('Pistolet du Citoyen',47,2,40,.012,1.5,'ammo44',300,{merchant:'noailles'},'Deux canons, un citoyen, aucune excuse. Gravure : « Lisez avant de tirer ».'),
  b26TricolorBomb:W('Grenade tricolore',48,1,26,0,1.2,'b26Tricolor',60,{merchant:'noailles'},'Trois charges : bleue pour ralentir, blanche pour aveugler, rouge pour brûler.',{thrown:'tricolor'}),
  b26BarricadeBomb:W('Bombe de barricade',118,1,18,0,1.8,'b26Barricade',80,{merchant:'arsenal'},'Bidon, ferraille et mèche courte. Portée faible, souffle large : lancez puis courez.',{thrown:'barricade'}),
  b26Cobble:W('Pavé du peuple',30,1,24,0,.8,'b26Paving',15,{merchant:'belsunce'},'Se lance, se ramasse, se relance. Interrompt un geste mieux qu’un discours.',{thrown:'cobble'}),
  b26Drum:W('Tambour de rupture',14,1,9,0,1,null,340,{boss:'generalBiset'},'Tambour de garde nationale à membrane blindée. Contre 20 PA, un roulement fait reculer tout ce qui écoute devant vous.',{melee:true,special:'drum'}),
  b26Cleaver:W('Couperet civique',52,1,2.8,0,1,null,390,{quest:'terreur-bug'},'Couteau d’une guillotine municipale désaffectée. Frappe double sur une cible déjà à terre.',{melee:true,finisher:1,conditionLoss:.7}),
  b26Boule13:W('Boule n°13',62,3,28,0,1.5,'b26Boule',210,{quest:'republique-boules'},'730 grammes, treize stries. Au fer, sans rebond, elle frappe une fois et demie plus fort.',{thrown:'boule'}),
  b26BouleMagnet:W('Boule magnétique',56,2,28,0,1.6,'b26Magnet',260,{boss:'crs77'},'Cherche la ferraille dans les neuf derniers mètres. Excellente contre les machines.',{thrown:'magnet',robotBonus:.5}),
  b26BouleRepulse:W('Boule répulsive',34,2,28,0,1.6,'b26Repulse',260,{quest:'republique-boules'},'À l’arrêt, elle dégage le terrain sur cinq mètres. Personne ne garde le point.',{thrown:'repulse'}),
  b26BouleHollow:W('Boule creuse',74,1,28,0,1.8,'b26Hollow',290,{boss:'roiEgouts'},'Deux demi-sphères et une charge de carrière. Elle ne se ramasse pas.',{thrown:'hollow'}),
  b26JackSeeker:W('Cochonnet chercheur',12,1,34,0,1,'b26Jack',240,{companion:'cochonnet3'},'Balise de bois dur : marque vingt secondes les menaces à sept mètres et mesure chaque boule à son but.',{thrown:'jack'}),
  b26Mallet:W('Maillet de mesure',42,1,3,0,1,null,230,{companion:'rene'},'Maillet gradué d’arbitre. Quarante pour cent plus lourd sur une cible marquée.',{melee:true,markBonus:.4})
 };
 const THROW={boule:{speed:17,lift:2.6,fuse:9,keep:true,stun:1.5},magnet:{speed:17,lift:2.6,fuse:9,keep:true,homing:9},repulse:{speed:16,lift:2.8,fuse:9,keep:true,push:5},hollow:{speed:16,lift:2.8,fuse:2.4,blast:.75,contact:true},jack:{speed:18,lift:3,fuse:9,keep:true,mark:7},cobble:{speed:15,lift:2.8,fuse:9,keep:true,stun:2.4},tricolor:{speed:15,lift:3.2,fuse:2.2,blast:.5,tricolor:true},barricade:{speed:10,lift:3,fuse:3,blast:1.25}};
 const A=(name,dr,rad,value,source,desc,fx={},fire=0)=>({name,dr,rad,desc,value,source,fx,...(fire?{fire}:{})});
 const ARMORS={
  b26Ceramic:A('Cuirasse céramique d’Aubagne',.34,.14,430,{merchant:'ceramics'},'Tuiles réfractaires cousues sur cuir. Excellente contre le feu, lourde à la course.',{speed:-.05,immune:['burning']},.45),
  b26Vigie:A('Tenue des Vigies',.19,.12,300,{merchant:'aubagne'},'Toile cirée des guetteurs du Garlaban : fumée et braises glissent, les jambes restent libres.',{ap:12,immune:['smoke']},.35),
  b26Concorde:A('Manteau CONCORDE',.17,.2,360,{quest:'3615-survie'},'Doublure de fibres indexées. Les machines de service vous lisent comme un dossier en règle.',{robotStealth:.5}),
  b26Diver:A('Scaphandre de cale',.32,.46,520,{merchant:'drydock'},'Casque, plomb et tuyaux courts. Étanche aux radiations, lent comme une marée.',{speed:-.12,immune:['smoke','infection']}),
  b26Franc:A('Armure des Francs',.29,.16,440,{merchant:'ciotatPort'},'Plaques de coque sur vareuse. Taillée pour l’abordage et le retour à la nage.',{hp:12}),
  b26Railway:A('Harnais du cheminot',.22,.1,310,{merchant:'belsunce'},'Sangles d’attelage et poches de ballast : vingt kilos de charge en plus.',{carry:20}),
  b26Mask72:A('Masque du 72',.14,.32,280,{merchant:'noailles'},'Masque de l’abri 72, encore marqué « NE PAS DISCUTER ». Filtre fumée et contagion.',{immune:['smoke','infection']}),
  b26Vienot:A('Tenue Viénot',.27,.22,470,{quest:'charges-passe'},'Tenue de parade de la Cohorte, coupée pour impressionner les conseils de copropriété.',{ap:8,trade:.04}),
  b26Cinder:A('Gilet de Cendre',.2,.1,250,{companion:'nora'},'Gilet haute visibilité cuit aux barrages. On vous voit ; on vous laisse aussi passer.',{ap:6,carry:8},.4),
  b26Postal:A('Tenue de facteur blindée',.23,.14,340,{quest:'dernier-courrier'},'Sacoche avant en acier, semelles neuves. Pour finir la tournée malgré la tournée.',{speed:.07,carry:10}),
  b26Lead:A('Blouse plombée',.16,.52,390,{companion:'ines'},'Blouse de radiologie de la Timone. La meilleure protection radiologique hors scaphandre.',{speed:-.04}),
  b26Sociale:A('Tenue rouge de La Sociale',.18,.18,330,{quest:'marianne-trois-voix'},'Brassard des caisses de soin : chaque Stimpak rend 14 PV de plus.',{heal:14}),
  b26Inspector:A('Uniforme de contrôleur',.18,.12,300,{companion:'hector'},'Casquette, sacoche, autorité. Les robots de service hésitent avant de vous contrôler.',{robotStealth:.65,trade:.02}),
  b26Workwear:A('Bleu de travail renforcé',.21,.1,220,{merchant:'arsenal'},'Coton épais, genoux ferrés. L’usure des armes baisse quand on sait où poser les mains.',{carry:12,ap:4}),
  b26Portefaix:A('Portefaix LC-4',.46,.3,980,{quest:'trente-cinq-heures'},'Exo-harnais naval : plaques de coque, grappin et stabilisateurs. Il porte et résiste, il ne court pas.',{carry:45,hp:25,speed:-.2,immune:['bleeding']})
 };
 const F=(name,value,mass,desc,fx,cost=null,count=1)=>({name,value,mass,desc,fx,cost,count});
 const FOODS={
  b26Cube72:F('Cube 72',12,.12,'Ration pressée de l’abri 72. Cale longtemps, donne soif.',{hp:6,hunger:-45,thirst:12}),
  b26Navette:F('Navette de ration',8,.15,'Biscuit en forme de barque, imputrescible par construction.',{hp:10,hunger:-28}),
  b26Panisse:F('Panisse de survie',11,.3,'Farine de pois, eau, plaque brûlante. Le premier plat que l’on réapprend.',{hp:18,hunger:-35},{food:1,water:1},2),
  b26Radolive:F('Radolive',7,.05,'Olive phosphorescente. Réveille, au prix d’un grésillement.',{ap:18,hunger:-10,rad:4}),
  b26Tapenade:F('Tapenade noire',14,.2,'Olives, câpres et cendre fine. Dégâts +8 % pendant 90 secondes, soif ensuite.',{hunger:-15,thirst:8,dur:90,dmg:.08},{b26Radolive:3,chemicals:1},1),
  b26Bouillabaisse:F('Bouillabaisse de cale',30,.8,'Quatre poissons au moins, dont un qui regarde. PV maximaux +15 pendant quatre minutes.',{hp:35,hunger:-60,thirst:-15,rad:6,dur:240,maxHp:15},{food:3,water:2,seeds:1},1),
  b26Longchamp:F('Eau de Longchamp',20,.5,'Eau des grandes citernes, filtrée trois fois et comptée quatre.',{hp:10,thirst:-50,rad:-6},{water:2,ceramicFilter:1},3),
  b26Mistraline:F('Mistraline',38,.05,'Poudre de cardeur : vitesse +12 % et 20 PA pendant une minute, puis une minute de vide.',{ap:20,dur:60,speed:.12,maxAp:20,after:{dur:60,maxAp:-18}}),
  b26Calanquin:F('Calanquin',24,.35,'Liqueur de falaise. Encaisse mieux, frappe moins juste, assoiffe.',{thirst:14,dur:90,dr:.09,dmg:-.05,after:{dur:45,maxAp:-8}}),
  b26Clay:F('Poudre d’argile',16,.1,'Pansement gastrique des céramistes : retient une partie des radiations et la fumée.',{rad:-18,hunger:6,clear:'smoke'},{clay:3},2),
  b26Yellow:F('Jaune synthétique',18,.35,'Cinq volumes d’eau, un volume de conversation. Les prix baissent, la visée aussi.',{thirst:-6,dur:120,trade:.05,dmg:-.06,after:{dur:40,maxAp:-6}}),
  b26Honey:F('Miel de rafale',32,.2,'Miel récolté par grand vent. Referme les plaies et rend un PV par seconde pendant trente secondes.',{hunger:-12,dur:30,regen:1,clear:'bleeding'})
 };
 const STOCKS={
  aubagne:{b26Brushcutter:1,b26Vigie:1,b26Panisse:3,b26Navette:4,b26Radolive:5,b26Honey:1},
  noailles:{b26Pike:1,b26Briquet:1,b26Citizen:1,b26TricolorBomb:1,b26Mask72:1,b26Tapenade:2,b26Mistraline:1,b26Yellow:2,b26Navette:4,ammo44:24},
  arsenal:{b26BarricadeBomb:1,b26Workwear:1,b26Cube72:4},
  ciotatPort:{b26Franc:1,b26Bouillabaisse:2,b26Calanquin:2},drydock:{b26Diver:1,b26Bouillabaisse:1},
  belsunce:{b26Stapler:1,b26Valmy:1,b26Cobble:1,b26Railway:1,b26Longchamp:3,ammo308:20},
  ceramics:{b26HailGun:1,b26Ceramic:1,b26Clay:4}
 };
 const AMMO_STOCKS={noailles:{b26Tricolor:3},arsenal:{b26Barricade:2},belsunce:{b26Staples:4,b26Paving:3},ceramics:{b26Hail:5}};
 const RECIPES=[['b26-hail','Mouler des grêlons d’argile','technique',{clay:2,water:1},'b26Hail',18],['b26-staples','Refendre des agrafes','technique',{scrap:2},'b26Staples',45],['b26-paving','Desceller des pavés','technique',{scrap:1},'b26Paving',4],['b26-boule','Tourner des boules d’acier','technique',{steelPlate:1,weaponParts:1},'b26Boule',3],['b26-magnet','Aimanter deux boules','technique',{b26Boule:2,circuitry:1},'b26Magnet',2],['b26-repulse','Bobiner deux boules répulsives','technique',{b26Boule:2,circuitry:2},'b26Repulse',2],['b26-hollow','Charger deux boules creuses','technique',{b26Boule:2,chemicals:3},'b26Hollow',2],['b26-jack','Tailler un cochonnet chercheur','technique',{circuitry:1,scrap:1},'b26Jack',1],['b26-tricolor','Remplir une grenade tricolore','technique',{chemicals:3,cloth:1,scrap:2},'b26Tricolor',1],['b26-barricade','Monter une bombe de barricade','technique',{chemicals:4,scrap:4},'b26Barricade',1],
  ...Object.entries(FOODS).filter(([,f])=>f.cost).map(([id,f])=>[id,'Préparer · '+f.name,'soins',f.cost,id,f.count])];
 const own=(o,k)=>Object.hasOwn(o,k),num=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)?Math.max(a,Math.min(b,n)):0;
 function fresh(){return{schema:1,stocked:{},effects:{},after:{},out:{}};}
 function migrate(raw){const s=fresh(),p=raw&&typeof raw==='object'?raw:{};for(const id of Object.keys(STOCKS))if(p.stocked?.[id]===true)s.stocked[id]=true;for(const[id,f]of Object.entries(FOODS)){const a=num(p.effects?.[id],0,f.fx.dur||0),b=num(p.after?.[id],0,f.fx.after?.dur||0);if(a>0)s.effects[id]=a;if(b>0)s.after[id]=b;}for(const id of Object.keys(AMMO)){const n=Math.floor(num(p.out?.[id],0,99));if(n>0)s.out[id]=n;}return s;}
 function eat(ledger,id){if(!own(FOODS,id))throw Error('Vivres inconnus');const s=migrate(ledger),fx=FOODS[id].fx;if(fx.dur){s.effects[id]=fx.dur;delete s.after[id];}return s;}
 function advance(ledger,dt){const s=migrate(ledger);if(!(dt>0)||!Number.isFinite(dt))return s;for(const id of Object.keys(s.after)){s.after[id]-=dt;if(s.after[id]<=0)delete s.after[id];}for(const id of Object.keys(s.effects)){s.effects[id]-=dt;if(s.effects[id]<=0){const a=FOODS[id].fx.after;delete s.effects[id];if(a)s.after[id]=a.dur;}}return s;}
 function modifiers(ledger,armorId=null){const m={dmg:0,dr:0,speed:0,maxHp:0,maxAp:0,regen:0,trade:0,carry:0,heal:0,robotStealth:1,immune:[]};
  for(const id of Object.keys(ledger?.effects||{}))for(const k of['dmg','dr','speed','maxHp','maxAp','regen','trade'])m[k]+=FOODS[id]?.fx[k]||0;
  for(const id of Object.keys(ledger?.after||{}))m.maxAp+=FOODS[id]?.fx.after?.maxAp||0;
  const fx=armorId&&own(ARMORS,armorId)?ARMORS[armorId].fx:null;if(fx){m.speed+=fx.speed||0;m.maxHp+=fx.hp||0;m.maxAp+=fx.ap||0;m.carry+=fx.carry||0;m.heal+=fx.heal||0;m.trade+=fx.trade||0;m.robotStealth=fx.robotStealth||1;m.immune=(fx.immune||[]).slice();}return m;}
 /* Boule posée : distance au cochonnet, comme au terrain. */
 function measure(pos,jack){const d=Math.hypot(pos[0]-jack[0],pos[2]-jack[2]);return{metres:d,close:d<=.5,text:d<1?Math.round(d*100)+' cm':d.toFixed(2).replace('.',',')+' m'};}
 return{AMMO,WEAPONS,THROW,ARMORS,FOODS,STOCKS,AMMO_STOCKS,RECIPES,fresh,migrate,eat,advance,modifiers,measure};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralBibleArsenal;

/* Outils communs aux modules 26 à 30 : garde, transaction, placement atteignable. */
const MistralBibleKit={};
if(typeof window!=='undefined'&&typeof baseState==='function'){
 const M=MistralBibleArsenal,K=MistralBibleKit,copy=o=>JSON.parse(JSON.stringify(o));
 K.ready=(modes=['PLAYING'])=>!!(gameStarted&&world&&state.player.hp>0&&modes.includes(mode)&&!zoneTransitioning&&!V046.lab&&!V046.busy&&!V047.pending&&!world.v073Boules);
 K.hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
 K.atomic=function(action){const owner=state,before=copy(state),save=saveGame;let ok=false;saveGame=()=>true;try{ok=action()!==false;}catch(error){K.error=String(error.message||error);ok=false;}finally{saveGame=save;}if(ok&&state===owner&&save(false)!==false)return true;if(state===owner){for(const k of Object.keys(state))delete state[k];Object.assign(state,before);if(ok)toast('Sauvegarde refusée : action annulée.','bad');computeDerived();updateHUD();}return false;};
 /* Cases réellement atteignables à pied depuis l'entrée : aucun objet derrière un mur. */
 const grids=new WeakMap();
 K.grid=function(w){let g=grids.get(w);if(g)return g;const S=1.4,b=w.bounds,nx=Math.max(1,Math.floor((b[1]-b[0])/S)),nz=Math.max(1,Math.floor((b[3]-b[2])/S)),wall=new Uint8Array(nx*nz),seen=new Uint8Array(nx*nz);
  for(const c of w.colliders){if(c.disabled)continue;const y=detailGround(w,(c.minX+c.maxX)/2,(c.minZ+c.maxZ)/2)||0;if((c.maxY??9)<y+.45||(c.minY??-9)>y+1.8)continue;for(let i=Math.max(0,Math.floor((c.minX-.5-b[0])/S));i<=Math.min(nx-1,Math.floor((c.maxX+.5-b[0])/S));i++)for(let j=Math.max(0,Math.floor((c.minZ-.5-b[2])/S));j<=Math.min(nz-1,Math.floor((c.maxZ+.5-b[2])/S));j++)wall[i*nz+j]=1;}
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)if(waterBasin(w,b[0]+(i+.5)*S,b[2]+(j+.5)*S,.5))wall[i*nz+j]=1;
  const si=Math.max(0,Math.min(nx-1,Math.floor((w.spawn[0]-b[0])/S))),sj=Math.max(0,Math.min(nz-1,Math.floor((w.spawn[2]-b[2])/S))),queue=[];for(let r=0;r<4&&!queue.length;r++)for(let i=si-r;i<=si+r;i++)for(let j=sj-r;j<=sj+r;j++)if(i>=0&&j>=0&&i<nx&&j<nz&&!wall[i*nz+j]&&!seen[i*nz+j]){seen[i*nz+j]=1;queue.push([i,j]);}
  for(let q=0;q<queue.length;q++){const[i,j]=queue[q];for(const[a,c]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,z=j+c;if(x<0||z<0||x>=nx||z>=nz||wall[x*nz+z]||seen[x*nz+z])continue;seen[x*nz+z]=1;queue.push([x,z]);}}
  g={S,b,nx,nz,cells:queue,at:(x,z)=>{const i=Math.floor((x-b[0])/S),j=Math.floor((z-b[2])/S);return i>=0&&j>=0&&i<nx&&j<nz&&!!seen[i*nz+j];},open:(i,j)=>i>0&&j>0&&i<nx-1&&j<nz-1&&[-1,0,1].every(a=>[-1,0,1].every(c=>seen[(i+a)*nz+j+c]))};grids.set(w,g);return g;};
 K.place=function(w,seed,anchor=null,radius=6,gap=2.4){const g=K.grid(w),h=K.hash(w.id+'|'+seed),zones=w.subzones||[],a=anchor||zones[h%Math.max(1,zones.length)]?.pos||w.spawn,busy=[w.spawn,...w.npcs.map(n=>n.pos),...w.interactables.map(i=>i.pos),...w.enemies.map(e=>e.pos)];let best=null,score=Infinity;
  for(let k=0;k<g.cells.length;k++){const[i,j]=g.cells[k];if(!g.open(i,j))continue;const x=g.b[0]+(i+.5)*g.S,z=g.b[2]+(j+.5)*g.S,d=Math.hypot(x-a[0],z-a[2]),s=Math.abs(d-radius)+((K.hash(h+':'+i+':'+j)%1000)/1000)*2.5;if(s<score&&!busy.some(p=>Math.hypot(p[0]-x,p[2]-z)<gap)){best=[x,0,z];score=s;}}
  if(!best)return null;best[1]=detailGround(w,best[0],best[2])||0;return best;};
 K.near=(pos,r=4)=>dist2(state.player.pos,pos)<=r&&Math.abs(state.player.pos[1]-(pos[1]+playerEyeHeight()))<3;
 K.gives=function(items){for(const[id,n]of Object.entries(items||{})){if(id==='caps')state.player.caps+=n;else if(id==='xp')gainXP(n,'Chronique du Mistral');else if(WEAPONS[id]||ARMORS[id])v026Grant(id,1);else if(isAmmo(id)){state.ammo[id]=(state.ammo[id]||0)+n;if(ammoIdFor()===id)state.player.ammoReserve=state.ammo[id];}else state.inventory[id]=(state.inventory[id]||0)+n;}};
 K.has=cost=>Object.entries(cost||{}).every(([id,n])=>(id==='caps'?state.player.caps:v026Qty(id))>=n);
 K.pays=function(cost){if(!K.has(cost))return false;for(const[id,n]of Object.entries(cost||{})){if(id==='caps')state.player.caps-=n;else if(isAmmo(id)){state.ammo[id]-=n;if(ammoIdFor()===id)state.player.ammoReserve=state.ammo[id];}else state.inventory[id]-=n;}return true;};
 K.cost=cost=>Object.entries(cost||{}).map(([id,n])=>n+' '+(id==='caps'?'capsules':v020Label(id).toLowerCase())).join(', ');

 // Certaines recettes consomment des boules : le paiement doit connaître les munitions.
 const hasBase=hasCost,payBase=payCost;hasCost=function(cost){return Object.keys(cost||{}).some(k=>M.AMMO[k])?K.has(cost):hasBase(cost);};payCost=function(cost){return Object.keys(cost||{}).some(k=>M.AMMO[k])?K.pays(cost):payBase(cost);};

 for(const[id,a]of Object.entries(M.AMMO)){AMMO_INFO[id]={name:a.name,lot:a.lot};ITEM_VALUES[id]=a.value;}
 for(const[id,w]of Object.entries(M.WEAPONS)){const{value,source,...def}=w;WEAPONS[id]=def;if(def.melee)delete def.ammoId;ITEM_VALUES[id]=value;}
 for(const[id,a]of Object.entries(M.ARMORS)){const{value,source,fx,...def}=a;ARMORS[id]=def;ITEM_VALUES[id]=value;}
 for(const[id,f]of Object.entries(M.FOODS)){ITEM_VALUES[id]=f.value;V027_AID_DESC[id]=f.desc;}
 for(const r of M.RECIPES)V020_RECIPES.push({id:r[0],name:r[1],category:r[2],cost:copy(r[3]),item:r[4],count:r[5]});
 const base=baseState;baseState=function(...a){const s=base(...a);s.b26=M.fresh();return s;};
 const migration=migrateState;migrateState=function(input={}){const s=migration(input);s.b26=M.migrate(input.b26);return s;};state=migrateState(state);if(world&&typeof v049Own==='function')v049Own(world);
 const food=id=>Object.hasOwn(M.FOODS,id),mods=()=>M.modifiers(state.b26,state.player.armorId);
 const label=itemLabel;itemLabel=id=>food(id)?M.FOODS[id].name:AMMO_INFO[id]&&M.AMMO[id]?M.AMMO[id].name:label(id);
 const category=v026Category;v026Category=id=>food(id)?'aid':category(id);
 const mass=v026Mass;v026Mass=id=>food(id)?M.FOODS[id].mass:({b26Portefaix:22,b26Diver:14,b26Ceramic:9,b26Boule:.7,b26Magnet:.7,b26Repulse:.7,b26Hollow:.6,b26Paving:1.1,b26Barricade:1.4,b26Tricolor:.4})[id]??mass(id);
 const description=v026Description;v026Description=id=>food(id)?M.FOODS[id].desc:description(id);
 /* Un stock ajouté une seule fois par marchand, jamais réécrit sur une sauvegarde. */
 const merchant=merchantState;merchantState=function(id){const ms=merchant(id),s=state.b26;if(s&&Object.hasOwn(M.STOCKS,id)&&!s.stocked[id]&&!V046.lab){for(const[item,n]of Object.entries({...M.STOCKS[id],...(M.AMMO_STOCKS[id]||{})}))if(!Object.hasOwn(ms.stock,item))ms.stock[item]=n;s.stocked[id]=true;}return ms;};
 function use(id){if(!K.ready(['PLAYING','PIP','SALVAGE','FIELD'])||v026Qty(id)<1)return false;const fx=M.FOODS[id].fx,p=state.player,done=K.atomic(()=>{if(!v026Remove(id,1))return false;state.b26=M.eat(state.b26,id);computeDerived();p.hp=Math.min(p.maxHp,p.hp+(fx.hp||0)+(fx.maxHp||0));p.ap=Math.min(p.maxAp,p.ap+(fx.ap||0));p.rad=Math.max(0,Math.min(100,p.rad+(fx.rad||0)));if(state.needs){for(const k of['hunger','thirst'])if(fx[k])state.needs[k]=Math.max(0,Math.min(100,state.needs[k]+fx[k]));}if(fx.clear)state.status[fx.clear]=0;});if(done){audio.heal();toast(M.FOODS[id].name+(fx.dur?' · effet '+fx.dur+' s':' consommé')+'.','good');if(mode==='PIP')renderPipboy();else if(mode==='SALVAGE')v026Render();updateHUD();}return done;}
 const inventoryUse=useInventoryItem;useInventoryItem=function(id){if(food(id))return use(id);const before=v026Qty(id),r=inventoryUse(...arguments);if(id==='stimpak'&&v026Qty(id)<before)state.player.hp=Math.min(state.player.maxHp,state.player.hp+mods().heal);return r;};
 const heal=healPlayer;healPlayer=function(){const n=state.inventory.stimpak,r=heal(...arguments);if(state.inventory.stimpak<n){state.player.hp=Math.min(state.player.maxHp,state.player.hp+mods().heal);updateHUD();}return r;};
 const pipUse=v027ItemAction;v027ItemAction=function(kind,id){return kind==='use'&&food(id)?v027CanAct()&&use(id):pipUse(...arguments);};
 const bagUse=v026Use;v026Use=function(id){return food(id)?V026.open&&mode==='SALVAGE'&&use(id):bagUse(...arguments);};
 const price=tradePrice;tradePrice=function(id,buying=true,vendor=tradeState?.id){const n=price(id,buying,vendor),k=mods().trade;const out=Math.max(1,Math.round(n*(buying?1-k:1+k)));return buying||!ITEM_VALUES[id]?out:Math.min(out,Math.max(1,Math.round(price(id,true,vendor)*(1-k))-1));};
 const barter=renderTrade;renderTrade=function(){const r=barter(...arguments),list=$('tradeSellList');if(tradeState&&list)for(const[id,f]of Object.entries(M.FOODS)){if(v026Qty(id)<1||list.querySelector('[data-sell="'+id+'"]'))continue;const p=tradePrice(id,false),row=document.createElement('article');row.className='trade-row';row.innerHTML='<div><b>'+escapeHtml(f.name)+'</b><small>Disponible : '+v026Qty(id)+'</small></div><strong>'+p+' caps</strong><button data-sell="'+id+'"'+(merchantState(tradeState.id).caps<p?' disabled':'')+'>VENDRE</button>';row.querySelector('button').onclick=()=>sellTradeItem(id);list.appendChild(row);}return r;};
 const capacity=v026Capacity;v026Capacity=function(){return capacity()+mods().carry;};
 const derive=computeDerived;computeDerived=function(...a){const p=state.player,hp=p.hp,ap=p.ap,r=derive(...a),m=mods();p.maxHp=Math.max(1,p.maxHp+m.maxHp);p.maxAp=Math.max(1,p.maxAp+m.maxAp);p.hp=hp<=0?0:Math.min(p.maxHp,hp);p.ap=Math.max(0,Math.min(p.maxAp,ap));return r;};
 const equip=equipArmor;equipArmor=function(){const r=equip(...arguments);computeDerived();return r;};
 const move=tryPlayerMove;tryPlayerMove=function(dx,dz){const k=isBoatZone()?1:1+mods().speed;return move(dx*k,dz*k);};
 const hurt=hurtPlayer;hurtPlayer=function(amount,...rest){return hurt(amount*(1-Math.min(.3,mods().dr)),...rest);};
 const status=applyStatus;applyStatus=function(id,...rest){return mods().immune.includes(id)?undefined:status(id,...rest);};
 const observe=v029Observe;v029Observe=function(e,dt,d,sight,detect){return observe(e,dt,d,sight,robotType(e.type)?detect*mods().robotStealth:detect);};
 const damage=v020Damage;v020Damage=function(w,e,...a){let n=damage(w,e,...a)*(1+mods().dmg);if(e?.b26Mark>0)n*=1.25*(1+(w.markBonus||0));if(w.plantBonus&&e?.b27?.plant)n*=1+w.plantBonus;if(w.finisher&&e&&e.health<e.maxHealth*.25)n*=1+w.finisher;return n;};

 /* Lancers : la boule vole, rebondit, se mesure et se ramasse. */
 const O=MistralOrdnance,R={world:null,owner:null,shots:[],ground:[],flashes:[],last:null};
 function refund(){for(const[id,n]of Object.entries(state.b26.out)){state.ammo[id]=(state.ammo[id]||0)+n;if(ammoIdFor()===id)state.player.ammoReserve=state.ammo[id];}state.b26.out={};}
 function sync(){if(R.world===world&&R.owner===state)return;R.world=world;R.owner=state;R.shots=[];R.ground=[];R.flashes=[];if(Object.keys(state.b26.out).length)refund();}
 function drum(w){if(state.player.ap<20)return v020Notify('Le roulement demande 20 PA.',true);state.player.ap-=20;V020.cooldown=1.3;V020.shots++;weaponKick=1;audio.ensure();for(let k=0;k<4;k++)setTimeout(()=>audio.tone(92-k*6,.12,'square',.07,-20),k*90);const cam=getCamera(gameClock);let n=0;
  for(const e of world.enemies){if(!e.alive||dist2(e.pos,state.player.pos)>w.range)continue;const d=vNorm([e.pos[0]-cam.pos[0],0,e.pos[2]-cam.pos[2]]);if(d[0]*cam.dir[0]+d[2]*cam.dir[2]<.35||!lineOfSight(cam.pos,[e.pos[0],e.pos[1]+1,e.pos[2]]))continue;n++;e.v021Windup=null;e.suppressed=Math.max(e.suppressed||0,3);e.morale=Math.max(0,(e.morale??100)-30);damageEnemy(e,w.damage*difficultyInfo().outgoing,'body',false,0);}
  v020Wear(w);toast(n?'Rupture : '+n+' menace(s) repoussée(s).':'Le roulement se perd dans la rue.');updateHUD();return true;}
 function throwShot(w){const spec=M.THROW[w.thrown],id=state.player.weaponId;if(equipmentCondition('weapon',id)<=0)return v020Notify('Matériel hors service : réparation nécessaire.',true);if(state.player.ammoClip<=0){audio.empty();return false;}
  const cam=getCamera(gameClock),origin=state.player.pos.slice(),pos=origin.map((v,i)=>v+cam.dir[i]*.4);let last=origin;for(let k=0;k<=8;k++){const p=origin.map((v,i)=>v+(pos[i]-v)*k/8);if(MistralOrdnanceWorld.probe(p,last,O.RADIUS))return v020Notify('Pas assez d’élan : reculez.',true);last=p;}
  state.player.ammoClip--;persistAmmoCache();if(spec.keep)state.b26.out[w.ammoId]=(state.b26.out[w.ammoId]||0)+1;R.shots.push({id,w,spec,ammo:w.ammoId,direct:true,armed:{zone:world.id,pos,velocity:cam.dir.map((v,i)=>v*spec.speed+(i===1?spec.lift:0)),fuse:spec.fuse,bounces:0}});
  V020.cooldown=.55;V020.shots++;weaponKick=1;audio.ensure();audio.tone(210,.09,'triangle',.05,-70);v020Wear(w,.5);updateHUD();return true;}
 const emit=v020Emit;v020Emit=function(forced=null){const w=currentWeapon();sync();if(!w.thrown&&!w.special)return emit(...arguments);if(world?.v073Boules)return false;if(!forced){if(!v020CanEmit())return false;return w.special==='drum'?drum(w):throwShot(w);}
  const spec=M.THROW[w.thrown],r=emit(...arguments);if(r&&spec?.keep){state.b26.out[w.ammoId]=(state.b26.out[w.ammoId]||0)+1;R.ground.push({ammo:w.ammoId,kind:w.thrown,pos:forced.enemy.pos.map((v,i)=>i===1?v+.09:v+.7)});}return r;};
 function burst(s){const p=s.armed.pos.slice(),r=MistralOrdnanceWorld.blast(p,s.w.name,s.spec.blast);R.last={weapon:s.id,...r};if(s.spec.tricolor)for(const h of r.hits){const e=world.enemies.find(e=>e.id===h.id);if(e?.alive){applyEnemyStatus(e,'slow',4);applyEnemyStatus(e,'burning',5);e.suppressed=Math.max(e.suppressed||0,2.6);e.v021Windup=null;}}R.flashes.push({pos:p,life:.5,tri:!!s.spec.tricolor});audio.noise(.26,.17,220);}
 function settle(s,victim=null){const p=s.armed.pos.slice(),jack=[...R.ground].reverse().find(g=>g.kind==='jack');
  if(s.spec.push)for(const e of world.enemies)if(e.alive&&dist2(e.pos,p)<s.spec.push){const d=vNorm([e.pos[0]-p[0],0,e.pos[2]-p[2]]);for(let k=0;k<8;k++)tryEnemyMove(e,d[0]*.5,d[2]*.5);e.v021Windup=null;e.suppressed=Math.max(e.suppressed||0,1.6);}
  if(s.spec.mark){let n=0;for(const e of world.enemies)if(e.alive&&dist2(e.pos,p)<s.spec.mark){e.b26Mark=20;n++;}toast(n?'Cochonnet : '+n+' cible(s) marquée(s), +25 % de dégâts.':'Cochonnet posé.');}
  else if(jack&&!victim&&s.w.thrown!=='cobble'){const m=M.measure(p,jack.pos);if(m.close)state.player.ap=Math.min(state.player.maxAp,state.player.ap+12);toast('Mesure : '+m.text+(m.close?' · bien pointé, +12 PA.':'.'),m.close?'good':undefined);}
  R.ground.push({ammo:s.ammo,kind:s.w.thrown,pos:p});R.last={weapon:s.id,hit:victim?.id||null,direct:s.direct,pos:p};}
 function strike(s,e){const v=Math.hypot(...s.armed.velocity),k=Math.min(1,v/s.spec.speed)*(s.direct?1.5:1),part=enemyHitParts(e).find(x=>x.id==='body')||enemyHitParts(e)[0];v020Impact(e,v020Damage(s.w,e,part,false)*k,part.id,false,s.w);if(s.spec.stun&&e.alive){e.suppressed=Math.max(e.suppressed||0,s.spec.stun);e.v021Windup=null;}hitMarker();audio.tone(620,.07,'square',.05,-180);}
 function fly(dt){sync();for(const e of world.enemies)if(e.b26Mark>0)e.b26Mark=Math.max(0,e.b26Mark-dt);for(const f of R.flashes)f.life-=dt;R.flashes=R.flashes.filter(f=>f.life>0);
  for(const s of R.shots.slice()){let left=Math.min(.25,dt),done=false;while(left>1e-6&&!done){const step=Math.min(.02,left);left-=step;
    if(s.spec.homing){let t=null,best=s.spec.homing;for(const e of world.enemies)if(e.alive&&robotType(e.type)){const d=dist2(e.pos,s.armed.pos);if(d<best){best=d;t=e;}}if(t){const d=vNorm([t.pos[0]-s.armed.pos[0],t.pos[1]+.9-s.armed.pos[1],t.pos[2]-s.armed.pos[2]]);for(let i=0;i<3;i++)s.armed.velocity[i]=s.armed.velocity[i]*(1-step*3)+d[i]*s.spec.speed*step*3;}}
    const wind=K.wind?.();if(wind)for(const i of[0,2])s.armed.velocity[i]+=wind[i]*step*.55;
    const r=O.advance(s.armed,step,MistralOrdnanceWorld.probe);s.armed=r.armed;if(s.armed.bounces)s.direct=false;
    const hit=Math.hypot(...s.armed.velocity)>2&&world.enemies.find(e=>e.alive&&dist2(e.pos,s.armed.pos)<(e.boss?1.1:.75)&&s.armed.pos[1]>e.pos[1]-.1&&s.armed.pos[1]<e.pos[1]+(e.boss?3:2));
    if(hit&&(s.spec.keep||s.spec.contact)){if(s.spec.contact)burst(s);else{strike(s,hit);settle(s,hit);}done=true;}
    else if(r.event==='explode'){if(s.spec.blast)burst(s);else settle(s);done=true;}
    else if(r.event==='lost'){if(s.spec.keep)R.ground.push({ammo:s.ammo,kind:s.w.thrown,pos:s.armed.pos.slice(),lost:true});done=true;}
    else if(s.spec.keep&&s.armed.bounces&&Math.hypot(...s.armed.velocity)<.35){settle(s);done=true;}
   }if(done)R.shots.splice(R.shots.indexOf(s),1);}
  for(const g of R.ground.slice())if(dist2(g.pos,state.player.pos)<1.7&&!g.lost){R.ground.splice(R.ground.indexOf(g),1);state.b26.out[g.ammo]=Math.max(0,(state.b26.out[g.ammo]||0)-1);if(!state.b26.out[g.ammo])delete state.b26.out[g.ammo];addAmmo(g.ammo,1);}
 }
 const update=updateStatus;updateStatus=function(dt){const r=update(...arguments);if(!K.ready()||!(dt>0)||V018.qaFreeze)return r;const s=state.b26,active=Object.keys(s.effects).length+Object.keys(s.after).length;if(active){const m=mods();if(m.regen)state.player.hp=Math.min(state.player.maxHp,state.player.hp+m.regen*dt);const k=Object.keys(s.effects).join()+'|'+Object.keys(s.after).join();state.b26=M.advance(s,dt);if(k!==Object.keys(state.b26.effects).join()+'|'+Object.keys(state.b26.after).join())computeDerived();}fly(dt);return r;};
 const TINT={boule:[.62,.64,.62],magnet:[.35,.42,.58],repulse:[.62,.34,.24],hollow:[.52,.46,.28],jack:[.82,.55,.22],cobble:[.46,.45,.42],tricolor:[.32,.4,.62],barricade:[.36,.3,.22]};
 const draws=collectDraws;collectDraws=function(...a){const out=draws(...a);sync();const put=(p,kind)=>{const c=TINT[kind],s=kind==='jack'?.09:kind==='barricade'?.26:.16;out.push({mesh:kind==='cobble'?'cube':kind==='tricolor'||kind==='barricade'?'cylinder':'sphere',pos:p.slice(),scale:[s,s,s],color:c,rotY:p[0]*3,emissive:kind==='jack'?.35:0,b26:kind});if(kind==='boule')out.push({mesh:'cylinder',pos:p.slice(),scale:[s*1.03,.012,s*1.03],color:[.25,.26,.26],rotY:0,b26:kind});};
  for(const s of R.shots)put(s.armed.pos,s.w.thrown);for(const g of R.ground)if(!g.lost)put(g.pos,g.kind);for(const e of world?.enemies||[])if(e.alive&&e.b26Mark>0)out.push({mesh:'cone',pos:[e.pos[0],e.pos[1]+(e.boss?3.3:2.3),e.pos[2]],scale:[.16,-.24,.16].map(Math.abs),color:[.95,.6,.2],emissive:.8,rotY:gameClock*2,b26:'mark'});
  for(const f of R.flashes){const k=1-f.life/.5;(f.tri?[[.25,.4,.95],[.95,.95,.95],[.95,.25,.2]]:[[.95,.55,.2]]).forEach((c,i)=>{const s=.4+k*(2.6-i*.6);out.push({mesh:'sphere',pos:[f.pos[0]+(i-1)*(f.tri?.5:0),f.pos[1],f.pos[2]],scale:[s,s,s],color:c,alpha:1-k,emissive:.7,rotY:0,b26:'flash'});});}return out;};

 /* Vue subjective : objet tenu en main plutôt qu'un fusil. */
 const FP=MistralFirstPerson,fam=FP.family,prof=FP.profile,geo=FP.geometry,VIEW={b26HailGun:['heavy','heavy'],b26Stapler:['industrial','industrial'],b26VoltMusket:['energy','energy'],b26Valmy:['rifle','rifle'],b26Citizen:['shotgun','break-action'],b26Guillotine:['blade','blade'],b26Briquet:['blade','blade'],b26Cleaver:['blade','blade'],b26Brushcutter:['blade','blade'],b26Pike:['melee','melee'],b26VoltFork:['melee','melee'],b26Mallet:['melee','melee'],b26Drum:['melee','melee']};
 for(const[id,v]of Object.entries(VIEW))WEAPONS[id].b26View=v;
 FP.family=(w={})=>w.thrown?'fist':w.b26View?w.b26View[0]:fam(w);FP.profile=(w={})=>w.thrown?'b26:'+w.thrown:w.b26View?w.b26View[1]:prof(w);
 FP.geometry=function(kind,p={}){if(!String(p.profile).startsWith('b26:'))return geo(kind,p);const what=p.profile.slice(4),mesh=geo('fist',{...p,profile:'fist'}),q=mesh.pose;mesh.profile=p.profile;mesh.faces=mesh.faces.filter(f=>!['powered-fist','fist-plate'].includes(f.tag));
  if(state.player.ammoClip<=0&&reloadTimer<=0)return mesh;const turn=v=>{const cz=Math.cos(q.roll),sz=Math.sin(q.roll),x=v[0]*cz-v[1]*sz,y=v[0]*sz+v[1]*cz,cp=Math.cos(q.pitch),sp=Math.sin(q.pitch),yy=y*cp-v[2]*sp,z=y*sp+v[2]*cp,cy=Math.cos(q.yaw),sy=Math.sin(q.yaw);return[q.origin[0]+x*cy+z*sy,q.origin[1]+yy,q.origin[2]-x*sy+z*cy];};
  let id=mesh.faces.reduce((n,f)=>Math.max(n,f.id),0)+1;const c=TINT[what]||TINT.boule,at=[.005,.005,.055],box=what==='cobble',r=what==='jack'?.028:what==='barricade'?.075:.052,rows=box?2:8,cols=box?4:12,P=(i,j)=>{const a=j/cols*Math.PI*2+(box?Math.PI/4:0);if(box)return turn([at[0]+Math.cos(a)*r*1.3,at[1]+(i?r:-r),at[2]+Math.sin(a)*r*1.3]);const t=i/rows*Math.PI;return turn([at[0]+Math.sin(t)*Math.cos(a)*r,at[1]-Math.cos(t)*r,at[2]+Math.sin(t)*Math.sin(a)*r]);};
  if(box){for(let j=0;j<4;j++)mesh.faces.push({points:[P(0,j),P(1,j),P(1,j+1),P(0,j+1)],color:c.map(v=>v*(j%2?.9:1)),tag:'held-throw',id:id++});mesh.faces.push({points:[0,3,2,1].map(j=>P(1,j)),color:c,tag:'held-throw',id:id++});mesh.faces.push({points:[0,1,2,3].map(j=>P(0,j)),color:c,tag:'held-throw',id:id++});}
  else for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const groove=what!=='jack'&&(i===3||i===5)&&j%2,tri=what==='tricolor'?(j<4?[.22,.34,.7]:j<8?[.85,.85,.8]:[.75,.2,.17]):c;const pts=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];mesh.faces.push({points:i===0?[pts[0],pts[1],pts[2]]:i===rows-1?[pts[0],pts[1],pts[3]]:pts,color:tri.map(v=>v*(groove?.62:1)),tag:'held-throw',id:id++});}return mesh;};

 V027_SUBS.data.materiel='MATÉRIEL';
 const SOURCE={merchant:id=>'En vente : '+(MERCHANTS[id]?.name||id),boss:id=>'Pris sur : '+(MistralBibleKit.speciesName?.(id)||'une menace majeure'),quest:id=>'Dossier : '+(MistralBibleKit.questName?.(id)||id),companion:id=>'Remis par : '+(COMPANIONS[id]?.fullName||id)};
 const data=v027Data;v027Data=function(c){if(V027.sub!=='materiel')return data(...arguments);const row=(id,d,owned)=>'<p><b>'+v027Escape(d.name)+'</b>'+(owned?' · EN POSSESSION':'')+'<br><small>'+v027Escape(d.desc)+' '+(owned||!d.source?'':v027Escape(Object.entries(d.source).map(([k,v])=>SOURCE[k](v)).join(' · ')))+'</small></p>';
  c.innerHTML='<div class="p27-long"><p class="p27-kicker">MATÉRIEL RÉGIONAL</p><h2>Armes, tenues et vivres</h2><p>Les boules et pavés lancés se ramassent en marchant dessus ; ceux que vous laissez reviennent au sac en quittant le lieu.</p><h3>Armes</h3>'+Object.entries(M.WEAPONS).map(([id,d])=>row(id,d,v026Owned(id))).join('')+'<h3>Tenues</h3>'+Object.entries(M.ARMORS).map(([id,d])=>row(id,d,v026Owned(id))).join('')+'<h3>Vivres</h3>'+Object.entries(M.FOODS).map(([id,d])=>row(id,d,v026Qty(id)>0)).join('')+'</div>';};
 const after=globalThis.v055OrdnanceAfterInit;globalThis.v055OrdnanceAfterInit=function(){after?.();Object.assign(window.__MISTRAL_DEBUG,{b26Info:()=>({ledger:copy(state.b26),mods:mods(),flying:R.shots.length,ground:R.ground.map(g=>({kind:g.kind,pos:g.pos})),last:copy(R.last)}),b26Use:use,b26Fire:()=>v020Emit(),b26Give:items=>{K.gives(items);updateHUD();return true;},b26Place:(seed,r)=>K.place(world,seed,null,r)});};
}
