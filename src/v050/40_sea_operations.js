/* Opérations en mer (bible §22 et §24) : quatre sorties de secours en baie, puis le pavillon
   sous lequel la flottille continue. Baie d'instance inventée : ni port ni navire relevés. */
const MistralSea=(()=>{
 const OPS=[
  {id:'remorque',name:'La Bonne Excuse',brief:'Un pointu dérive, moteur noyé. L’approcher, passer la remorque avec E, puis le ramener au relais sans forcer l’allure.',steps:'Ramener le pointu',
   done:'« Je n’étais pas en panne, je réfléchissais. » Titin Escoffier s’amarre au relais. Son pointu ne repartira plus sans vous le devoir.',gives:{caps:45,food:2}},
  {id:'colis',name:'Trois colis à la mer',brief:'Le mistral a jeté trois colis de pansements par-dessus bord. Passer contre chacun à petite allure pour les hisser.',steps:'Hisser les trois colis',
   done:'Les trois colis sont secs, ou presque. L’étiquette disait « ne pas mouiller » en quatre langues.',gives:{caps:30,stimpak:2}},
  {id:'chaland',name:'Le chaland des malades',brief:'Le chaland de soins part vers l’Île Verte. Le précéder, et désamorcer chaque mine en restant à côté, presque à l’arrêt.',steps:'Escorter le chaland',
   done:'Le chaland est mouillé sous la balise de l’Île Verte. À bord, quelqu’un applaudit avec une seule main. L’autre est dans le plâtre.',gives:{caps:60,fuelCell:1}},
  {id:'peage',name:'Le péage flottant',brief:'Une guérite d’autoroute a pris la mer et fait payer les naufragés. La rattraper à pleins gaz (Maj), puis rester bord à bord.',steps:'Arrêter le péage flottant',
   done:'Le percepteur lève sa barrière et les deux mains. « Vous avez la monnaie ? »',gives:{caps:40}}];
 const FLAGS=[
  {flag:'amiraute',name:'Amirauté du Levant',rep:['continuite',3],who:'Commandant Achille Roubaud',role:'Officier de l’Amirauté',line:'« Un secours qu’on n’a pas inscrit, c’est un bruit dans l’eau. Donnez-nous la flottille : chaque sortie aura son heure, son nom et son responsable. »',cede:'« D’accord. On sort d’abord, on écrit ensuite. Même si la fiche est mouillée. Surtout si la fiche est mouillée. »',after:'La vedette patrouille, registre à bord. Les autres bateaux restent amarrés au relais.'},
  {flag:'francs',name:'Francs du Large',rep:['francs',3],who:'Colombe Estérel',role:'Patronne de barque',line:'« Tout pavillon de secours doit être aidé. Après le sauvetage, tout se négocie. C’est notre loi, elle tient sur une rame. On l’a d’ailleurs gravée sur une rame. »',cede:'« Le prix, on le dira avant. Et ceux qui n’ont rien ne paieront rien. Ma mère va me renier, elle avait un yacht de principe. »',after:'Les barques sortent au premier cri. La vedette reste amarrée au relais, moteur froid.'},
  {flag:'charte',name:'Pavillon commun',after:'Tous les bateaux patrouillent ensemble. La fiche se remplit au retour, et le prix est peint sur la coque : « rien, si vous n’avez rien ».'}];
 const FATES={recrue:'Le percepteur rejoint la flottille. Sa barrière reste levée ; il la salue chaque matin.',saisie:'Le péage est saisi et amarré au relais. Le percepteur demande un reçu.'};
 const own=(o,k)=>Object.hasOwn(o,k),fresh=()=>({schema:1,done:0,open:false,got:[],fate:null,heard:[],flag:null,day:-1}),op=s=>OPS[s.done]||null,three=v=>Array.isArray(v)?[0,1,2].filter(i=>v.includes(i)):[];
 function migrate(raw){const out=fresh(),r=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};out.done=Number.isInteger(r.done)?Math.max(0,Math.min(OPS.length,r.done)):0;
  if(out.done<OPS.length){out.open=r.open===true;if(out.open&&[1,2].includes(out.done))out.got=three(r.got);return out;}
  out.fate=own(FATES,r.fate)?r.fate:null;out.heard=[0,1].filter(i=>Array.isArray(r.heard)&&r.heard.includes(i));if(out.fate&&([0,1].includes(r.flag)||r.flag===2&&out.heard.length===2)){out.flag=r.flag;if(Number.isInteger(r.day)&&r.day>=-1&&r.day<1e6)out.day=r.day;}return out;}
 const open=s=>op(s)&&!s.open?{...s,open:true}:s;
 const take=(s,i)=>s.open&&[1,2].includes(s.done)&&[0,1,2].includes(i)&&!s.got.includes(i)?{...s,got:[...s.got,i].sort()}:s;
 /* `proof` : arrivée ou arrêt constatés dans la scène ; colis et mines se lisent aussi dans l'état. */
 const finish=(s,proof)=>s.open&&proof===true&&(![1,2].includes(s.done)||s.got.length===3)?{...s,done:s.done+1,open:false,got:[]}:s;
 const judge=(s,f)=>s.done===OPS.length&&!s.fate&&own(FATES,f)?{...s,fate:f}:s;
 const hear=(s,i)=>s.fate&&s.flag===null&&[0,1].includes(i)&&!s.heard.includes(i)?{...s,heard:[...s.heard,i].sort()}:s;
 const settle=(s,f)=>s.fate&&s.flag===null&&([0,1].includes(f)||f===2&&s.heard.length===2)?{...s,flag:f}:s;
 const service=(s,day)=>s.flag!==null&&day>s.day?{...s,day}:s;
 /* Qui navigue et qui reste à quai. La scène et les textes lisent la même liste. */
 function fleet(s){const sail=s.flag===null?[]:s.flag===0?['vedette']:s.flag===1?['pointu']:['vedette','pointu'];if(s.flag!==null&&s.flag!==0&&s.fate==='recrue')sail.push('peage');
  const moored=['vedette'];if(s.done>0)moored.push('pointu');if(s.fate)moored.push('peage');return{sail,moored:moored.filter(b=>!sail.includes(b)),chaland:s.done>2};}
 const turn=a=>Math.atan2(Math.sin(a),Math.cos(a)),gap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
 /* Remorque : le bateau tiré ne bouge que si le bout est tendu, et vient dans l'axe. */
 function tow(boat,hook,len,dt){const d=gap(boat.pos,hook);if(d<=len)return false;const k=(d-len)/d,to=Math.atan2(hook[0]-boat.pos[0],-(hook[2]-boat.pos[2]));boat.pos=[boat.pos[0]+(hook[0]-boat.pos[0])*k,0,boat.pos[2]+(hook[2]-boat.pos[2])*k];boat.h=turn(boat.h+turn(to-boat.h)*Math.min(1,dt*1.6));return true;}
 const length=p=>p.slice(1).reduce((n,q,i)=>n+gap(p[i],q),0);
 /* Point et cap à la distance s d'une route ; le cap vise un peu plus loin pour arrondir les virages. */
 function along(p,s){const at=v=>{let r=Math.max(0,v);for(let i=1;i<p.length;i++){const l=gap(p[i-1],p[i]);if(r<=l||i===p.length-1){const k=l?Math.min(1,r/l):0;return[p[i-1][0]+(p[i][0]-p[i-1][0])*k,0,p[i-1][2]+(p[i][2]-p[i-1][2])*k];}r-=l;}return p[0].slice();};
  const a=at(s-3),b=at(s+3),q=at(s);return{pos:[(a[0]+b[0]+q[0]*2)/4,0,(a[2]+b[2]+q[2]*2)/4],h:Math.atan2(b[0]-a[0],-(b[2]-a[2]))};}
 /* Route libre entre deux points, sur une grille de S mètres, puis tendue entre points visibles. */
 function route(clear,a,b,[x0,x1,z0,z1],S=4){const nx=Math.floor((x1-x0)/S),nz=Math.floor((z1-z0)/S),at=(i,j)=>[x0+(i+.5)*S,0,z0+(j+.5)*S],ok=new Int8Array(nx*nz).fill(-1),free=(i,j)=>{if(i<0||j<0||i>=nx||j>=nz)return false;const k=i*nz+j;if(ok[k]<0){const p=at(i,j);ok[k]=clear(p[0],p[2])?1:0;}return!!ok[k];};
  const cell=p=>{const i=Math.floor((p[0]-x0)/S),j=Math.floor((p[2]-z0)/S);for(let r=0;r<12;r++)for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++)if(Math.max(Math.abs(u),Math.abs(v))===r&&free(i+u,j+v))return[i+u,j+v];return null;},s=cell(a),e=cell(b);if(!s||!e)return null;
  const from=new Int32Array(nx*nz).fill(-1),q=[s[0]*nz+s[1]],end=e[0]*nz+e[1];from[q[0]]=q[0];for(let n=0;n<q.length&&from[end]<0;n++){const i=Math.floor(q[n]/nz),j=q[n]%nz;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])if(free(i+u,j+v)&&free(i+u,j)&&free(i,j+v)){const k=(i+u)*nz+j+v;if(from[k]<0){from[k]=q[n];q.push(k);}}}
  if(from[end]<0)return null;const raw=[];for(let k=end;;k=from[k]){raw.unshift(at(Math.floor(k/nz),k%nz));if(k===from[k])break;}
  const see=(p,r)=>{const n=Math.ceil(gap(p,r)/1.5);for(let k=0;k<=n;k++)if(!clear(p[0]+(r[0]-p[0])*k/n,p[2]+(r[2]-p[2])*k/n))return false;return true;},out=[raw[0]];for(let i=0;i<raw.length-1;){let j=raw.length-1;while(j>i+1&&!see(raw[i],raw[j]))j--;out.push(raw[j]);i=j;}return out;}
 return{OPS,FLAGS,FATES,fresh,migrate,op,open,take,finish,judge,hear,settle,service,fleet,turn,gap,tow,length,along,route};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MistralSea;

