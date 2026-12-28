const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../../src/v046/00a_measured_roofs.js'),I=require('../../src/v046/00_integrity.js');
const rect=(l,w,a=0)=>[[0,0],[l,0],[l,w],[0,w],[0,0]].map(([x,z])=>[x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a)]);
const props={altitude_minimale_sol:100,altitude_minimale_toit:105,altitude_maximale_toit:106.5,hauteur:5};
const tri=rings=>{const r=rings[0];return[[r[0],r[1],r[2]],[r[0],r[2],r[3]]];};
test('le faîtage et la gouttière gardent leurs altitudes mesurées',()=>{for(const a of[0,.4,1.3,2.9]){
 const rings=[rect(12,8,a)],p=R.apply(I.buildingProfile(props),rings,props);assert.equal(p.roofMeasuredHeights,true);assert.equal(p.roofEstimated,true);
 const m=I.roofMesh(rings,p,100,tri),y=m.vertices.map(v=>v[1]);assert.ok(Math.abs(Math.max(...y)-106.5)<1e-6);assert.ok(Math.abs(Math.min(...y)-105)<1e-6);
 // Le faîtage suit la longueur : la distance au centre y est nulle en travers.
 const ridge=m.vertices.filter(v=>v[1]>106.49).map(v=>-v[0]*Math.sin(a)+v[2]*Math.cos(a));for(const t of ridge)assert.ok(Math.abs(t-4)<1e-6);}});
test('sans mesure, avec une forme déclarée ou une pente absurde, rien n’est déduit',()=>{
 for(const q of[{altitude_minimale_toit:null},{altitude_maximale_toit:105.2},{altitude_maximale_toit:112},{materiaux_de_la_toiture:'40'},{'roof:shape':'flat'}]){const p={...props,...q},base=I.buildingProfile(p);assert.equal(R.apply(base,[rect(12,8)],p),base);}
 const base=I.buildingProfile(props);assert.equal(R.apply(base,[[[0,0],[20,0],[20,3],[3,3],[3,20],[0,20],[0,0]]],props),base);assert.equal(R.apply(base,[rect(12,8),rect(2,2)],props),base);});
