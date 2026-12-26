/* Emblèmes propres à Mistral : objets inventés pour ce jeu, posés dans les lieux
   d'instance uniquement. Aucun n'est un équipement relevé de la ville réelle. */
const MistralIcons=(()=>{
 /* boîte : largeur, hauteur, profondeur de la collision ; le modèle a la même emprise. */
 const KINDS={
  cigalophone:{name:'Cigalophone',size:[1,2,.7],color:[.16,.36,.36]},
  cabanon:{name:'Cabanon de quai',size:[1.7,2.6,1.6],color:[.62,.38,.12]},
  mistralette:{name:'Mistralette',size:[2.8,1.45,1.5],color:[.56,.20,.13]},
  station:{name:'Station Cigale',size:[6.4,4,4.2],color:[.66,.60,.46]},
  gabian:{name:'Le Gabian',size:[6.6,3,8.8],color:[.64,.63,.58]},
  portique:{name:'Le Grand Portique',size:[3,8.4,5.4],color:[.62,.38,.10]},
  sardinette:{name:'La Sardinette',size:[1.05,2.1,1.05],color:[.42,.44,.45]}};
 const PLACES=[['cigalophone','panier'],['cigalophone','cinema'],['cigalophone','laciotat'],['cabanon','marseille'],['cabanon','ciotatport'],['cabanon','aubagne'],['mistralette','canebiere'],['mistralette','cassis'],['mistralette','gemenos'],
  ['station','huveaune'],['station','aubagnegare'],['gabian','garlaban'],['portique','drydock'],['sardinette','marseille'],['sardinette','laciotat'],['sardinette','aubagne'],['sardinette','longchamp'],['sardinette','cassis']].map(([kind,zone])=>({id:kind+':'+zone,kind,zone}));
 const LOOT={cabanon:{water:2,cloth:1},mistralette:{fuelCell:1,scrap:3},gabian:{circuitry:3,steelPlate:2,fuelCell:1}};
 const SARDINES={marseille:'« Bouchez le port, pas vos artères : une boîte par jour. » Slogan de la Conserverie du Large, 2074.',laciotat:'« La Sardinette ne coule jamais : elle est déjà au fond. » La lanterne a été recollée trois fois.',aubagne:'Quelqu’un tricote un bonnet neuf à la statue chaque hiver. La laine est récente.',longchamp:'La plaque promet une boîte gratuite aux enfants sages. La date limite est passée de deux siècles.',cassis:'Des arêtes sont rangées au pied du socle, par taille. Un rite, ou un chat méthodique.'};
 /* Mélodies composées ici : degrés d'une gamme et durées, jouées par le synthétiseur du jeu. */
 const TUNES=[{name:'Valse du bassin',beat:.30,scale:[0,2,3,5,7,8,10],notes:[[0,2],[2,1],[4,3],[3,2],[2,1],[1,3],[2,2],[4,1],[6,3],[5,2],[3,1],[4,3],[7,2],[6,1],[4,3],[5,1],[3,1],[1,1],[0,3]]},
  {name:'Marche des dockers',beat:.24,scale:[0,2,4,5,7,9,11],notes:[[0,1],[0,1],[4,2],[3,1],[2,1],[1,2],[2,1],[3,1],[5,2],[4,4],[0,1],[2,1],[4,2],[7,1],[5,1],[3,2],[1,1],[4,1],[0,4]]},
  {name:'Sieste au vent',beat:.36,scale:[0,2,4,7,9],notes:[[4,3],[3,1],[2,2],[1,2],[2,3],[4,1],[6,4],[5,2],[3,2],[4,3],[2,1],[1,2],[0,2],[1,2],[0,4]]}];
 const fresh=()=>({schema:1,taken:{},seen:{},day:{},lit:false,reward:false});
 function migrate(raw){const out=fresh(),ok=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};for(const p of PLACES){if(ok.taken?.[p.id]===true)out.taken[p.id]=true;if(ok.seen?.[p.id]===true)out.seen[p.id]=true;const d=ok.day?.[p.id];if(Number.isInteger(d)&&d>=0&&d<1e6)out.day[p.id]=d;}out.lit=ok.lit===true;out.reward=ok.reward===true;return out;}
 const sardines=s=>PLACES.filter(p=>p.kind==='sardinette'&&s.seen[p.id]).length;
 function melody(i){const t=TUNES[i%TUNES.length];let at=0;return t.notes.map(([d,n])=>{const f=220*2**((t.scale[d%t.scale.length]+12*Math.floor(d/t.scale.length))/12),r={at,freq:f,length:n*t.beat*.92};at+=n*t.beat;return r;});}
 return{KINDS,PLACES,LOOT,SARDINES,TUNES,LIGHT:{fuelCell:2,circuitry:2},fresh,migrate,sardines,melody};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralIcons;

if(typeof window!=='undefined'&&typeof baseState==='function'){
 const M=MistralIcons,K=MistralBibleKit,day=()=>state.b28.day,R={until:0,tune:0};
 ITEM_VALUES.cigalade=14;V027_AID_DESC.cigalade='Limonade tiède au thym de la Station Cigale : +8 PV, +15 PA.';
 const label=itemLabel;itemLabel=function(id){return id==='cigalade'?'Cigalade':label(id);};
 const base=baseState;baseState=function(...a){const s=base(...a);s.v081Icons=M.fresh();return s;};
 const migration=migrateState;migrateState=function(input={}){const s=migration(input);s.v081Icons=M.migrate(input.v081Icons);return s;};state=migrateState(state);if(world&&typeof v049Own==='function')v049Own(world);
 const leave=()=>({text:'S’éloigner.',onChoose:closeDialogue}),say=(p,text,list=[])=>openDialogue(speaker(M.KINDS[p.kind].name,'Emblème du port','PO'),text,[...list,leave()]);
 const take=(p,text)=>({text,condition:()=>!state.v081Icons.taken[p.id],lockText:'Déjà vidé.',onChoose:()=>{K.atomic(()=>{if(state.v081Icons.taken[p.id])return false;state.v081Icons.taken[p.id]=true;K.gives(M.LOOT[p.kind]);});closeDialogue();}});
 function play(){audio.ensure();const c=audio.ctx,i=R.tune++;if(!c||c.currentTime<R.until)return null;for(const n of M.melody(i)){const at=c.currentTime+.05+n.at;R.until=at+n.length;for(const[k,g]of[[1,.05],[2,.018],[3.01,.008]]){const o=c.createOscillator(),v=c.createGain();o.type='triangle';o.frequency.value=n.freq*k;v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(g,at+.02);v.gain.exponentialRampToValueAtTime(.0004,at+n.length);o.connect(v).connect(audio.master);o.start(at);o.stop(at+n.length+.02);}}return M.TUNES[i%M.TUNES.length].name;}
 const USE={
  cigalophone:p=>say(p,'Une cigale de laiton, deux élytres de verre, trois airs dans le ventre.',[{text:'Glisser une capsule et écouter.',condition:()=>K.has({caps:1}),lockText:'Une capsule requise.',onChoose:()=>{closeDialogue();if(R.until>(audio.ctx?.currentTime||0))return toast('Le morceau n’est pas fini.');if(K.atomic(()=>K.pays({caps:1}))){const n=play();toast(n?'Cigalophone : '+n+'.':'La mécanique tourne, mais aucun son ne sort de cet appareil.');}}}]),
  cabanon:p=>say(p,'Un bathyscaphe scellé debout dans le béton. La notice garantit « une nuit au calme, sauf avis contraire de la mer ».',[{text:'S’enfermer une heure.',condition:()=>!(world.enemies||[]).some(e=>e.alive&&e.alerted),lockText:'Impossible : on vous cherche.',onChoose:()=>{K.atomic(()=>{state.worldTime=(state.worldTime+1)%24;});closeDialogue();toast('Une heure passe derrière le hublot.');}},take(p,'Vider le coffre sous le siège.')]),
  mistralette:p=>say(p,'Trois roues, une porte, une pile. La brochure annonçait « le vent pour tous ».',[take(p,'Démonter ce qui sert encore.')]),
  gabian:p=>say(p,'Planeur de liaison des secours en mer. Il s’est posé ici sans une égratignure ; l’équipage est reparti à pied, en rang, et a laissé un mot : « On revient avec de l’huile. »',[take(p,'Prélever les pièces de la soute.')]),
  station:p=>say(p,'Deux bornes à cellules et une glacière. L’hélice du mât grince encore quand le vent se lève.',[{text:'Tirer la charge du jour (2 cellules).',condition:()=>state.v081Icons.day[p.id]!==day(),lockText:'Borne vide jusqu’à demain.',onChoose:()=>{K.atomic(()=>{state.v081Icons.day[p.id]=day();K.gives({cells:2});});closeDialogue();}},{text:'Acheter une Cigalade (18 capsules).',condition:()=>K.has({caps:18}),lockText:'18 capsules requises.',onChoose:()=>{K.atomic(()=>{if(!K.pays({caps:18}))return false;K.gives({cigalade:1});});USE.station(p);}}]),
  portique:p=>say(p,state.v081Icons.lit?'Son phare balaie la cale. Il ne marchera plus, mais il veille.':'Une grue de quai à qui l’on a donné des jambes, puis un poste de garde, puis un nom. Le phare est mort ; les bras tiennent encore.',[{text:'Réalimenter le phare ('+K.cost(M.LIGHT)+').',condition:()=>!state.v081Icons.lit&&K.has(M.LIGHT),lockText:state.v081Icons.lit?'Le phare fonctionne.':K.cost(M.LIGHT)+' requis.',onChoose:()=>{if(K.atomic(()=>{if(state.v081Icons.lit||!K.pays(M.LIGHT))return false;state.v081Icons.lit=true;gainXP(120,'Phare du Portique');})){glow(world);toast('Le phare du Grand Portique se rallume.','good');}closeDialogue();}}]),
  sardinette:p=>{const s=state.v081Icons,total=M.PLACES.filter(q=>q.kind==='sardinette').length;if(!s.seen[p.id])K.atomic(()=>{s.seen[p.id]=true;gainXP(20,'La Sardinette');if(M.sardines(s)===total&&!s.reward){s.reward=true;K.gives({cigalade:3,caps:80});toast('Cinq Sardinettes saluées : 3 Cigalades et 80 capsules trouvées dans le socle.','good');}});say(p,M.SARDINES[p.zone]+' ('+M.sardines(state.v081Icons)+'/'+total+' statues saluées)');}};
 function drink(){if(!(v026Qty('cigalade')>0)||state.player.hp<=0)return false;const ok=K.atomic(()=>{const p=state.player;if(!K.pays({cigalade:1}))return false;p.hp=Math.min(p.maxHp,p.hp+8);p.ap=Math.min(p.maxAp,p.ap+15);});if(ok){toast('Cigalade : thym, bulles, regrets.','good');updateHUD();}return ok;}
 const category=v026Category;v026Category=id=>id==='cigalade'?'aid':category(id);
 const mass=v026Mass;v026Mass=id=>id==='cigalade'?.4:mass(id);
 const description=v026Description;v026Description=id=>id==='cigalade'?V027_AID_DESC.cigalade:description(id);
 const inventoryUse=useInventoryItem;useInventoryItem=function(id){return id==='cigalade'?drink():inventoryUse(...arguments);};
 const bagUse=v026Use;v026Use=function(id){return id==='cigalade'?V026.open&&mode==='SALVAGE'&&drink():bagUse(...arguments);};
 /* Le phare annoncé par le dialogue existe vraiment dans la scène, y compris après rechargement. */
 function glow(w){const at=w?.v081?.portique;if(!at||w.v081.lamp||!state.v081Icons.lit)return;w.v081.lamp=true;addPart(w,'sphere',[at[0],at[1]+7.86,at[2]-1.15],[.5,.5,.2],[1,.82,.46],0,{emissive:1.6});}
 const build=buildWorld;buildWorld=function(zone){const w=build(...arguments);if(!w||w.geoMacro||w.isShelter||V046?.lab||w.v081)return w;w.v081={};
  for(const p of M.PLACES){if(p.zone!==zone)continue;const k=M.KINDS[p.kind],[W,H,D]=k.size,big=Math.max(W,D)/2,pos=spot(w,p,big);if(!pos)continue;const[x,y,z]=pos,at=w.staticDraws.length,thin=p.kind==='station'||p.kind==='gabian';
   addPart(w,'cube',[x,y+(thin?H*.85:H/2),z],[W,thin?H*.12:H,D],k.color);if(thin)addPart(w,'cube',[x,y+H*.4,z],[W*.3,H*.7,D*.25],k.color);
   v080Tag(w,at,[v080At(x,y,z,0,0,0,0,p.kind,1,p.kind==='portique'||p.kind==='gabian'?Math.PI/2:0)]);
   const solid=(ox,oz,a,b)=>addCollider(w,x+ox,z+oz,a,b,{id:'v081:'+p.id,minY:y,maxY:y+H});
   if(p.kind==='station'){solid(-.95,-.55,.8,.6);solid(.95,-.55,.8,.6);solid(-2.2,1,1.7,1.2);solid(2.75,1.2,.3,.3);}else if(p.kind==='gabian')solid(0,0,2,6.4);else if(p.kind==='portique'){solid(-2.1,0,1.2,3);solid(2.1,0,1.2,3);}else solid(0,0,W,D);
   w.v081[p.kind]=pos;addInteract(w,'v081:'+p.id,[x,y+1.2,z-(p.kind==='station'?.9:D/2)],k.name,()=>{if(K.ready())USE[p.kind](p);},{radius:p.kind==='portique'||p.kind==='gabian'?4.2:2.6,kind:'object',priority:.4});}
  glow(w);return w;};
 /* Emprise entièrement libre et atteignable, sinon l'objet n'est pas posé. */
 function spot(w,p,big){for(const r of[9,14,20,28]){const pos=K.place(w,'v081:'+p.id+r,null,r,big+1.6);if(!pos)continue;const g=K.grid(w);let ok=true;for(let a=-big-.8;a<=big+.8&&ok;a+=1.2)for(let b=-big-.8;b<=big+.8;b+=1.2){const h=detailGround(w,pos[0]+a,pos[2]+b);if(!g.at(pos[0]+a,pos[2]+b)||!Number.isFinite(h)||Math.abs(h-pos[1])>.35){ok=false;break;}}if(ok)return pos;}return null;}
 const after=globalThis.v055OrdnanceAfterInit;globalThis.v055OrdnanceAfterInit=function(){after?.();Object.assign(window.__MISTRAL_DEBUG,{v081Info:()=>({ledger:JSON.parse(JSON.stringify(state.v081Icons)),here:(world?.interactables||[]).filter(i=>i.id.startsWith('v081:')).map(i=>({id:i.id.slice(5),pos:i.pos.slice()})),lamp:!!world?.v081?.lamp}),v081Drink:drink,v081Use:id=>world.interactables.find(i=>i.id==='v081:'+id)?.onInteract?.()});};
}
