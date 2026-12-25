/* Vue subjective : mécanismes, bras et arsenal des ateliers. Modules purs, sans navigateur. */
'use strict';
const test=require('node:test'),assert=require('node:assert');
const G=require('../../src/v050/23g_viewmodel.js'),R=require('../../src/v050/23h_view_rig.js'),A=require('../../src/v050/26b_fps_arsenal.js'),B=require('../../src/v050/26_bible_arsenal.js');
const POOL={...B.WEAPONS,...A.WEAPONS,revolver44:{name:'Revolver .44',clip:6},dockShotgun:{name:'Fusil de quai',clip:2,pellets:7},minigun:{name:'Minigun',clip:120,heavy:true},laserRifle:{name:'Fusil laser',clip:24,energy:true},flamer:{name:'Lance-flammes',clip:60},missileLauncher:{name:'Lance-missiles',clip:1,splash:7},pistol10:{name:'Pistolet 10 mm',clip:10},chainsaw:{name:'Tronçonneuse',melee:true}};
const O={dt:.033,aim:false,sprint:false,speed:0,strafe:0,look:[0,0],ground:true,crouch:false,prox:0,reload:null,shells:2,empty:false,still:false,hold:false};
const finite=P=>[P.W,...P.bones,...P.right,...P.left].every(m=>m.every(Number.isFinite));
const pos=m=>[m[3],m[7],m[11]],dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test('chaque arme possède un mécanisme fini, une bouche et des prises',()=>{for(const[id,w]of Object.entries(POOL)){const D=R.prepare(G.make(id,w));assert(D.count>30,id);assert(D.vertices.every(Number.isFinite),id);assert(D.muzzle.every(Number.isFinite),id);assert(D.grips.right&&D.grips.left,id);}});
test('tir, course, visée, rechargement et mur ne produisent aucune matrice invalide',()=>{for(const[id,w]of Object.entries(POOL)){const D=R.prepare(G.make(id,w)),s=R.fresh();for(let i=0;i<150;i++){if(i%25===10)R.shoot(s,D,.3,3,false);const P=R.step(s,D,{...O,aim:i>30&&i<60,sprint:i>60&&i<75,speed:i%7,look:[Math.sin(i),Math.cos(i)],prox:i>75&&i<85?1:0,reload:i>90&&i<130?(i-90)/40:null});assert(finite(P),id+' '+i);}}});
test('les os du bras gardent leur longueur et la main suit l’arme',()=>{for(const id of['pistol10','laserRifle','dockShotgun','semaphore']){const D=R.prepare(G.make(id,POOL[id])),s=R.fresh();let P;for(let i=0;i<60;i++)P=R.step(s,D,{...O,aim:i>30});for(const a of[P.right,P.left]){assert(Math.abs(dist(pos(a[1]),pos(a[2]))-R.FORE)<1e-6,id);assert(Math.abs(dist(pos(a[0]),pos(a[1]))-R.UPPER)<1e-6,id);}assert(dist(pos(P.right[2]),pos(P.W))<.14,id);}});
test('en visée, l’organe de mire se place sur l’axe de la caméra',()=>{for(const id of['pistol10','semaphore','frelonPanier','rascasse']){const D=R.prepare(G.make(id,POOL[id])),s=R.fresh();let P;for(let i=0;i<90;i++)P=R.step(s,D,{...O,aim:true,still:true});const q=R.pt(P.W,[D.sightX||0,D.sight,D.sightZ]);assert(Math.hypot(q[0],q[1])<.012,id+' '+q);assert(P.aim>.99,id);}});
test('le mouvement réduit supprime le roulis et limite le recul',()=>{const D=R.prepare(G.make('semaphore',POOL.semaphore));const peak=still=>{const s=R.fresh();for(let i=0;i<30;i++)R.step(s,D,{...O,still});R.shoot(s,D,.65,1,still);let m=0;for(let i=0;i<20;i++){const P=R.step(s,D,{...O,still});m=Math.max(m,Math.abs(P.recoil));if(still)assert.equal(P.cam.roll,0);}return m;};assert(peak(true)<peak(false)*.6);});
test('une rafale montre une balle après l’autre',()=>{const D=R.prepare(G.make('frelonPanier',POOL.frelonPanier)),s=R.fresh();for(let i=0;i<30;i++)R.step(s,D,O);R.shoot(s,D,.24,3,false);let n=0,frames=0;for(let i=0;i<12;i++){const f=R.step(s,D,{...O,dt:.02}).fired.length;n+=f;if(f)frames++;}assert.equal(n,3);assert.equal(frames,3);});
test('les armes des ateliers ont un vendeur, un prix, une munition et une description uniques',()=>{const L=Object.entries(A.WEAPONS);assert.equal(L.length,8);assert.equal(new Set(L.map(([,w])=>w.desc)).size,8);for(const[id,w]of L){assert(A.stock(w.merchant)[id]===1,id);assert(w.value>0&&w.damage>0&&w.range>0,id);assert(w.melee||w.ammoId,id);assert(!Object.hasOwn(B.WEAPONS,id));assert.equal(typeof G.BUILD[w.view],'function',id);}});
test('le registre des stocks tolère une ancienne sauvegarde ou un contenu invalide',()=>{for(const raw of[undefined,null,7,{},{stocked:{aubagne:'oui',inconnu:true}}])assert.deepEqual(A.migrate(raw).stocked,{});assert.deepEqual(A.migrate({stocked:{aubagne:true}}).stocked,{aubagne:true});});

test('une image lente montre la flamme de bouche avant de l’éteindre',()=>{
 const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../../src/v050/25c_view_fx.js'),'utf8');
 const at=src.indexOf('class V064Fx'),Fx=require('node:vm').runInNewContext('const world=null;('+src.slice(at,src.indexOf('\n}',at)+2)+')',{});
 const fx=Object.assign(Object.create(Fx.prototype),{owner:null,lamps:[],list:[{kind:1,age:0,life:.045,pos:[0,0,0],vel:[0,0,0],g:0,drag:0,rot:0,spin:0}]});
 fx.update(.1);assert.equal(fx.list.length,1,'affichée une fois');
 fx.update(.1);assert.equal(fx.list.length,0,'puis éteinte');
});
