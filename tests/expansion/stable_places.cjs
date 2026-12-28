'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {PAIRS,agree}=require('../../src/v050/39_stable_places.js');
test('le métier s’accorde avec la personne',()=>{
 assert.equal(agree('CULTIVATRICE',false),'CULTIVATEUR');assert.equal(agree('MESSAGER',true),'MESSAGÈRE');
 assert.equal(agree('DOCKER',true),'DOCKER','un métier invariable reste tel quel');
 for(const [m,f] of PAIRS){assert.equal(agree(f,false),m);assert.equal(agree(m,true),f);}
 assert.equal(new Set(PAIRS.flat()).size,PAIRS.length*2);
});
