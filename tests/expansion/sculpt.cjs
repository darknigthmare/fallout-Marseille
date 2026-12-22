#!/usr/bin/env node
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),M=require('../../src/v050/23d_sculpt.js');
const kinds=[...M.ROLES,...Object.keys(M.BEASTS),...Object.keys(M.BUGS),'titan'];
for(const kind of kinds)test(kind+' : maillage fermé, orienté, lié à des os existants',()=>{
 const rig=M.build(kind,2);let vertices=0;const t0=performance.now();
 for(const part of rig.meshes){const m=M.drain(M.mesh(part.shapes,part.cell,rig.near)),P=m.positions,I=m.indices,edges=new Map();vertices+=P.length/3;assert.ok(P.every(Number.isFinite)&&m.normals.every(Number.isFinite));
  let good=0;for(let i=0;i<I.length;i+=3){const[a,b,c]=[0,1,2].map(k=>[0,1,2].map(j=>P[I[i+k]*3+j])),u=b.map((v,j)=>v-a[j]),v=c.map((w,j)=>w-a[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],g=[0,1,2].map(j=>m.normals[I[i]*3+j]);if(n[0]*g[0]+n[1]*g[1]+n[2]*g[2]>=-1e-9)good++;for(let k=0;k<3;k++){const p=I[i+k],q=I[i+(k+1)%3];edges.set(p<q?p+':'+q:q+':'+p,(edges.get(p<q?p+':'+q:q+':'+p)||0)+(p<q?1:-1));}}
  assert.ok(good/(I.length/3)>.97,kind+' orientation '+good/(I.length/3));assert.ok([...edges.values()].every(v=>v===0),'surface ouverte');
  for(let i=0;i<m.bind.length;i+=3)assert.ok(part.shapes[m.bind[i]].bone<rig.bones&&part.shapes[m.bind[i+1]].bone<rig.bones&&m.bind[i+2]>=.5&&m.bind[i+2]<=1);}
 assert.equal(rig.zones.length,rig.bones);const bones=M.pose(rig,kind,{walk:1,phase:1.3,strike:.5});assert.equal(bones.length,rig.bones);assert.ok(bones.flat().every(Number.isFinite));
 console.log('#',kind,vertices,'sommets',Math.round(performance.now()-t0),'ms');
});
test('Au repos, les pieds touchent le sol et la tête reste dans la zone de tir',()=>{
 const rig=M.build('resident',0),b=M.pose(rig,'resident',{});for(const s of[11,12]){const y=M.apply(b[s],[.118,0,-.05])[1];assert.ok(Math.abs(y)<.03,'pied '+y);}
 const eye=M.apply(b[2],[0,1.588,-.07]);assert.ok(eye[1]>1.39&&Math.abs(eye[2])<.2);
});
