/* Emblèmes du port : données, migration et mélodies. Sans navigateur. */
'use strict';
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const M=require('../../src/v050/31_port_icons.js');
test('chaque emblème a un modèle livré et un identifiant unique',()=>{for(const k of Object.keys(M.KINDS))assert(fs.existsSync(path.join(__dirname,'../../data/models',k+'.mm')),k);assert.equal(new Set(M.PLACES.map(p=>p.id)).size,M.PLACES.length);for(const p of M.PLACES)assert(M.KINDS[p.kind],p.id);for(const p of M.PLACES.filter(p=>p.kind==='sardinette'))assert(M.SARDINES[p.zone],p.zone);});
test('la migration accepte une ancienne partie et rejette le contenu invalide',()=>{for(const raw of[undefined,null,7,'x',[],{taken:5,seen:null,day:'z',lit:'oui',reward:1}])assert.deepEqual(M.migrate(raw),M.fresh());
 const s=M.migrate({taken:{'gabian:garlaban':true,autre:true},seen:{'sardinette:aubagne':true},day:{'station:huveaune':4,'station:aubagnegare':-1},lit:true});assert.deepEqual(s.taken,{'gabian:garlaban':true});assert.equal(M.sardines(s),1);assert.deepEqual(s.day,{'station:huveaune':4});assert.equal(s.lit,true);assert.deepEqual(M.migrate(JSON.parse(JSON.stringify(s))),s);});
test('les mélodies sont jouables : durées positives, sans chevauchement, audibles',()=>{for(let i=0;i<M.TUNES.length;i++){const n=M.melody(i);assert(n.length>10);n.forEach((x,k)=>{assert(x.length>0&&x.freq>100&&x.freq<1500);if(k)assert(x.at>=n[k-1].at+n[k-1].length-1e-9);});}});
