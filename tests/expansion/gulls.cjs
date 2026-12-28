'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),G=require('../../src/v050/37_gulls.js');
const a={base:[0,8,0],phase:1.3};
test('Le cap suit la trajectoire et le vol reste en hauteur',()=>{for(let i=0;i<G.COUNT;i++)for(let t=0;t<40;t+=1.7){const p=G.at(a,i,t),q=G.at(a,i,t+.01),d=[q.pos[0]-p.pos[0],q.pos[2]-p.pos[2]],l=Math.hypot(...d);assert(-Math.sin(p.yaw)*d[0]/l-Math.cos(p.yaw)*d[1]/l>.99);assert(p.pos[1]>5);}});
test('Mouvements réduits : vol plané seulement ; chaque pose a son modèle',()=>{const seen=new Set();for(let t=0;t<30;t+=.03){assert.equal(G.at(a,2,t,true).asset,'goeland_b');seen.add(G.at(a,2,t).asset);}assert.equal(seen.size,3);for(const n of seen)assert(fs.existsSync(path.join(__dirname,'../../data/models',n+'.mm')),n);});
