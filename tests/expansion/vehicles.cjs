/* Véhicules : modèles livrés, roues au sol, pas de conduite. Sans navigateur. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'../..'),DIR=path.join(ROOT,'data/models');
globalThis.v080Hinge=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0],c*p[1]-s*p[2],s*p[1]+c*p[2]];};
const V=require('../../src/v050/30b_vehicles.js'),car=(id,o={})=>({id,pos:[0,0,0],h:0,speed:0,steer:0,roll:0,tilt:0,...o});
const drive=(c,gas,wheel,s,dt=1/30)=>{let d=0;for(let t=0;t<s;t+=dt)d+=V.step(c,V.SPECS[c.id],gas,wheel,dt);return d;};
test('sept véhicules du lore, tous modelés, quatre roues ou leurs propres essieux',()=>{assert.equal(Object.keys(V.SPECS).length,7);for(const id of Object.keys(V.SPECS)){const l=V.pose(car(id));assert.equal(l.length,V.SPECS[id].wheels?id==='scooter'?3:5:1);for(const p of l)assert(fs.existsSync(path.join(DIR,p.asset+'.mm')),p.asset);for(const p of l.slice(1))assert(Math.abs(p.pos[1]-.32*p.scale[1])<.03,id+' : roue posée au sol');}});
test('à l’arrêt, braquer ne fait pas pivoter la voiture',()=>{const c=car('dauphine');drive(c,0,1,2);assert.equal(c.h,0);assert.equal(c.speed,0);});
test('gaz, vitesse maximale, roue libre, frein, marche arrière',()=>{for(const id of['dauphine','phocea']){const top=V.SPECS[id].drive.top,c=car(id);assert(drive(c,1,0,12)>40);assert.equal(c.speed,top);assert(Math.abs(c.h)<1e-9);drive(c,0,0,1);assert(c.speed<top&&c.speed>0);drive(c,-1,0,1.2);assert(c.speed<top*.4);drive(c,-1,0,6);assert(Math.abs(c.speed+top*.35)<1e-9);drive(c,0,0,6);assert.equal(c.speed,0);}});
test('à droite toute : le cap augmente ; en marche arrière, il diminue',()=>{const c=car('dauphine');drive(c,1,1,1.5);assert(c.h>.2);const b=car('dauphine');drive(b,-1,1,1.5);assert(b.h<-.1);});
test('le résultat ne dépend presque pas de la fréquence d’image',()=>{const a=car('phocea'),b=car('phocea');const x=drive(a,1,.5,2,1/20),y=drive(b,1,.5,2,1/120);assert(Math.abs(x-y)<.7);assert(Math.abs(a.h-b.h)<.12);});
test('l’emprise suit le cap',()=>{const c=car('phocea',{h:Math.PI/2}),b=V.box(c,1.65,4.2);assert(Math.abs(b.maxX-2.1)<1e-6&&Math.abs(b.maxZ-.825)<1e-6);});
test('l’avant du modèle suit le cap et la pente',()=>{const[,w]=V.pose(car('dauphine',{h:Math.PI/2}));assert(w.pos[0]>1);const[,u]=V.pose(car('dauphine',{tilt:.2}));assert(u.pos[1]>.5);});
