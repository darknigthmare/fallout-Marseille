#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),S=require('../../src/v050/23_atmosphere_model.js');
let n=0;const test=(name,fn)=>{fn();n++;console.log('OK '+name);},len=v=>Math.hypot(...v),sum=a=>a.reduce((x,y)=>x+y,0);
test('soleil : est le matin, sud à midi, ouest le soir, sous l’horizon la nuit',()=>{
 const a=S.sun(8),b=S.sun(12),c=S.sun(17);for(const v of[a,b,c])assert.ok(Math.abs(len(v)-1)<1e-9);
 assert.ok(a[0]>.5&&a[1]>0);assert.ok(Math.abs(b[0])<1e-9&&b[2]>0&&b[1]>.7);assert.ok(c[0]<-.5&&c[1]>0);assert.ok(S.sun(0)[1]<-.4&&S.moon(0)[1]>.3);});
test('ciel : fini, zénith bleu à midi, horizon rougi au couchant, nuit noire',()=>{
 const noon=S.lut(S.sun(12),1),set=S.lut(S.sun(18.2),1),night=S.lut(S.sun(0),1);for(const d of[noon,set,night])assert.ok(d.every(v=>Number.isFinite(v)&&v>=0));
 const z=(S.LH-1)*S.LW*4;assert.ok(noon[z+2]>noon[z]*2);const h=(4*S.LW)*4;assert.ok(set[h]>set[h+2]);assert.ok(sum(S.ambient(night).sky)<sum(S.ambient(noon).sky)*.01);});
test('la brume pâlit le ciel sans changer de modèle',()=>{const r=t=>{const o=S.radiance([0,.5,-.866],S.sun(12),t);return o[2]/o[0];};assert.ok(r(5)<r(1));});
test('météo : transition continue, vent intégré, séchage plus lent que l’averse',()=>{
 const w=S.weather('clear');let last=w.cover;for(let i=0;i<600;i++){S.advance(w,'rain',.05);assert.ok(w.cover>=last-1e-12&&w.cover-last<.02);last=w.cover;}
 assert.ok(w.wet>.9&&w.precip>.9&&w.offset[1]<0);for(let i=0;i<400;i++)S.advance(w,'clear',.05);assert.ok(w.precip<.15&&w.wet>.6);
 const u=S.weather('inconnu');assert.equal(u.cover,S.WEATHER.clear.cover);});
test('cascade : stable au sous-texel et exacte à 12 km de l’origine',()=>{
 const L=S.sun(9),f=[0,0,-1],cam=[-12000.3,31,8123.7],a=S.cascade(cam,f,1.2,0,40,L,2048),b=S.cascade([cam[0]+.001,cam[1],cam[2]],f,1.2,0,40,L,2048);
 const steps=(b.cx-a.cx)/a.texel;assert.ok(Math.abs(steps-Math.round(steps))<1e-6&&a.r===b.r);
 const m=S.cascadeMatrix(a,cam);for(const p of[[0,0,0],[0,0,-39],[20,1,-30]]){const q=[0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]);assert.ok(q.every(v=>Math.abs(v)<=1.001),q.join());}});
test('élagage : jamais un objet visible retiré',()=>{
 const v=S.view([0,0,-1],[1,0,0],[0,1,0],1.2,.7);assert.ok(S.visible([0,0,-10],.1,v,100));assert.ok(S.visible([12.05,0,-10],.1,v,100));assert.ok(S.visible([0,0,3],5,v,100));assert.ok(!S.visible([0,0,10],1,v,100));assert.ok(!S.visible([40,0,-10],1,v,100));assert.ok(!S.visible([0,0,-200],1,v,100));});
const t=process.hrtime.bigint();for(let i=0;i<20;i++)S.lut(S.sun(7+i*.1),1);console.log(`table du ciel : ${Number(process.hrtime.bigint()-t)/2e7} ms`);
console.log(n+' contrôles');