/* Sillages lus par l'eau : [x, z, cap, vitesse, demi-longueur, demi-largeur], six bateaux au plus. */
const V102={wakes:[],at(cam){const a=new Float32Array(24),b=new Float32Array(12);this.wakes.slice(0,6).forEach((w,i)=>{a.set([w[0]-cam[0],w[1]-cam[2],w[2],w[3]],i*4);b.set([w[4],w[5]],i*2);});return{uWake:a,uHull:b};}};

if(typeof window!=='undefined'&&typeof baseState==='function'){
 const M=MistralSea,K=MistralBibleKit,S=()=>state.v102Sea,HULL={skiff:[3.1,1.25],pointu:[2.5,1.1],vedette:[5.5,1.8],chaland:[6.3,2.5],peage:[3.8,1.5]},ASSET={skiff:'m_skiff',pointu:'barque',vedette:'m_vedette',chaland:'m_chaland',peage:'m_peage'};
 const base=baseState;baseState=function(...a){const s=base(...a);s.v102Sea=M.fresh();return s;};
 const migration=migrateState;migrateState=function(input={}){const s=migration(input);s.v102Sea=M.migrate(input.v102Sea);return s;};state=migrateState(state);if(world&&typeof v049Own==='function')v049Own(world);
 const act=next=>next!==S()&&(state.v102Sea=next,true),here=()=>world?.v102,current=()=>S().open?M.op(S())?.id:null,leave={text:'Reprendre la barre.',onChoose:closeDialogue},fwd=h=>[Math.sin(h),0,-Math.cos(h)];

 /* ---- Scène ---- */
 /* Décor de la baie : les bouées de chenal n'ont pas à former une forêt. */
 function thin(w){const kept=[],drop=new Set(),signs=w.interactables.filter(i=>i.id.startsWith('subzone-')).map(i=>i.pos);for(const d of w.staticDraws){const q=d.v080?.list?.[0];if(q?.asset!=='buoy'||drop.has(d.v080)||kept.includes(d.v080))continue;const sign=signs.some(p=>M.gap(p,q.pos)<1);if(sign||!kept.some(t=>M.gap(t.list[0].pos,q.pos)<24))kept.push(d.v080);else drop.add(d.v080);}w.staticDraws=w.staticDraws.filter(d=>!drop.has(d.v080));}
 function sea(w){const solid=w.colliders.map(c=>[c.minX,c.maxX,c.minZ,c.maxZ]);for(const d of w.staticDraws){const s=d.scale,r=Math.max(s[0],s[2])/2;if(r<40&&d.pos[1]+s[1]/2>.1&&d.v080?.list?.[0]?.asset!=='buoy')solid.push([d.pos[0]-r,d.pos[0]+r,d.pos[2]-r,d.pos[2]+r]);}const reefs=w.hazards.map(h=>[h.x,h.z,h.radius]),[x0,x1,z0,z1]=w.bounds;
  return(x,z,m=3.6)=>x>x0+m&&x<x1-m&&z>z0+m&&z<z1-m&&!solid.some(c=>x>c[0]-m&&x<c[1]+m&&z>c[2]-m&&z<c[3]+m)&&!reefs.some(h=>Math.hypot(x-h[0],z-h[1])<h[2]+m);}
 function near(clear,x,z,m=3.6){for(let r=0;r<44;r+=3)for(let k=0;k<(r?12:1);k++){const p=[x+Math.cos(k*.5236)*r,0,z+Math.sin(k*.5236)*r];if(clear(p[0],p[2],m))return p;}return null;}
 const build=buildWorld;buildWorld=function(zone){const w=build(...arguments);if(!w||zone!=='mer'||w.v102||V046?.lab)return w;thin(w);
  // Les objets de la route d'origine gardent leur place et leur rôle ; seul leur corps change.
  const dress=(x,z,item)=>{const tag={list:[item],keep:false,frame:-1,ok:false};for(const d of w.staticDraws)if(Math.abs(d.pos[0]-x)<.01&&Math.abs(d.pos[2]-z)<.01&&d.scale[0]<2)d.v080=tag;};
  for(const h of w.hazards)if(/^mine-/.test(h.id))dress(h.x,h.z,v080At(h.x,-.1,h.z,h.x,0,0,0,'m_mine',1));dress(0,-108,v080At(0,-.7,-108,0,0,0,0,'buoy',2));dress(46,-4,v080At(46,-.7,-4,0,0,0,0,'buoy',1.4));
  // Plateformes du large : épaves et pontons, enfin solides.
  w.staticDraws.forEach((d,i)=>{const q=w.staticDraws[i+1],s=d.scale;if(s[0]!==13||s[1]!==.35||s[2]!==8||q?.scale[1]!==2.8)return;const[x,,z]=d.pos,n=w.v102Rafts=(w.v102Rafts||0)+1;d.v080=q.v080={list:[n%2?v080At(x,0,z,d.rotY,0,0,0,'m_epave',1,Math.PI/2):v080At(x,0,z,d.rotY,0,0,0,'m_ponton',1)],keep:false,frame:-1,ok:false};for(const e of[-3.6,0,3.6])addCollider(w,x+Math.cos(d.rotY)*e,z-Math.sin(d.rotY)*e,5,5,{id:'v102:raft',minY:-1,maxY:4});});
  const clear=sea(w),P=near(clear,24,88,9);if(!P)return w;const[x,,z]=P,at=w.staticDraws.length;addBox(w,[x,.62,z],[12,.16,7],COLORS.ochre);addBox(w,[x-2.9,1.95,z-1.6],[3.5,2.5,2.4],COLORS.clothTan);v080Tag(w,at,[v080At(x,0,z,0,0,0,0,'m_ponton')]);addCollider(w,x,z,12.4,7.4,{id:'v102:relais',minY:-1,maxY:4});addFloorZone(w,x,z,12,7,.7,{priority:4});const wide=(a,b)=>clear(a,b,4.2)&&Math.hypot(a-x,b-z)>13;
  const h=w.v102={clear:wide,pos:[x,0,z],loop:null,lane:null,mines:[],drops:[],boats:{}};
  M.FLAGS.slice(0,2).forEach((f,i)=>{const n=addHumanNPC(w,'v102:'+f.flag,f.who,f.role,[x+1.9+i*1.5,.7,z+1.5],i?[.54,.40,.26]:[.16,.20,.32],{dialogue:'v102:'+f.flag,yaw:0});n.v102=true;});
  h.berth={vedette:{pos:[x,0,z-6.6],h:Math.PI/2},pointu:{pos:[x+8.4,0,z+.4],h:0},peage:{pos:[x-9,0,z-.6],h:0}};
  h.adrift=near(wide,-46,34);h.drops=[[-20,58],[44,26],[-6,-14]].map(p=>near(wide,...p));
  h.lane=M.route(wide,[x-6,0,z+14],[8,0,-92],w.bounds);if(h.lane){const L=M.length(h.lane);h.mines=[.28,.52,.78].map(k=>M.along(h.lane,L*k).pos);}
  const ring=[[-44,46],[-34,4],[-40,-40],[2,-66],[38,-22],[42,16],[20,44]].map(p=>near(wide,...p)),loop=[];if(ring.every(Boolean))for(let i=0;i<ring.length;i++){const leg=M.route(wide,ring[i],ring[(i+1)%ring.length],w.bounds);if(!leg){loop.length=0;break;}loop.push(...leg.slice(0,-1));}h.loop=loop.length?[...loop,loop[0]]:null;
  if(!h.adrift||h.drops.some(p=>!p)||!h.lane||!h.loop){w.v102=null;return w;}
  addInteract(w,'v102:relais',[x,1.2,z],'Relais des Secours',relay,{radius:13,priority:-2});h.aim=addInteract(w,'v102:cible',[x,1,z],'',use,{radius:9,priority:3,condition:()=>!!order()});
  (w.ambient??=[]).push({type:'v102',base:h.pos});return w;};

 /* ---- État de la sortie en cours. Il repart de son début si l'on quitte la baie ; colis et mines déjà faits restent faits. ---- */
 const R={world:null,done:-1};
 function sync(){const h=here(),s=S();if(R.world===world&&R.done===s.done&&R.open===s.open)return;Object.assign(R,{world,done:s.done,open:s.open,rope:false,strain:0,go:false,s:0,hold:0,side:0,met:false,cue:2,boat:null,mine:-1});const id=current();
  world.hazards=world.hazards.filter(q=>q.kind!=='v102');if(id==='remorque')R.boat={pos:h.adrift.slice(),h:2.2};if(id==='chaland'){R.s=0;const done=s.got.length;if(done)R.s=Math.max(0,M.length(h.lane)*[0,.28,.52,.78][done]-2);R.go=done>0;h.mines.forEach((p,i)=>{if(!s.got.includes(i))world.hazards.push({id:'v102-mine-'+i,x:p[0],z:p[2],radius:2.7,rad:0,damage:0,vehicleDamage:16,label:'Mine dérivante',kind:'v102'});});}if(id==='peage')R.s=M.length(h.loop)*.5;}
 const barge=()=>M.along(here().lane,R.s),toll=()=>{const L=M.length(here().loop);return M.along(here().loop,((R.s%L)+L)%L);};
 const target=()=>{const h=here(),id=current();if(!h||!id)return null;if(id==='remorque')return R.rope?h.pos:R.boat?.pos;if(id==='colis')return h.drops.filter((_,i)=>!S().got.includes(i)).sort((a,b)=>M.gap(a,state.player.pos)-M.gap(b,state.player.pos))[0]||h.pos;if(id==='chaland')return R.go?h.mines.find((_,i)=>!S().got.includes(i))||barge().pos:barge().pos;return toll().pos;};
 const order=()=>{const id=current();return id==='remorque'?R.rope?null:'Passer la remorque à La Bonne Excuse':id==='chaland'&&!R.go?'Donner le départ au chaland':null;};
 function use(){if(!K.ready())return;const id=current();if(id==='remorque'){R.rope=true;R.strain=0;audio.noise(.2,.1,320);toast('Remorque tournée : allure modérée, sinon le bout casse.','good');}else if(id==='chaland'){R.go=true;audio.tone(150,.7,'sawtooth',.05,0);toast('Le chaland appareille. Restez à moins de 26 mètres.','good');}}
 function finish(){const o=M.op(S());if(!K.atomic(()=>{if(!act(M.finish(S(),true)))return false;gainXP(80,o.name);K.gives(o.gives);}))return false;if(o.id==='peage')achievement('v102-secours','Tout pavillon de secours');audio.heal();toast(o.name+' : '+K.cost(o.gives)+'.','good');updateQuestUI(false);sync();say(o.done,o.id==='peage'?judgement():[leave]);return true;}
 const say=(text,list=[leave],who=speaker('Relais des Secours','VHF · CANAL 16','RS'))=>openDialogue(who,text,list);
 const judgement=()=>Object.entries({recrue:'« Gardez le bateau. Changez de métier. »',saisie:'« Moteur coupé. Au relais. »'}).map(([id,text])=>({text,onChoose:()=>{if(!K.atomic(()=>{if(!act(M.judge(S(),id)))return false;repChange(id==='recrue'?'francs':'continuite',1);}))return closeDialogue();sync();say(M.FATES[id]+' Au relais, deux officiers de secours attendent maintenant votre avis sur la suite.');updateQuestUI(false);}}));
 function tick(dt){const h=here();if(!h)return;sync();const s=S(),id=current(),p=state.player.pos,v=state.vehicle;
  if(id==='remorque'&&R.rope){const f=fwd(state.player.yaw);if(M.tow(R.boat,[p[0]-f[0]*3,0,p[2]-f[2]*3],6.5,dt)){v.speed*=Math.pow(.72,dt);R.strain=Math.max(0,R.strain+(Math.abs(v.speed)>3.4?dt:-dt));if(R.strain>1.4){R.rope=false;R.strain=0;audio.noise(.16,.16,900);toast('La remorque a cassé : revenir au pointu, et moins vite.','bad');}}
   if(M.gap(R.boat.pos,h.pos)<23)return finish();}
  if(id==='colis')h.drops.forEach((q,i)=>{if(s.got.includes(i)||M.gap(p,q)>5)return;if(Math.abs(v.speed)>3){if((R.fast=(R.fast||0)-dt)<=0){R.fast=3;toast('Trop vite pour hisser : ralentir.','bad');}return;}if(K.atomic(()=>act(M.take(S(),i)))){audio.noise(.3,.12,260);toast('Colis hissé : '+S().got.length+' sur 3.','good');updateQuestUI(false);if(S().got.length===3)finish();}});
  if(id==='chaland'&&R.go){const b=barge(),i=h.mines.findIndex((_,k)=>!s.got.includes(k)),m=h.mines[i],far=M.gap(p,b.pos)>26,stop=m&&M.gap(b.pos,m)<11;if(far!==R.far){R.far=far;if(far)toast('Trop loin : le chaland vous attend.','bad');}if(!far&&!stop)R.s+=2.8*dt;
   if(m&&M.gap(p,m)<8.5&&Math.abs(v.speed)<1.1){R.hold+=dt;if(R.mine!==i){R.mine=i;R.hook=[p[0],p[2]];toast('Grappin mouillé, désamorçage : ne plus bouger.');}/* Le grappin tient contre le vent. */p[0]=R.hook[0];p[2]=R.hook[1];if(R.hold>=3&&K.atomic(()=>act(M.take(S(),i)))){R.hold=0;world.hazards=world.hazards.filter(q=>q.id!=='v102-mine-'+i);audio.tone(520,.25,'triangle',.06,0);toast('Mine désamorcée : '+S().got.length+' sur 3.','good');updateQuestUI(false);}}else{R.hold=0;R.mine=-1;}
   if(R.s>=M.length(h.lane)&&S().got.length===3)return finish();}
  if(id==='peage'){const d=M.gap(p,toll().pos),close=d<11;R.side=Math.max(0,R.side+(close?dt:-dt*.5));R.s+=(R.side>3?2.9:4.1)*dt;if(close&&!R.met){R.met=true;subtitle('Le percepteur','« Deux capsules pour le sauvetage, trois sans ! »',3200);}if(R.side>=6)return finish();}
  for(const[k,b]of Object.entries(h.boats)){const r=(k==='chaland'?5.2:4.2),d=M.gap(p,b.pos);if(d<r&&d>.01){p[0]=b.pos[0]+(p[0]-b.pos[0])/d*r;p[2]=b.pos[2]+(p[2]-b.pos[2])/d*r;v.speed*=.9;}}
  const t=target();if(t){const lab=order();h.aim.pos=[t[0],1,t[2]];h.aim.label=lab||'';if((R.cue-=dt)<=0){R.cue=9;const d=M.gap(p,t),a=M.turn(Math.atan2(t[0]-p[0],-(t[2]-p[2]))-state.player.yaw);if(d>14)subtitle('Relais des Secours',(Math.abs(a)<.4?'Droit devant':Math.abs(a)>2.5?'Derrière vous':a>0?'À tribord':'À bâbord')+', '+Math.round(d/5)*5+' mètres.',2600);}}}
 /* Pleins gaz : Maj en marche avant. L'allure de croisière d'origine ne change pas. */
 const boat=updateBoat;updateBoat=function(dt){const v=state.vehicle;if(dt>0&&mode==='PLAYING'&&v.fuel>0&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&(keys.has('KeyW')||keys.has('ArrowUp')))v.speed+=11.5*dt;const r=boat(...arguments);if(dt>0&&K.ready())tick(dt);return r;};

 /* ---- Relais ---- */
 function relay(){if(!K.ready(['PLAYING','DIALOGUE']))return;const s=S(),o=M.op(s),f=M.FLAGS[s.flag],v=state.vehicle,day=state.b28.day,dock=[{text:'Verser un carburant marin.',condition:()=>v026Qty('fuelCell')>0&&v.fuel<v.maxFuel,lockText:v.fuel<v.maxFuel?'Aucun carburant marin.':'Réservoir plein.',onChoose:()=>{refuelSkiff();closeDialogue();}},{text:'Réparer la coque.',condition:()=>v.hull<v.maxHull-1,lockText:'Coque intacte.',onChoose:()=>{repairSkiffAtDock();closeDialogue();}}];
  if(o)return say(s.open?o.brief:'Une fusée monte, une radio crachote. Sortie '+(s.done+1)+' sur 4 : '+o.name+'.',s.open?[...dock,leave]:[{text:'Prendre la sortie.',onChoose:()=>{if(!K.atomic(()=>act(M.open(S()))))return closeDialogue();sync();updateQuestUI(false);say(o.brief);}},...dock,leave]);
  if(!s.fate)return say(M.OPS[3].done,judgement());
  if(!f)return say('Quatre sorties, quatre retours. La flottille existe ; il lui manque un pavillon. Le commandant et la patronne regardent la mer pour ne pas se regarder.',[...M.FLAGS.slice(0,2).map((q,i)=>({text:'Écouter '+q.who+'.',onChoose:()=>talk(i)})),...M.FLAGS.map((q,i)=>({text:i<2?'Confier la flottille : '+q.name+'.':'Hisser un pavillon commun.',condition:()=>i<2||S().heard.length===2,lockText:'Demander d’abord à chacun ce qu’il céderait.',onChoose:()=>hoist(i)})),leave]);
  return say(f.after,[{text:'Plein et réparation du jour.',condition:()=>S().day<day,lockText:'Déjà fait aujourd’hui.',onChoose:()=>{if(K.atomic(()=>{if(!act(M.service(S(),day)))return false;v.fuel=v.maxFuel;v.hull=v.maxHull;}))toast('Réservoir plein, coque réparée.','good');closeDialogue();updateHUD();}},...dock,leave]);}
 function hoist(i){const f=M.FLAGS[i];if(!K.atomic(()=>{if(!act(M.settle(S(),i)))return false;gainXP(i===2?260:220,'Pavillon des secours');if(i===2)for(const q of M.FLAGS.slice(0,2))repChange(q.rep[0],1);else repChange(...f.rep);}))return closeDialogue();sync();updateQuestUI(false);say(f.after,[{text:'Regarder le pavillon monter.',onChoose:closeDialogue}]);}
 function talk(i){const f=M.FLAGS[i],s=S(),who=speaker(f.who,f.name.toUpperCase(),f.who.split(' ').map(v=>v[0]).slice(-2).join(''));if(!s.fate)return say(s.open?M.op(s).brief:f.line,[leave],who);if(s.flag!==null)return say(M.FLAGS[s.flag].after,[leave],who);
  const back={text:'Revenir au relais.',onChoose:relay};return say(s.heard.includes(i)?f.cede:f.line,s.heard.includes(i)?[back,leave]:[{text:'« Et vous, que céderiez-vous ? »',onChoose:()=>{K.atomic(()=>act(M.hear(S(),i)));say(f.cede,[back,leave],who);}},back,leave],who);}
 const talkBase=talkToNPC;talkToNPC=function(id){const i=typeof id==='string'&&id.startsWith('v102:')?M.FLAGS.findIndex(f=>'v102:'+f.flag===id):-1;return i<0?talkBase(...arguments):talk(i);};

 /* ---- Dessin ---- */
 const model=(draws,asset,p,rot,size,color,k=1,pitch=0)=>draws.push({mesh:'cube',pos:[p[0],p[1]+size[1]/2,p[2]],scale:size,color,rotY:rot,emissive:0,alpha:1,v080:{list:[{...v080At(p[0],p[1],p[2],rot,0,0,0,asset,k),pitch}],keep:false,frame:-1,ok:false}});
 const calm=()=>settings.reduceMotion?.3:1,swell=(p,t)=>Math.sin(t*1.25+p[0]*.12+p[2]*.09)*.075*calm();
 function vessel(draws,kind,b,speed,t,flag){const[l,w]=HULL[kind],y=swell(b.pos,t),tilt=(Math.cos(t*1.25+b.pos[0]*.12)*.018+Math.min(1,Math.abs(speed)/7)*.055)*calm(),f=fwd(b.h);model(draws,ASSET[kind],[b.pos[0],y-(kind==='pointu'?.30:0),b.pos[2]],-b.h+(kind==='pointu'?Math.PI/2:0),[w*2,1.2,l*2],COLORS.metal,1,kind==='pointu'?0:tilt);
  if(flag){const back=l*.82;model(draws,'f_'+flag,[b.pos[0]-f[0]*back,y+.55,b.pos[2]-f[2]*back],-b.h+Math.PI/2,[.05,1.9,.5],COLORS.clothTan,.5);}V102.wakes.push([b.pos[0],b.pos[2],b.h,speed,l,w]);return y;}
 boatParts=function(draws,t){V102.wakes.length=0;const p=state.player,b={pos:[p.pos[0],0,p.pos[2]],h:p.yaw},v=state.vehicle.speed||0,y=vessel(draws,'skiff',b,v,t),f=fwd(p.yaw),pos=p.pos,held=[...keys];
  // Pilote debout à la console : même corps que le joueur, sans la marche.
  keys.clear();p.pos=[pos[0]-f[0]*.42,y+.50+playerEyeHeight(),pos[2]-f[2]*.42];try{playerParts(draws,t);}finally{p.pos=pos;for(const k of held)keys.add(k);}
  const n=current()==='colis'?S().got.length:0;for(let i=0;i<n;i++)model(draws,'m_colis',[pos[0]+f[0]*(1.15-i*.02)-f[2]*(i-1)*.62,y+.52+(i===1?.28:0),pos[2]+f[2]*(1.15-i*.02)+f[0]*(i-1)*.62],-p.yaw,[.6,.5,.5],COLORS.olive,.42);
  const h=here();if(h)scene(draws,h,t);};
 const lamp=(draws,p,y,color,t,k=1)=>draws.push({mesh:'sphere',pos:[p[0],y,p[2]],scale:[.22*k,.22*k,.22*k],color,rotY:0,emissive:settings.reduceMotion?1.6:1.1+Math.sin(t*4)*.7,alpha:1});
 function rope(draws,a,b){const n=10,l=M.gap(a,b),rot=Math.atan2(b[0]-a[0],b[2]-a[2]),sag=Math.max(.05,.55*(1-Math.min(1,l/6.5)));for(let i=0;i<n;i++){const k=(i+.5)/n;draws.push({mesh:'cube',pos:[a[0]+(b[0]-a[0])*k,.92-Math.sin(k*Math.PI)*sag,a[2]+(b[2]-a[2])*k],scale:[.045,.045,l/n*1.06],color:[.62,.52,.34],rotY:rot,emissive:0,alpha:1});}}
 function scene(draws,h,t){sync();const s=S(),id=current(),F=M.fleet(s),flag=M.FLAGS[s.flag]?.flag,boats=h.boats={},put=(k,b,speed,f)=>{boats[k]=b;vessel(draws,k,b,speed,t,f);};
  for(const e of[0,1])model(draws,'f_'+(flag||M.FLAGS[e].flag),[h.pos[0]+(e?-5.3:5.3),.7,h.pos[2]+2.4],0,[1.2,4.2,.08],COLORS.clothTan);
  for(const k of F.moored)put(k,h.berth[k],0);
  if(F.sail.length){const L=M.length(h.loop);F.sail.forEach((k,i)=>put(k,M.along(h.loop,((state.playTime*2.2+i*L/F.sail.length)%L+L)%L),2.2,flag));}
  if(id==='remorque'&&R.boat){put('pointu',R.boat,R.rope?Math.abs(state.vehicle.speed):0);lamp(draws,R.boat.pos,3.4,[1,.42,.16],t);if(R.rope){const f=fwd(state.player.yaw),g=fwd(R.boat.h),p=state.player.pos;rope(draws,[p[0]-f[0]*3,0,p[2]-f[2]*3],[R.boat.pos[0]+g[0]*2.4,0,R.boat.pos[2]+g[2]*2.4]);}}
  if(id==='colis')h.drops.forEach((p,i)=>{if(s.got.includes(i))return;model(draws,'m_colis',[p[0],swell(p,t),p[2]],i*1.9+Math.sin(t*.3+i)*.2*calm(),[1.6,1,1.2],COLORS.olive);lamp(draws,p,2.5,[1,.78,.34],t);});
  if(id==='chaland'){const b=barge();put('chaland',b,R.go&&!R.far?2.4:0);h.mines.forEach((p,i)=>{if(s.got.includes(i))return;model(draws,'m_mine',[p[0],swell(p,t)-.08,p[2]],i*2,[1.2,1,1.2],COLORS.rust);lamp(draws,p,1.7,[1,.2,.12],t,.8);});}
  else if(F.chaland)put('chaland',M.along(h.lane,M.length(h.lane)),0);
  if(id==='peage'){const b=toll();put('peage',b,4.1);lamp(draws,b.pos,3.9,[1,.42,.16],t);}
  if(!state.flags.rescueCompleted)vessel(draws,'pointu',{pos:[49.5,0,-1.5],h:.8},0,t);}

 const rows=v027QuestRows;v027QuestRows=function(){const s=S(),list=rows(...arguments);if(!s.open&&!s.done)return list;const o=M.op(s),f=M.FLAGS[s.flag];return list.concat([{id:'v102:secours',name:'TOUT PAVILLON DE SECOURS',stage:f?'done':'active',active:false,text:f?f.after:o?s.open?o.brief+([1,2].includes(s.done)?' ('+s.got.length+'/3)':''):'Prendre la sortie suivante au Relais des Secours : '+o.name+'.':s.fate?'Écouter les deux officiers au relais, puis choisir un pavillon.':'Décider du sort du percepteur, au relais.',zone:f?null:'mer',steps:[...M.OPS.map((q,i)=>[q.steps,s.done>i]),['Choisir un pavillon',!!f]],source:'Opérations en mer',badge:f?'✓':s.done+'/4',hint:'Baie de La Ciotat'}]);};
 const after=globalThis.v055OrdnanceAfterInit;globalThis.v055OrdnanceAfterInit=function(){after?.();Object.assign(window.__MISTRAL_DEBUG,{v102Info:()=>{const h=here();return{ledger:JSON.parse(JSON.stringify(S())),op:current(),fleet:M.fleet(S()),run:{rope:!!R.rope,go:!!R.go,s:R.s||0,side:R.side||0,hold:R.hold||0,boat:R.boat?R.boat.pos.slice():null},target:target()?.slice()||null,scene:h?{relay:h.pos,adrift:h.adrift,drops:h.drops,mines:h.mines,lane:h.lane,loop:h.loop,boats:Object.fromEntries(Object.entries(h.boats).map(([k,b])=>[k,b.pos.slice()]))}:null,wakes:V102.wakes.length,buoys:new Set((world?.staticDraws||[]).filter(d=>d.v080?.list?.[0]?.asset==='buoy').map(d=>d.v080)).size,vehicle:{...state.vehicle},pos:state.player.pos.slice(),yaw:state.player.yaw};},v102Use:()=>use(),v102Route:to=>{const h=here();return M.route((a,b)=>h.clear(a,b),state.player.pos,to,world.bounds);},v102Order:()=>order(),v102Draw:()=>collectDraws(0).length,v102Relay:()=>relay(),v102Talk:i=>talk(i),v102Tick:dt=>tick(dt),v102Boat:dt=>updateBoat(dt)});};
}
