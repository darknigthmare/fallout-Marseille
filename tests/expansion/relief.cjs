'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),R=require('../../src/v050/23d_relief.js');
const B=[-120,120,-120,120],cliff={pos:[91,35,-60],scale:[40,75,40]},far={pos:[90,20,123],scale:[28,55,39],rotY:.6};
test('Une falaise du terrain garde son emprise d’origine',()=>{const r=R.fit(cliff,B);assert.deepEqual([r.x,r.z,r.sx,r.sz],[91,-60,40,40]);});
test('Un massif de fond recule sans changer de taille ni de direction',()=>{const r=R.fit(far,B);assert(Math.hypot(r.x,r.z)>Math.hypot(90,123));assert(Math.abs(r.x/r.z-90/123)<1e-9);assert.equal(r.sx,28*3.1);assert.deepEqual(R.fit(far,B),r);});
test('Sans limites connues, rien ne bouge',()=>{const r=R.fit(far,null);assert.deepEqual([r.x,r.z],[90,123]);});
test('L’emprise solide laisse les points d’intérêt accessibles',()=>{const hit=(l,x,z)=>l.some(c=>Math.abs(x-c[0])<c[2]/2&&Math.abs(z-c[1])<c[3]/2);const open=R.solid(cliff,[]),kept=R.solid(cliff,[[91,0,-60]]);assert(hit(open,91.5,-60.5));assert(!hit(kept,91.5,-60.5));for(let z=-60;z<-30;z++)assert(!hit(kept,91,z+.5));assert(!hit(open,91+20,-60));});
