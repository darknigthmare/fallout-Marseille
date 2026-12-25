#!/usr/bin/env node
'use strict';
// Couvert, massifs et sens du regard : code de production, interface GL factice.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../../src',f),'utf8'),game=read('game.js'),line=n=>{const l=game.split('\n').find(l=>l.startsWith('function '+n+'(')||l.startsWith('const '+n+' ')||l.startsWith('const '+n+'='));assert.ok(l,n);return l.replace(/^const /,'var ');};
const uploads=[],gl={createBuffer:()=>({}),bindBuffer(){},deleteBuffer(){},bufferData:(_,d)=>uploads.push([...d]),ARRAY_BUFFER:1,STATIC_DRAW:2};
const c=vm.createContext({console,performance,TAU:Math.PI*2,settings:{quality:'high'},V059:{tier:0},gl,MistralSculpt:{},state:{player:{pos:[0,1.65,-10]}},lineOfSight:()=>true});
const models=read('v050/23e_models.js');
for(const n of['clamp','lerp','cMix','cameraDir','vSub','vCross','vDot','vNorm','vLen','v017ColliderHit','v017PointInPoly','v017PointSegDist','detailRng','detailGround','floorZoneHeight','detailHash','v029Sense'])vm.runInContext(line(n),c);
vm.runInContext(game.slice(game.indexOf('function v3('),game.indexOf('class SoftwareRenderer')),c);
vm.runInContext(models.slice(models.indexOf('/* Volume bosselé'),models.indexOf("/* Lecture d'un décor statique")),c);
vm.runInContext(read('v050/23f_cover.js')+';globalThis.Cover=V063Cover;globalThis.ridge=v063Ridge;globalThis.earth=v063Earth;',c);
vm.runInContext(read('v029/02_perception.js').split('const v029EnemyUpdate')[0].replace(/^function v029Noise[\s\S]*/m,''),c);
const cover=()=>new c.Cover({gl,r:{createMesh:d=>({count:d.indices.length})}});
const dirt={mesh:'cube',pos:[0,-.3,0],scale:[60,.6,60],color:[.57,.49,.34]},road={mesh:'cube',pos:[4,.02,4],scale:[4,.06,60],color:[.34,.34,.30]};
const world=(id='essai')=>({id,staticDraws:[dirt,road],colliders:[{minX:-6,maxX:-2,minZ:-6,maxZ:-2,minY:0,maxY:3}],floorZones:[]});
const cell=(o,w,x,z)=>{uploads.length=0;const r=o.fill(w,x,z);return{r,d:uploads[0]||[]};};
test('même cellule, même couvert, quel que soit l’ordre de visite',()=>{const w=world(),a=cover(),b=cover();a.grid=a.index(w);b.grid=b.index(w);const one=cell(a,w,1,1).d;cell(b,w,2,2);cell(b,w,-1,0);assert.deepEqual(cell(b,w,1,1).d,one);assert.ok(one.length>15*20);});
test('aucune touffe sur l’enrobé ni dans un obstacle',()=>{const w=world(),o=cover();o.grid=o.index(w);let n=0;for(let i=-3;i<3;i++)for(let j=-3;j<3;j++){const d=cell(o,w,i,j).d;for(let k=0;k<d.length;k+=15){const x=i*8+d[k],z=j*8+d[k+2];n++;assert.ok(!(x>2&&x<6),'route '+x);assert.ok(!(x>-6&&x<-2&&z>-6&&z<-2),'mur');assert.ok(d[k+1]>-.1&&d[k+1]<.2);}}assert.ok(n>800,n);});
test('sols : terre et herbe seulement',()=>{assert.equal(c.earth([.57,.49,.34]),'terre');assert.equal(c.earth([.34,.34,.30]),'');assert.equal(c.earth([.43,.43,.38]),'');assert.equal(c.earth([.62,.26,.14]),'');assert.equal(c.earth([.30,.38,.20]),'herbe');});
test('territoire réel : ni eau, ni voie, ni altitude inconnue',()=>{Object.assign(c,{v046Blocked:(w,x)=>x<2,v046SurfaceAt:p=>({water:p[2]<2,forest:false}),v047Bank:()=>0,v047Height:(b,x)=>({height:x>6?null:12})});const w={id:'geo_marseille',v046:true},o=cover(),d=cell(o,w,0,0).d;assert.ok(d.length);for(let k=0;k<d.length;k+=15)assert.ok(d[k]>=2&&d[k]<=6&&d[k+2]>=2&&d[k+11]===-1&&Math.abs(d[k+1]-12)<.3);});
test('aucun effet de jeu : le monde n’est pas modifié',()=>{const w=world(),before=JSON.stringify(w),o=cover();o.grid=o.index(w);o.fill(w,0,0);assert.equal(JSON.stringify(w),before);});
test('massifs : valeurs finies, plus larges que hauts, crête continue',()=>{for(const k of[1,2,3]){const m=c.ridge(60,20,k*3.7),P=m.positions;assert.ok([...P,...m.normals,...m.colors].every(Number.isFinite));let last=null,top=0;for(let x=0;x<=60;x++){let h=-1;for(let z=0;z<=20;z++)h=Math.max(h,P[(z*61+x)*3+1]);if(last!==null)assert.ok(Math.abs(h-last)<.34,'pic '+Math.abs(h-last));last=h;top=Math.max(top,h);}assert.ok(top>0&&top<.8);}});
test('un acteur orienté vers le joueur le voit ; de dos, non',()=>{const e={pos:[3,0,2],yaw:0},p=c.state.player.pos,dx=p[0]-3,dz=p[2]-2;for(const[turn,seen]of[[0,true],[Math.PI,false],[Math.PI/2,false]]){const a={...e,yaw:Math.atan2(-dx,-dz)+turn};c.v029Observe(a,.5,12,true,20);assert.equal(a.v029Sense.awareness>0,seen);}
 assert.ok(!/(?:\be|actor|npc|n)\.yaw=Math\.atan2\(d[xz],/.test(game),'ancienne convention');});
