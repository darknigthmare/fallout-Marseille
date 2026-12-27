'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),D=require('../../src/v050/35_dry_feet.js');
const sea={pos:[0,-.16,-92],scale:[240,.32,65]},deck={pos:[10,.05,-70],scale:[4,.2,10]};
test('Un personnage dans le bassin est repéré, pas celui du ponton ni du quai',()=>{assert.equal(D.wet([27,0,-61],[sea],[]),true);assert.equal(D.wet([10,.15,-70],[sea],[deck]),false);assert.equal(D.wet([27,0,-50],[sea],[]),false);});
test('Un sol sous la surface ne compte pas comme un quai',()=>assert.equal(D.wet([27,0,-61],[sea],[{pos:[0,-1,0],scale:[300,.5,300]}]),true));
test('La place retenue est sèche, proche, libre et toujours la même',()=>{const free=(x,z)=>x>28,a=D.find([27,0,-61],[sea],free);assert.deepEqual(a,D.find([27,0,-61],[sea],free));assert(a[1]>-59.5+1.2&&a[0]>28);assert(Math.hypot(a[0]-27,a[1]+61)<6);});
test('Aucune place : le personnage reste où il est',()=>assert.equal(D.find([27,0,-61],[sea],()=>false),null));
