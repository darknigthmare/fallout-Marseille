'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../../src/v050/40_sea_operations.js');
const play=()=>{let s=M.fresh();for(let i=0;i<4;i++){s=M.open(s);if(i===1||i===2)for(const k of[0,1,2])s=M.take(s,k);s=M.finish(s,true);assert.equal(s.done,i+1);}return s;};
test('quatre sorties dans l’ordre, avec preuve',()=>{
 let s=M.fresh();assert.equal(M.finish(s,true),s,'sortie non prise');s=M.open(s);assert.equal(M.open(s),s);assert.equal(M.finish(s,false),s);assert.equal(M.take(s,0),s,'rien à hisser ici');
 s=M.open(M.finish(s,true));s=M.take(s,1);assert.equal(M.take(s,1),s);assert.equal(M.finish(s,true),s,'deux colis manquent');assert.equal(play().done,4);
});
test('sort du péage, écoute des deux camps, puis pavillon',()=>{
 let s=play();assert.equal(M.settle(s,0),s,'le péage d’abord');assert.equal(M.judge(s,'autre'),s);s=M.judge(s,'recrue');assert.equal(M.judge(s,'saisie'),s);assert.equal(M.settle(s,2),s,'deux écoutes requises');
 s=M.hear(M.hear(s,0),1);s=M.settle(s,2);assert.equal(s.flag,2);assert.equal(M.settle(s,0),s);assert.equal(M.hear(s,0),s);const d=M.service(s,4);assert.equal(d.day,4);assert.equal(M.service(d,4),d);
});
test('la scène suit le choix : chaque bateau navigue ou reste à quai, jamais les deux',()=>{
 for(const fate of['recrue','saisie'])for(const flag of[0,1,2]){let s=M.judge(play(),fate);s=M.settle(M.hear(M.hear(s,0),1),flag);const f=M.fleet(s);assert.equal(f.sail.length+f.moored.length,3);assert.equal(new Set([...f.sail,...f.moored]).size,3);assert.equal(f.sail.includes('vedette'),flag!==1);assert.equal(f.sail.includes('pointu'),flag!==0);assert.equal(f.sail.includes('peage'),fate==='recrue'&&flag!==0);assert.ok(f.chaland);}
 assert.deepEqual(M.fleet(M.fresh()),{sail:[],moored:['vedette'],chaland:false});
});
test('sauvegarde : aller-retour fidèle, données abîmées ramenées à un état valide',()=>{
 let s=M.open(M.fresh());assert.deepEqual(M.migrate(JSON.parse(JSON.stringify(s))),s);s=M.settle(M.judge(play(),'saisie'),1);assert.deepEqual(M.migrate(JSON.parse(JSON.stringify(s))),s);
 for(const bad of[null,3,'x',[],{done:-4},{done:99},{done:'2'},{done:1,open:true,got:'012'},{done:4,fate:'toString',flag:1},{done:4,flag:2,fate:'recrue',heard:[0]},{done:0,fate:'recrue',flag:1}]){const m=M.migrate(bad);assert.ok(m.done>=0&&m.done<=4);assert.ok(m.flag===null);assert.deepEqual(M.migrate(m),m);}
 assert.deepEqual(M.migrate({done:2,open:true,got:[2,2,7,0]}).got,[0,2]);
});
test('remorque : molle sans effet, tendue ramène à la longueur du bout',()=>{
 const b={pos:[0,0,0],h:0};assert.equal(M.tow(b,[0,0,-5],6.5,.1),false);assert.deepEqual(b.pos,[0,0,0]);for(let k=0;k<200;k++)M.tow(b,[k*.2,0,-8],6.5,.1);assert.ok(Math.abs(M.gap(b.pos,[39.8,0,-8])-6.5)<1e-6);assert.ok(Math.abs(b.h-Math.PI/2)<.35,'le bateau suit le cap');
});
test('route : contourne l’obstacle, reste dans l’eau libre, refuse un port fermé',()=>{
 const wall=(x,z)=>!(Math.abs(z)<4&&x<30),B=[-60,60,-60,60],r=M.route(wall,[-20,0,40],[-20,0,-40],B);assert.ok(r&&r.length>2);for(let s=0;s<M.length(r);s+=1){const p=M.along(r,s);assert.ok(Math.abs(p.h)<=Math.PI+1e-9);}
 for(let i=1;i<r.length;i++)for(let k=0;k<=20;k++)assert.ok(wall(r[i-1][0]+(r[i][0]-r[i-1][0])*k/20,r[i-1][2]+(r[i][2]-r[i-1][2])*k/20));
 assert.equal(M.route((x,z)=>Math.abs(z)>4,[-20,0,40],[-20,0,-40],B),null);assert.deepEqual(M.along(r,1e6).pos.map(Math.round),r.at(-1).map(Math.round));
});
