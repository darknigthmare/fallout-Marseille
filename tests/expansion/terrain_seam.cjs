#!/usr/bin/env node
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../../src/patches/01_geometry.js'),'utf8'),start=source.indexOf('function v060Stitch');
const stitch=vm.runInNewContext(source.slice(start,source.indexOf('function v018MeshData'))+';v060Stitch');
const ring=(x0,z0,x1,z1,n)=>{const p=[],l=(a,b,t)=>a+(b-a)*t/n;for(let i=0;i<n;i++)p.push([l(x0,x1,i),z0]);for(let i=0;i<n;i++)p.push([x1,l(z0,z1,i)]);for(let i=0;i<n;i++)p.push([l(x1,x0,i),z1]);for(let i=0;i<n;i++)p.push([x0,l(z1,z0,i)]);p.push(p[0].slice());return p;};
test('Chaque point des deux bords reste un sommet et la surface est exacte',()=>{
 const outer=ring(-96,-64,96,128,6),inner=ring(-40.3,-13.7,50.2,76.8,181),t=stitch(outer,inner),used=new Set(t.flat().map(String));
 for(const p of [...outer,...inner])assert.ok(used.has(String(p)));
 const areas=t.map(([a,b,c])=>((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2);
 assert.ok(areas.every(a=>a>0),'orientation constante, aucun recouvrement');
 assert.ok(Math.abs(areas.reduce((a,b)=>a+b)-(192*192-90.5*90.5))<1e-6);
});
test('Une grille géographique projetée, aux bords légèrement courbes, garde quatre côtés',()=>{
 const bend=p=>[p[0]+.004*p[1],p[1]+.00002*p[0]*p[0]],inner=ring(-40,-40,40,40,100).map(bend);
 const used=new Set(stitch(ring(-96,-96,96,96,6),inner).flat().map(String));for(const p of inner)assert.ok(used.has(String(p)));
});
